<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Task;
use Illuminate\Notifications\Notification;

class TaskAlert extends Notification
{
    /**
     * @param  array<string, string>  $translationReplacements
     */
    public function __construct(
        public readonly string $event,
        public readonly string $message,
        public readonly int $projectId,
        public readonly string $projectKey,
        public readonly int $taskId,
        public readonly int $taskNumber,
        public readonly string $taskTitle,
        public readonly string $translationKey,
        public readonly array $translationReplacements,
    ) {}

    public static function assigned(Task $task): self
    {
        return self::forTask('assignment', 'notifications.assigned', $task);
    }

    public static function commented(Task $task, string $commenterName): self
    {
        return self::forTask('comment', 'notifications.commented', $task, ['name' => $commenterName]);
    }

    public static function mentioned(Task $task, string $commenterName): self
    {
        return self::forTask('mention', 'notifications.mentioned', $task, ['name' => $commenterName]);
    }

    public static function dueTomorrow(Task $task): self
    {
        return self::forTask('due_soon', 'notifications.due_tomorrow', $task);
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, int|string|array<string, string>>
     */
    public function toDatabase(object $notifiable): array
    {
        return [
            'event' => $this->event,
            'message' => $this->message,
            'project_id' => $this->projectId,
            'project_key' => $this->projectKey,
            'task_id' => $this->taskId,
            'task_number' => $this->taskNumber,
            'task_title' => $this->taskTitle,
            'translation_key' => $this->translationKey,
            'translation_replacements' => $this->translationReplacements,
        ];
    }

    /**
     * @param  array<string, string>  $replacements
     */
    private static function forTask(
        string $event,
        string $translationKey,
        Task $task,
        array $replacements = [],
    ): self {
        $task->loadMissing('project:id,key');
        $replacements += [
            'task' => "{$task->project->key}-{$task->number}",
            'title' => $task->title,
        ];

        return new self(
            $event,
            __("app.{$translationKey}", $replacements),
            (int) $task->project_id,
            $task->project->key,
            (int) $task->getKey(),
            (int) $task->number,
            $task->title,
            $translationKey,
            $replacements,
        );
    }
}
