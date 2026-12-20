<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Events\NotificationCreated;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Notifications\Events\NotificationSent;

class BroadcastDatabaseNotification
{
    public function handle(NotificationSent $event): void
    {
        if ($event->response instanceof DatabaseNotification) {
            NotificationCreated::dispatch($event->response);
        }
    }
}
