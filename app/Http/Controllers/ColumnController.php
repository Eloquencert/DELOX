<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\ColumnCreated;
use App\Events\ColumnDeleted;
use App\Events\ColumnMoved;
use App\Http\Controllers\Concerns\ResolvesNeighborPositions;
use App\Http\Requests\MoveColumnRequest;
use App\Http\Requests\StoreColumnRequest;
use App\Models\Column;
use App\Models\Project;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\FractionalIndexingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ColumnController extends Controller
{
    use ResolvesNeighborPositions;

    public function store(
        StoreColumnRequest $request,
        Project $project,
        FractionalIndexingService $indexing,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $name = $request->validated('name');
        $column = DB::transaction(function () use ($project, $name, $indexing): Column {
            Project::query()->lockForUpdate()->findOrFail($project->getKey());
            $previousPosition = $project->columns()->reorder('position', 'desc')->value('position');

            return $project->columns()->create([
                'name' => $name,
                'position' => $indexing->generateKeyBetween($previousPosition, null),
            ]);
        });

        /** @var User $user */
        $user = $request->user();
        $activityLogger->record(
            $user,
            $project,
            'column.created',
            "Created column \"{$column->name}\".",
            translationKey: 'activity.column_created',
            translationReplacements: ['name' => $column->name],
        );

        broadcast(new ColumnCreated($column))->toOthers();

        return response()->json(['column' => $column], 201);
    }

    public function move(
        MoveColumnRequest $request,
        Column $column,
        FractionalIndexingService $indexing,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $data = $request->validated();
        $previousPosition = $column->position;

        $column = DB::transaction(function () use ($column, $data, $indexing): Column {
            $project = Project::query()->lockForUpdate()->findOrFail($column->project_id);
            $lockedColumn = Column::query()->lockForUpdate()->findOrFail($column->getKey());
            $siblings = $project->columns()->whereKeyNot($lockedColumn->getKey())->reorder();

            [$previousPosition, $nextPosition] = $this->neighborPositions(
                $siblings,
                $data['prev_id'] ?? null,
                $data['next_id'] ?? null,
            );

            $lockedColumn->position = $indexing->generateKeyBetween($previousPosition, $nextPosition);
            $lockedColumn->save();

            return $lockedColumn;
        });

        if ($column->position !== $previousPosition) {
            $column->loadMissing('project:id,key');

            /** @var User $user */
            $user = $request->user();
            $activityLogger->record(
                $user,
                $column->project,
                'column.reordered',
                "Reordered column \"{$column->name}\".",
                translationKey: 'activity.column_reordered',
                translationReplacements: ['name' => $column->name],
            );
        }

        broadcast(new ColumnMoved($column))->toOthers();

        return response()->json(['column' => $column]);
    }

    public function destroy(
        Request $request,
        Column $column,
        ActivityLogger $activityLogger,
    ): JsonResponse {
        $this->authorize('delete', $column);

        $projectId = (int) $column->project_id;
        $columnId = (int) $column->getKey();
        $column->loadMissing('project:id,key');

        /** @var User $user */
        $user = $request->user();
        $activityLogger->record(
            $user,
            $column->project,
            'column.deleted',
            "Deleted column \"{$column->name}\".",
            properties: ['task_count' => $column->tasks()->count()],
            translationKey: 'activity.column_deleted',
            translationReplacements: ['name' => $column->name],
        );

        $column->delete();

        broadcast(new ColumnDeleted($projectId, $columnId))->toOthers();

        return response()->json(['deleted' => true]);
    }
}
