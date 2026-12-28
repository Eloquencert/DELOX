<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\DevicePush;
use App\Services\MentionFinder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MentionTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  list<string>  $expected
     */
    #[DataProvider('texts')]
    public function test_it_finds_members_by_full_name(string $text, array $expected): void
    {
        $workspace = Workspace::factory()
            ->for(User::factory()->state(['name' => 'Owner']), 'owner')
            ->create();

        foreach (['Анна', 'Анна Марія', 'J. Doe (QA)'] as $name) {
            $this->addMember($workspace, $name);
        }

        User::factory()->create(['name' => 'Stranger']);

        $this->assertEqualsCanonicalizing(
            $expected,
            (new MentionFinder)->find($text, $workspace)->pluck('name')->all(),
        );
    }

    /**
     * @return array<string, array{string, list<string>}>
     */
    public static function texts(): array
    {
        return [
            'no mention' => ['Анна, глянь', []],
            'punctuation after the name' => ['Глянь, @Анна!', ['Анна']],
            'any letter case' => ['@анна', ['Анна']],
            'longer name wins' => ['@Анна Марія, привіт', ['Анна Марія']],
            'both names' => ['@Анна Марія і @Анна', ['Анна', 'Анна Марія']],
            'part of a longer word' => ['@Аннабель', []],
            'email address' => ['mail@Owner', []],
            'special characters in the name' => ['@J. Doe (QA) done', ['J. Doe (QA)']],
            'person outside the workspace' => ['@Stranger', []],
        ];
    }

    public function test_mentioned_member_gets_one_notification_about_a_comment(): void
    {
        [$project, $author] = $this->project();
        $assignee = $this->addMember($project->workspace, 'Olena');
        $bystander = $this->addMember($project->workspace, 'Petro');
        $task = Task::factory()->forProject($project)->create([
            'creator_id' => $author->getKey(),
            'assignee_id' => $assignee->getKey(),
        ]);

        $this->actingAs($author)
            ->postJson(route('tasks.comments.store', $task), ['body' => "@Olena @{$author->name} please check"])
            ->assertCreated();

        $data = $assignee->notifications()->sole()->data;
        $this->assertSame('mention', $data['event']);
        $this->assertSame('notifications.mentioned', $data['translation_key']);
        $this->assertSame($task->getKey(), $data['task_id']);
        $this->assertSame(0, $author->notifications()->count());
        $this->assertSame(0, $bystander->notifications()->count());
    }

    public function test_chat_mention_is_not_hidden_by_the_next_message(): void
    {
        [$project, $author] = $this->project();
        $member = $this->addMember($project->workspace, 'Olena');
        $this->actingAs($author);

        foreach (['Hi', '@Olena look', 'More', 'And more'] as $body) {
            $this->postJson(route('projects.messages.store', $project), ['body' => $body])->assertCreated();
        }

        $notifications = $member->unreadNotifications()->get();
        $mention = $notifications->sole(fn ($notification): bool => $notification->data['mentioned']);
        $summary = $notifications->sole(fn ($notification): bool => ! $notification->data['mentioned']);
        $this->assertSame('notifications.chat_mention', $mention->data['translation_key']);
        $this->assertSame('@Olena look', $mention->data['translation_replacements']['excerpt']);
        $this->assertSame(3, $summary->data['unread_count']);

        $this->actingAs($member)
            ->patchJson(route('projects.messages.read', $project))
            ->assertNoContent();
        $this->assertSame(0, $member->unreadNotifications()->count());
    }

    public function test_chat_mention_push_says_who_mentioned_the_recipient(): void
    {
        [$project, $author] = $this->project();
        $member = $this->addMember($project->workspace, 'Olena');
        $this->actingAs($author)
            ->postJson(route('projects.messages.store', $project), ['body' => '@Olena look'])
            ->assertCreated();

        $push = (new DevicePush($member->notifications()->sole()->data))->toWebPush($member)->toArray();

        $this->assertSame("{$author->name} mentioned you · {$project->name}", $push['title']);
        $this->assertSame('@Olena look', $push['body']);
    }

    /**
     * @return array{Project, User}
     */
    private function project(): array
    {
        $project = Project::factory()->create();

        return [$project, $project->workspace->owner];
    }

    private function addMember(Workspace $workspace, string $name): User
    {
        $member = User::factory()->create(['name' => $name]);
        $workspace->users()->attach($member, ['role' => 'member']);

        return $member;
    }
}
