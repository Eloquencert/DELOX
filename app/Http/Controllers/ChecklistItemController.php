<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\TaskUpdated;
use App\Http\Requests\StoreChecklistItemRequest;
use App\Http\Requests\UpdateChecklistItemRequest;
use App\Models\ChecklistItem;
use App\Models\Task;
use Illuminate\Http\JsonResponse;

class ChecklistItemController extends Controller
{
    public function store(StoreChecklistItemRequest $request, Task $task): JsonResponse
    {
        abort_if(
            $task->checklistItems()->count() >= ChecklistItem::MAX_PER_TASK,
            422,
            __('app.errors.checklist_full', ['count' => ChecklistItem::MAX_PER_TASK]),
        );

        $task->checklistItems()->create($request->validated());

        return $this->broadcastTask($task, 201);
    }

    public function update(UpdateChecklistItemRequest $request, ChecklistItem $checklistItem): JsonResponse
    {
        $checklistItem->update($request->validated());

        return $this->broadcastTask($checklistItem->task);
    }

    public function destroy(ChecklistItem $checklistItem): JsonResponse
    {
        $this->authorize('update', $checklistItem->task);

        $checklistItem->delete();

        return $this->broadcastTask($checklistItem->task);
    }

    private function broadcastTask(Task $task, int $status = 200): JsonResponse
    {
        $task = Task::query()->with(Task::BOARD_RELATIONS)->findOrFail($task->getKey());

        broadcast(new TaskUpdated($task))->toOthers();

        return response()->json(['task' => $task], $status);
    }
}
