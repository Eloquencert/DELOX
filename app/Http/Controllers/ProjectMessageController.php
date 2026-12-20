<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Models\Message;
use App\Models\Project;
use App\Models\User;
use App\Services\ChatNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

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
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->reverse()
            ->values()
            ->map(fn (Message $message): array => $message->toChatPayload());

        return response()->json(['messages' => $messages]);
    }

    public function store(Request $request, Project $project, ChatNotifier $chatNotifier): JsonResponse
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
        $chatNotifier->notify($message);

        return response()->json(['message' => $message->toChatPayload()], 201);
    }

    public function markRead(Request $request, Project $project, ChatNotifier $chatNotifier): Response
    {
        $this->authorize('view', $project);

        $validated = $request->validate([
            'task_id' => ['nullable', 'integer'],
        ]);

        /** @var User $user */
        $user = $request->user();
        $chatNotifier->markRead(
            $user,
            $project,
            isset($validated['task_id']) ? (int) $validated['task_id'] : null,
        );

        return response()->noContent();
    }
}
