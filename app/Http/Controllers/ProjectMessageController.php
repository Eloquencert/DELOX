<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Models\Message;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectMessageController extends Controller
{
    public function index(Request $request, Project $project): JsonResponse
    {
        $this->authorize('view', $project);

        $taskId = $request->integer('task_id') ?: null;

        $messages = Message::query()
            ->where('project_id', $project->getKey())
            ->where('task_id', $taskId)
            ->with('user:id,name,avatar_path')
            ->latest()
            ->limit(50)
            ->get()
            ->reverse()
            ->values()
            ->map(fn (Message $message): array => [
                'id' => $message->getKey(),
                'project_id' => $message->project_id,
                'task_id' => $message->task_id,
                'body' => $message->body,
                'created_at' => $message->created_at?->toISOString(),
                'user' => [
                    'id' => $message->user->getKey(),
                    'name' => $message->user->name,
                    'avatar_url' => $message->user->avatar_url,
                ],
            ]);

        return response()->json(['messages' => $messages]);
    }

    public function store(Request $request, Project $project): JsonResponse
    {
        $this->authorize('view', $project);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
            'task_id' => ['nullable', 'integer', 'exists:tasks,id'],
        ]);

        if (isset($validated['task_id'])) {
            abort_unless(
                $project->tasks()->whereKey($validated['task_id'])->exists(),
                422,
            );
        }

        $message = Message::query()->create([
            'project_id' => $project->getKey(),
            'task_id' => $validated['task_id'] ?? null,
            'user_id' => $request->user()->getKey(),
            'body' => $validated['body'],
        ]);

        $message->load('user:id,name,avatar_path');
        broadcast(new MessageSent($message))->toOthers();

        return response()->json([
            'message' => [
                'id' => $message->getKey(),
                'project_id' => $message->project_id,
                'task_id' => $message->task_id,
                'body' => $message->body,
                'created_at' => $message->created_at?->toISOString(),
                'user' => [
                    'id' => $message->user->getKey(),
                    'name' => $message->user->name,
                    'avatar_url' => $message->user->avatar_url,
                ],
            ],
        ], 201);
    }
}
