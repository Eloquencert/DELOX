<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Message;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

class ChatMessageReceived extends Notification
{
    private const EXCERPT_LENGTH = 120;

    public function __construct(
        public readonly Message $chatMessage,
        public readonly int $unreadCount = 1,
        public readonly bool $mentioned = false,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, bool|int|string|array<string, string>|null>
     */
    public function toDatabase(object $notifiable): array
    {
        $project = $this->chatMessage->project;
        $task = $this->chatMessage->task;
        $translationKey = $this->mentioned ? 'notifications.chat_mention' : 'notifications.chat_message';
        $replacements = [
            'name' => $this->chatMessage->user?->name ?? __('app.common.former_member'),
            'chat' => $task === null ? $project->name : "{$project->key}-{$task->number}",
            'excerpt' => Str::limit(Str::squish($this->chatMessage->body), self::EXCERPT_LENGTH),
        ];

        return [
            'event' => 'chat_message',
            'message' => __("app.{$translationKey}", $replacements),
            'project_id' => (int) $project->getKey(),
            'project_key' => $project->key,
            'task_id' => $task?->getKey(),
            'task_number' => $task?->number,
            'task_title' => $task?->title,
            'unread_count' => $this->unreadCount,
            'mentioned' => $this->mentioned,
            'translation_key' => $translationKey,
            'translation_replacements' => $replacements,
        ];
    }
}
