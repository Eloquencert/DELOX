<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\TaskAlert;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Minishlink\WebPush\VAPID;
use NotificationChannels\WebPush\Events\NotificationSent;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PushNotificationTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/device-1';

    protected function setUp(): void
    {
        parent::setUp();

        $keys = VAPID::createVapidKeys();
        config([
            'webpush.vapid.public_key' => $keys['publicKey'],
            'webpush.vapid.private_key' => $keys['privateKey'],
        ]);
    }

    public function test_a_chat_message_is_pushed_to_the_devices_of_its_recipient(): void
    {
        Http::fake(['fcm.googleapis.com/*' => Http::response(status: 201)]);
        Event::fake([NotificationSent::class]);
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $this->subscribe($recipient);

        $this->sendChatMessage($sender, $project);

        Http::assertSentCount(1);
        Event::assertDispatched(NotificationSent::class, function (NotificationSent $event) use ($project, $sender): bool {
            $message = $event->message->toArray();

            return $message['title'] === "{$sender->name} · {$project->name}"
                && $message['body'] === 'Release is ready'
                && $message['data']['url'] === "/projects/{$project->getKey()}/board?chat=project";
        });
    }

    public function test_a_push_uses_the_language_of_its_recipient(): void
    {
        Http::fake(['fcm.googleapis.com/*' => Http::response(status: 201)]);
        Event::fake([NotificationSent::class]);
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $this->subscribe($recipient);
        $recipient->forceFill(['locale' => 'uk'])->save();
        $task = Task::factory()->forProject($project)->create();

        $this->actingAs($sender)
            ->patchJson(route('tasks.update', $task), ['assignee_id' => $recipient->getKey()])
            ->assertOk();

        Event::assertDispatched(NotificationSent::class, function (NotificationSent $event) use ($project, $task): bool {
            $message = $event->message->toArray();

            return $message['title'] === 'Нова задача для вас'
                && str_contains($message['body'], $task->title)
                && $message['data']['url'] === "/projects/{$project->getKey()}/board?task_id={$task->getKey()}";
        });
    }

    public function test_an_expired_device_is_forgotten_without_failing_the_request(): void
    {
        Http::fake(['fcm.googleapis.com/*' => Http::response(status: 410)]);
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $this->subscribe($recipient);

        $this->sendChatMessage($sender, $project);

        $this->assertSame(0, $recipient->pushSubscriptions()->count());
        $this->assertSame(1, $recipient->notifications()->count());
    }

    public function test_nothing_is_pushed_without_server_keys(): void
    {
        Http::fake();
        config(['webpush.vapid.private_key' => null]);
        [$project, , $recipient] = $this->projectWithTwoMembers();
        $this->subscribe($recipient);

        $this->withoutDefer();
        $recipient->notify(TaskAlert::assigned(Task::factory()->forProject($project)->create()));

        Http::assertNothingSent();
        $this->assertSame(1, $recipient->notifications()->count());
    }

    public function test_a_device_belongs_to_the_user_who_subscribed_it_last(): void
    {
        $previousUser = User::factory()->create();
        $user = User::factory()->create();
        $this->subscribe($previousUser);

        $this->actingAs($user)
            ->withSession(['locale' => 'uk'])
            ->postJson(route('push-subscriptions.store'), $this->subscription())
            ->assertNoContent();

        $this->assertSame(0, $previousUser->pushSubscriptions()->count());
        $this->assertSame(self::ENDPOINT, $user->pushSubscriptions()->sole()->endpoint);
        $this->assertSame('uk', $user->fresh()->locale);
    }

    #[DataProvider('foreignEndpoints')]
    public function test_an_address_outside_the_known_push_services_is_rejected(string $endpoint): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('push-subscriptions.store'), [...$this->subscription(), 'endpoint' => $endpoint])
            ->assertJsonValidationErrorFor('endpoint');

        $this->assertSame(0, $user->pushSubscriptions()->count());
    }

    /**
     * @return array<string, array{string}>
     */
    public static function foreignEndpoints(): array
    {
        return [
            'internal address' => ['https://169.254.169.254/latest/meta-data'],
            'plain http' => ['http://fcm.googleapis.com/fcm/send/device-1'],
            'push service as a subdomain' => ['https://fcm.googleapis.com.example.com/device-1'],
            'push service as a user name' => ['https://fcm.googleapis.com@example.com/device-1'],
            'other port' => ['https://fcm.googleapis.com:8443/device-1'],
        ];
    }

    public function test_a_guest_cannot_subscribe(): void
    {
        $this->postJson(route('push-subscriptions.store'), $this->subscription())
            ->assertUnauthorized();
    }

    public function test_a_user_can_remove_only_their_own_device(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user);

        $this->actingAs(User::factory()->create())
            ->deleteJson(route('push-subscriptions.destroy'), ['endpoint' => self::ENDPOINT])
            ->assertNoContent();
        $this->assertSame(1, $user->pushSubscriptions()->count());

        $this->actingAs($user)
            ->deleteJson(route('push-subscriptions.destroy'), ['endpoint' => self::ENDPOINT])
            ->assertNoContent();
        $this->assertSame(0, $user->pushSubscriptions()->count());
    }

    public function test_signing_out_stops_notifications_on_that_device_only(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user);
        $this->subscribe($user, self::ENDPOINT.'-phone');

        $this->actingAs($user)
            ->post(route('logout'), ['push_endpoint' => self::ENDPOINT])
            ->assertRedirect('/');

        $this->assertSame(self::ENDPOINT.'-phone', $user->pushSubscriptions()->sole()->endpoint);
    }

    public function test_deleting_an_account_removes_its_devices(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user);

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertRedirect('/');

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    /**
     * @return array{Project, User, User}
     */
    private function projectWithTwoMembers(): array
    {
        $workspace = Workspace::factory()->create();
        $recipient = User::factory()->create();
        $workspace->users()->attach($recipient, ['role' => 'member']);

        return [Project::factory()->for($workspace)->create(), $workspace->owner, $recipient];
    }

    private function sendChatMessage(User $sender, Project $project): void
    {
        $this->actingAs($sender)
            ->postJson(route('projects.messages.store', $project), ['body' => 'Release is ready'])
            ->assertCreated();
    }

    private function subscribe(User $user, string $endpoint = self::ENDPOINT): void
    {
        ['keys' => $keys] = $this->subscription();
        $user->updatePushSubscription($endpoint, $keys['p256dh'], $keys['auth']);
    }

    /**
     * @return array{endpoint: string, keys: array{p256dh: string, auth: string}}
     */
    private function subscription(): array
    {
        return [
            'endpoint' => self::ENDPOINT,
            'keys' => [
                'p256dh' => VAPID::createVapidKeys()['publicKey'],
                'auth' => rtrim(strtr(base64_encode(random_bytes(16)), '+/', '-_'), '='),
            ],
        ];
    }
}
