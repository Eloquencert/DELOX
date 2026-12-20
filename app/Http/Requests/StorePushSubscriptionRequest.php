<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use NotificationChannels\WebPush\PushSubscription;

class StorePushSubscriptionRequest extends FormRequest
{
    /**
     * The server posts to this address, so only the browsers' own push services are accepted.
     */
    private const ENDPOINT_PATTERN = '#^https://(?:'
        .'fcm\.googleapis\.com'
        .'|jmt17\.google\.com'
        .'|[a-z0-9-]+\.push\.services\.mozilla\.com'
        .'|[a-z0-9-]+\.push\.apple\.com'
        .'|[a-z0-9-]+\.notify\.windows\.com'
        .')/[\x21-\x7e]+$#D';

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'endpoint' => [
                'required',
                'string',
                'max:'.PushSubscription::ENDPOINT_MAX_LENGTH,
                'regex:'.self::ENDPOINT_PATTERN,
            ],
            'keys.p256dh' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]{87}=?$/D'],
            'keys.auth' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]{22}={0,2}$/D'],
        ];
    }
}
