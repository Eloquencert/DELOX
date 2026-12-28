<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Message;
use App\Models\Project;
use App\Models\User;
use App\Notifications\ChatMessageReceived;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Notifications\DatabaseNotification;

class ChatNotifier
{
    public function __construct(private readonly MentionFinder $mentionFinder) {}

    /**
     * Keeps at most one unread notification per chat, so a lively conversation does not flood the bell.
     * Mentions stay separate, otherwise the next message would hide them.
     */
    public function notify(Message $message): void
    {
        $message->loadMissing(['project.workspace', 'task', 'user']);

        $mentioned = $this->mentionFinder->find($message->body, $message->project->workspace);

        $message->project->workspace
            ->users()
            ->whereKeyNot($message->user_id)
            ->get()
            ->each(function (User $recipient) use ($message, $mentioned): void {
                if ($mentioned->contains($recipient)) {
                    $recipient->notify(new ChatMessageReceived($message, mentioned: true));

                    return;
                }

                $previous = $this->unread($recipient, (int) $message->project_id, $message->task_id)
                    ->reject(fn (DatabaseNotification $notification): bool => $notification->data['mentioned'] ?? false);
                $unreadCount = 1 + (int) $previous->sum(
                    fn (DatabaseNotification $notification): int => $notification->data['unread_count'] ?? 1,
                );

                $previous->each->delete();
                $recipient->notify(new ChatMessageReceived($message, $unreadCount));
            });
    }

    public function markRead(User $user, Project $project, ?int $taskId): void
    {
        $this->unread($user, (int) $project->getKey(), $taskId)->markAsRead();
    }

    /**
     * The data column is plain text, so the chat is matched in PHP rather than with JSON operators.
     *
     * @return Collection<int, DatabaseNotification>
     */
    private function unread(User $user, int $projectId, ?int $taskId): Collection
    {
        return $user->unreadNotifications()
            ->where('type', ChatMessageReceived::class)
            ->get()
            ->filter(fn (DatabaseNotification $notification): bool => $notification->data['project_id'] === $projectId
                && $notification->data['task_id'] === $taskId);
    }
}
