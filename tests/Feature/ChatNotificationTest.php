<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Events\NotificationCreated;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\TaskAlert;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class ChatNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_message_notifies_every_workspace_member_except_the_sender(): void
    {
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $outsider = User::factory()->create();

        $this->send($sender, $project, 'Release is ready');

        $this->assertSame(0, $sender->notifications()->count());
        $this->assertSame(0, $outsider->notifications()->count());
        $data = $recipient->notifications()->sole()->data;
        $this->assertSame('chat_message', $data['event']);
        $this->assertSame($project->getKey(), $data['project_id']);
        $this->assertNull($data['task_id']);
        $this->assertSame('notifications.chat_message', $data['translation_key']);
        $this->assertEquals(
            ['name' => $sender->name, 'chat' => $project->name, 'excerpt' => 'Release is ready'],
            $data['translation_replacements'],
        );
    }

    public function test_unread_messages_of_one_chat_collapse_into_a_single_notification(): void
    {
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $task = Task::factory()->forProject($project)->create();

        $this->send($sender, $project, 'First');
        $this->send($sender, $project, 'Second');
        $this->send($sender, $project, 'About the task', $task);

        $notifications = $recipient->unreadNotifications()->get()->keyBy(
            fn ($notification): string => $notification->data['task_id'] === null ? 'project' : 'task',
        );
        $this->assertCount(2, $recipient->notifications()->get());
        $this->assertSame(2, $notifications['project']->data['unread_count']);
        $this->assertSame('Second', $notifications['project']->data['translation_replacements']['excerpt']);
        $this->assertSame(1, $notifications['task']->data['unread_count']);
        $this->assertSame($task->getKey(), $notifications['task']->data['task_id']);
    }

    public function test_opening_a_chat_marks_only_its_own_notifications_as_read(): void
    {
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        $task = Task::factory()->forProject($project)->create();
        $this->send($sender, $project, 'Project chat');
        $this->send($sender, $project, 'Task chat', $task);
        $recipient->notify(TaskAlert::assigned($task));

        $this->actingAs($recipient)
            ->patchJson(route('projects.messages.read', $project), ['task_id' => $task->getKey()])
            ->assertNoContent();

        $this->assertEqualsCanonicalizing(
            [['chat_message', null], ['assignment', $task->getKey()]],
            $recipient->unreadNotifications()->get()
                ->map(fn ($notification): array => [
                    $notification->data['event'],
                    $notification->data['task_id'],
                ])
                ->all(),
        );
    }

    public function test_an_outsider_cannot_mark_a_project_chat_as_read(): void
    {
        [$project] = $this->projectWithTwoMembers();

        $this->actingAs(User::factory()->create())
            ->patchJson(route('projects.messages.read', $project))
            ->assertForbidden();
    }

    public function test_every_stored_notification_is_broadcast_to_its_recipient(): void
    {
        [$project, $sender, $recipient] = $this->projectWithTwoMembers();
        Event::fake([NotificationCreated::class]);

        $this->send($sender, $project, 'Hello');

        Event::assertDispatchedTimes(NotificationCreated::class, 1);
        Event::assertDispatched(
            NotificationCreated::class,
            fn (NotificationCreated $event): bool => $event->broadcastOn()[0]->name
                === "private-App.Models.User.{$recipient->getKey()}"
                && $event->broadcastWith()['notification']['data']['event'] === 'chat_message',
        );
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

    private function send(User $sender, Project $project, string $body, ?Task $task = null): void
    {
        $this->actingAs($sender)
            ->postJson(route('projects.messages.store', $project), [
                'body' => $body,
                'task_id' => $task?->getKey(),
            ])
            ->assertCreated();
    }
}
