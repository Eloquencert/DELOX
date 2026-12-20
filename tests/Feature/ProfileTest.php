<?php

namespace Tests\Feature;

use App\Models\Message;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_page_is_displayed(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->get('/profile');

        $response->assertOk();
    }

    public function test_profile_information_can_be_updated(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/profile', [
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $user->refresh();

        $this->assertSame('Test User', $user->name);
        $this->assertSame('test@example.com', $user->email);
        $this->assertNull($user->email_verified_at);
    }

    public function test_email_verification_status_is_unchanged_when_the_email_address_is_unchanged(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/profile', [
                'name' => 'Test User',
                'email' => $user->email,
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $this->assertNotNull($user->refresh()->email_verified_at);
    }

    public function test_user_can_delete_their_account(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->delete('/profile', [
                'password' => 'password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/');

        $this->assertGuest();
        $this->assertNull($user->fresh());
    }

    public function test_correct_password_must_be_provided_to_delete_account(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from('/profile')
            ->delete('/profile', [
                'password' => 'wrong-password',
            ]);

        $response
            ->assertSessionHasErrors('password')
            ->assertRedirect('/profile');

        $this->assertNotNull($user->fresh());
    }

    public function test_deleting_an_account_keeps_its_work_in_other_workspaces(): void
    {
        Storage::fake('public');
        $user = User::factory()->create([
            'avatar_path' => UploadedFile::fake()->create('avatar.png')->store('avatars', 'public'),
        ]);
        $ownWorkspace = Workspace::factory()->for($user, 'owner')->create();
        $teamWorkspace = Workspace::factory()->create();
        $teamWorkspace->users()->attach($user, ['role' => 'admin']);
        $project = Project::factory()->for($teamWorkspace)->create();
        $task = Task::factory()->forProject($project)->create(['creator_id' => $user->getKey()]);
        $comment = $task->comments()->create(['user_id' => $user->getKey(), 'body' => 'Keep me']);
        Message::query()->create([
            'project_id' => $project->getKey(),
            'user_id' => $user->getKey(),
            'body' => 'Still here',
        ]);

        $this->actingAs($user)
            ->delete('/profile', ['password' => 'password'])
            ->assertRedirect('/');

        $this->assertModelMissing($ownWorkspace);
        $this->assertNull($task->fresh()->creator_id);
        $this->assertNull($comment->fresh()->user_id);
        $this->assertSame([], Storage::disk('public')->allFiles());

        $this->actingAs($teamWorkspace->owner)
            ->getJson(route('projects.messages.index', $project))
            ->assertOk()
            ->assertJsonPath('messages.0.body', 'Still here')
            ->assertJsonPath('messages.0.user', null);
    }
}
