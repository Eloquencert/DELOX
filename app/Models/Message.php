<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['project_id', 'task_id', 'user_id', 'body'])]
class Message extends Model
{
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return array{id: int, project_id: int, task_id: int|null, body: string, created_at: string|null, user: array{id: int, name: string, avatar_url: string|null}|null}
     */
    public function toChatPayload(): array
    {
        return [
            'id' => $this->getKey(),
            'project_id' => $this->project_id,
            'task_id' => $this->task_id,
            'body' => $this->body,
            'created_at' => $this->created_at?->toISOString(),
            'user' => $this->user === null ? null : [
                'id' => $this->user->getKey(),
                'name' => $this->user->name,
                'avatar_url' => $this->user->avatar_url,
            ],
        ];
    }
}
