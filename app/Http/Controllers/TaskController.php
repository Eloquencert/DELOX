<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\TaskCreated;
use App\Events\TaskDeleted;
use App\Events\TaskMoved;
use App\Events\TaskUpdated;
use App\Http\Controllers\Concerns\ResolvesNeighborPositions;
use App\Http\Requests\MoveTaskRequest;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Models\Column;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Notifications\TaskAlert;
use App\Services\ActivityLogger;
use App\Services\FractionalIndexingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    use ResolvesNeighborPositions;

    public function store(
        StoreTaskRequest $request,
        Project $project,
        FractionalIndexingService $indexing,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $data = $request->validated();
        /** @var User $user */
        $user = $request->user();
        $task = DB::transaction(function () use ($data, $project, $user, $indexing): Task {
            Project::query()->lockForUpdate()->findOrFail($project->getKey());
            $column = Column::query()->lockForUpdate()->findOrFail($data['column_id']);
            $previousPosition = $column->tasks()->reorder('position', 'desc')->value('position');

            return $project->tasks()->create([
                ...$data,
                'creator_id' => $user->getKey(),
                'position' => $indexing->generateKeyBetween($previousPosition, null),
            ]);
        });
        $activityLogger->record(
            $user,
            $project,
            'task.created',
            "Created {$project->key}-{$task->number}: {$task->title}.",
            $task,
            translationKey: 'activity.task_created',
            translationReplacements: [
                'task' => "{$project->key}-{$task->number}",
                'title' => $task->title,
            ],
        );

        if ($task->assignee !== null && $task->assignee_id !== $user->getKey()) {
            $task->assignee->notify(TaskAlert::assigned($task));
        }

        $task->load(Task::BOARD_RELATIONS);

        broadcast(new TaskCreated($task))->toOthers();

        return response()->json(['task' => $task], 201);
    }

    public function update(
        UpdateTaskRequest $request,
        Task $task,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $data = $request->validated();
        $labelIds = Arr::pull($data, 'label_ids');
        /** @var User $user */
        $user = $request->user();
        $originalValues = [];

        foreach ($data as $field => $value) {
            $originalValues[$field] = $task->getRawOriginal($field);
        }

        $changedFields = [];

        foreach ($data as $field => $value) {
            $originalValue = $originalValues[$field];
            $normalizedOriginal = $originalValue === null ? null : (string) $originalValue;
            $normalizedValue = $value === null ? null : (string) $value;

            if ($normalizedOriginal !== $normalizedValue) {
                $changedFields[] = $field;
            }
        }

        $previousAssigneeId = $task->assignee_id;
        $assignmentChanged = in_array('assignee_id', $changedFields, true);
        $reminderScheduleChanged = $assignmentChanged
            || in_array('due_date', $changedFields, true);

        $task->fill($data);

        if ($reminderScheduleChanged) {
            $task->due_date_reminder_sent_at = null;
        }

        $task->save();

        if ($labelIds !== null && array_filter($task->labels()->sync($labelIds)) !== []) {
            $changedFields[] = 'labels';
        }

        if ($changedFields !== []) {
            $fieldLabels = [
                'title' => 'title',
                'description' => 'description',
                'priority' => 'priority',
                'assignee_id' => 'assignee',
                'due_date' => 'due date',
                'labels' => 'labels',
            ];
            $labels = array_map(
                fn (string $field): string => $fieldLabels[$field] ?? $field,
                $changedFields,
            );
            $task->loadMissing('project:id,key');
            $taskCode = "{$task->project->key}-{$task->number}";

            $activityLogger->record(
                $user,
                $task->project,
                'task.updated',
                "Updated {$taskCode}: ".implode(', ', $labels).'.',
                $task,
                ['fields' => $changedFields],
                'activity.task_updated',
                [
                    'task' => $taskCode,
                    'fields' => implode(
                        ', ',
                        array_map(
                            fn (string $field): string => __("app.activity.fields.$field"),
                            $changedFields,
                        ),
                    ),
                ],
            );
        }

        if ($assignmentChanged && $task->assignee_id !== null && $task->assignee_id !== $previousAssigneeId) {
            $assignee = $task->assignee;

            if ($assignee !== null && $assignee->isNot($user)) {
                $assignee->notify(TaskAlert::assigned($task));
            }
        }

        $task->load(Task::BOARD_RELATIONS);

        broadcast(new TaskUpdated($task))->toOthers();

        return response()->json(['task' => $task]);
    }

    public function move(
        MoveTaskRequest $request,
        Task $task,
        FractionalIndexingService $indexing,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $data = $request->validated();
        $previousColumnId = (int) $task->column_id;
        $previousColumnName = $task->column()->value('name');

        $task = DB::transaction(function () use ($data, $task, $indexing): Task {
            $column = Column::query()->lockForUpdate()->findOrFail($data['column_id']);
            $lockedTask = Task::query()->lockForUpdate()->findOrFail($task->getKey());
            $siblings = $column->tasks()->whereKeyNot($lockedTask->getKey())->reorder();

            [$previousPosition, $nextPosition] = $this->neighborPositions(
                $siblings,
                $data['prev_id'] ?? null,
                $data['next_id'] ?? null,
            );

            $lockedTask->column_id = $column->getKey();
            $lockedTask->position = $indexing->generateKeyBetween($previousPosition, $nextPosition);
            $lockedTask->save();

            return $lockedTask->load(Task::BOARD_RELATIONS);
        });

        if ((int) $task->column_id !== $previousColumnId) {
            $destinationColumn = Column::query()->findOrFail($task->column_id);
            $task->loadMissing('project:id,key');
            $taskCode = "{$task->project->key}-{$task->number}";

            /** @var User $user */
            $user = $request->user();
            $activityLogger->record(
                $user,
                $task->project,
                'task.moved',
                "Moved {$taskCode} from {$previousColumnName} to {$destinationColumn->name}.",
                $task,
                ['from' => $previousColumnName, 'to' => $destinationColumn->name],
                'activity.task_moved',
                [
                    'task' => $taskCode,
                    'from' => $previousColumnName,
                    'to' => $destinationColumn->name,
                ],
            );
        }

        broadcast(new TaskMoved($task))->toOthers();

        return response()->json(['task' => $task]);
    }

    public function destroy(
        Request $request,
        Task $task,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $this->authorize('delete', $task);

        $projectId = (int) $task->project_id;
        $taskId = (int) $task->getKey();
        $task->loadMissing('project:id,key');
        $taskCode = "{$task->project->key}-{$task->number}";

        /** @var User $user */
        $user = $request->user();
        $activityLogger->record(
            $user,
            $task->project,
            'task.deleted',
            "Deleted {$taskCode}: {$task->title}.",
            $task,
            translationKey: 'activity.task_deleted',
            translationReplacements: [
                'task' => $taskCode,
                'title' => $task->title,
            ],
        );

        $task->delete();

        broadcast(new TaskDeleted($projectId, $taskId))->toOthers();

        return response()->json(['deleted' => true]);
    }
}
