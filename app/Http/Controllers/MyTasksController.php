<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MyTasksController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $tasks = $user->assignedTasks()
            ->whereHas('project.workspace.users', fn ($query) => $query->whereKey($user->getKey()))
            ->whereHas('column', fn ($query) => $query->where('name', '!=', 'Done'))
            ->with([
                'column:id,name',
                'labels:id,name,color',
                'project:id,workspace_id,name,key',
                'project.workspace:id,name',
            ])
            ->withCount([
                'checklistItems',
                'checklistItems as completed_checklist_items_count' => fn ($query) => $query
                    ->where('is_completed', true),
            ])
            ->orderByRaw('due_date is null')
            ->orderBy('due_date')
            ->orderBy('id')
            ->get();

        return Inertia::render('MyTasks', [
            'tasks' => $tasks->map(fn (Task $task): array => [
                ...$task->only([
                    'id',
                    'number',
                    'title',
                    'priority',
                    'labels',
                    'checklist_items_count',
                    'completed_checklist_items_count',
                ]),
                'due_date' => $task->due_date?->format('Y-m-d'),
                'column' => $task->column->name,
                'project' => $task->project->only(['id', 'name', 'key']),
                'workspace' => $task->project->workspace->name,
            ]),
        ]);
    }
}
