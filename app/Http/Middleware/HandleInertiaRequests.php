<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Lang;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $locale = $request->session()->get('locale') ?? $request->user()?->locale;

        if (! in_array($locale, ['en', 'uk'], true)) {
            $locale = config('app.locale');
        }

        App::setLocale($locale);

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user()
                    ? [
                        ...$request->user()->attributesToArray(),
                        'avatar_url' => $request->user()->avatar_url,
                    ]
                    : null,
                'workspaces' => fn () => $request->user()
                    ? $request->user()->workspaces()
                        ->orderBy('name')
                        ->get(['workspaces.id', 'name', 'slug'])
                    : [],
            ],
            'notifications' => fn () => $request->user()
                ? $request->user()->notifications()
                    ->latest()
                    ->orderByDesc('id')
                    ->limit(8)
                    ->get()
                    ->map(fn ($notification): array => [
                        'id' => $notification->getKey(),
                        'data' => $notification->data,
                        'read_at' => $notification->read_at?->toISOString(),
                        'created_at' => $notification->created_at?->toISOString(),
                    ])
                    ->values()
                : [],
            'unreadNotificationsCount' => fn () => $request->user()
                ? $request->user()->unreadNotifications()->count()
                : 0,
            'locale' => $locale,
            'translations' => function (): array {
                $translations = [];

                foreach (Lang::get('app') as $key => $value) {
                    Arr::set($translations, $key, $value);
                }

                return $translations;
            },
            'flash' => [
                'success' => fn (): ?string => $request->session()->get('success'),
            ],
        ];
    }
}
