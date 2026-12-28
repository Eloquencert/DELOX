<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectBoardController extends Controller
{
    public function show(Request $request, Project $project): Response
    {
        $this->authorize('view', $project);

        $project->load([
            'workspace',
            'columns.tasks' => fn ($query) => $query
                ->with(Task::BOARD_RELATIONS)
                ->orderBy('position'),
        ]);

        return Inertia::render('Projects/Board', [
            'project' => $project->only(['id', 'name', 'key', 'description', 'workspace_id']),
            'columns' => $project->columns,
            'labels' => $project->labels()->get(['id', 'name', 'color']),
            'members' => $project->workspace->users()->orderBy('name')->get(['users.id', 'users.name', 'users.avatar_path']),
            'activities' => $project->activities()
                ->with('user:id,name')
                ->latest()
                ->orderByDesc('id')
                ->limit(50)
                ->get([
                    'id',
                    'project_id',
                    'task_id',
                    'user_id',
                    'action',
                    'description',
                    'properties',
                    'created_at',
                ]),
            'canManageProjects' => $request->user()->can('update', $project),
        ]);
    }
}
