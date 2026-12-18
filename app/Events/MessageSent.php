<?php

declare(strict_types=1);

namespace App\Events;

use App\Models\Message;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Message $message) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('project.'.$this->message->project_id)];
    }

    public function broadcastAs(): string
    {
        return 'MessageSent';
    }

    public function broadcastWith(): array
    {
        $this->message->loadMissing('user');

        return ['message' => $this->messagePayload()];
    }

    private function messagePayload(): array
    {
        return [
            'id' => $this->message->getKey(),
            'project_id' => $this->message->project_id,
            'task_id' => $this->message->task_id,
            'body' => $this->message->body,
            'created_at' => $this->message->created_at?->toISOString(),
            'user' => [
                'id' => $this->message->user->getKey(),
                'name' => $this->message->user->name,
                'avatar_url' => $this->message->user->avatar_url,
            ],
        ];
    }
}
