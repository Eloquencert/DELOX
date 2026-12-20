<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Models\User;
use App\Notifications\DevicePush;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Notifications\Events\NotificationSent;

use function Illuminate\Support\defer;

class SendPushNotification
{
    /**
     * Push services are slow and may be down, so they are called once the response has been sent.
     */
    public function handle(NotificationSent $event): void
    {
        $notification = $event->response;
        $recipient = $event->notifiable;

        if (
            ! $notification instanceof DatabaseNotification
            || ! $recipient instanceof User
            || blank(config('webpush.vapid.private_key'))
        ) {
            return;
        }

        defer(fn () => $recipient->notify(new DevicePush($notification->data)))->always();
    }
}
