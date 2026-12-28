<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class DevicePush extends Notification
{
    private const TIME_TO_LIVE = 86_400;

    private const TITLE_LENGTH = 80;

    private const BODY_LENGTH = 200;

    /**
     * @param  array<string, mixed>  $data  The data of the in-app notification this push repeats.
     */
    public function __construct(public readonly array $data) {}

    /**
     * @return array<int, class-string>
     */
    public function via(object $notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush(object $notifiable): WebPushMessage
    {
        $replacements = $this->data['translation_replacements'];
        $isChat = $this->data['event'] === 'chat_message';
        $titleKey = $isChat && ($this->data['mentioned'] ?? false) ? 'chat_mention' : $this->data['event'];
        $body = $isChat
            ? $replacements['excerpt']
            : __("app.{$this->data['translation_key']}", $replacements);
        $tag = $isChat
            ? "chat-{$this->data['project_id']}-".($this->data['task_id'] ?? 'project')
            : "{$this->data['event']}-{$this->data['task_id']}";

        return (new WebPushMessage)
            ->title(Str::limit(__("app.push.titles.{$titleKey}", $replacements), self::TITLE_LENGTH))
            ->body(Str::limit($body, self::BODY_LENGTH))
            ->icon('/icons/icon-192.png')
            ->badge('/icons/badge-96.png')
            ->tag($tag)
            ->renotify()
            ->data(['url' => $this->url($isChat)])
            ->options([
                'TTL' => self::TIME_TO_LIVE,
                'urgency' => 'high',
                'topic' => Str::limit($tag, 32, ''),
            ]);
    }

    private function url(bool $isChat): string
    {
        $query = $isChat
            ? ['chat' => $this->data['task_id'] ?? 'project']
            : ['task_id' => $this->data['task_id']];

        return route('projects.board', ['project' => $this->data['project_id'], ...$query], false);
    }
}
