<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Column;
use App\Models\Label;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MyTasksTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('my-tasks'))->assertRedirect(route('login'));
    }

    public function test_it_lists_open_assigned_tasks_of_all_workspaces_by_due_date(): void
    {
        $user = User::factory()->create();
        $undated = $this->assignedTask($user, ['due_date' => null]);
        $later = $this->assignedTask($user, ['due_date' => '2027-02-01']);
        $sooner = $this->assignedTask($user, ['due_date' => '2027-01-01']);
        $sooner->labels()->attach(Label::factory()->for($sooner->project)->create(['name' => 'Bug']));
        $sooner->checklistItems()->createMany([
            ['title' => 'Done', 'is_completed' => true],
            ['title' => 'Open'],
        ]);

        $this->actingAs($user)
            ->get(route('my-tasks'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('MyTasks')
                ->has('tasks', 3)
                ->where('tasks.0.id', $sooner->getKey())
                ->where('tasks.0.due_date', '2027-01-01')
                ->where('tasks.0.workspace', $sooner->project->workspace->name)
                ->where('tasks.0.labels.0.name', 'Bug')
                ->where('tasks.0.checklist_items_count', 2)
                ->where('tasks.0.completed_checklist_items_count', 1)
                ->where('tasks.1.id', $later->getKey())
                ->where('tasks.2.id', $undated->getKey()));
    }

    public function test_it_hides_done_foreign_and_no_longer_accessible_tasks(): void
    {
        $user = User::factory()->create();
        $this->assignedTask($user, columnName: 'Done');
        $left = $this->assignedTask($user);
        $left->project->workspace->users()->detach($user);
        Task::factory()->create(['assignee_id' => User::factory()]);

        $this->actingAs($user)
            ->get(route('my-tasks'))
            ->assertInertia(fn (Assert $page) => $page->has('tasks', 0));
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function assignedTask(User $user, array $attributes = [], string $columnName = 'Backlog'): Task
    {
        $workspace = Workspace::factory()->create();
        $workspace->users()->attach($user, ['role' => 'member']);
        $project = Project::factory()->for($workspace)->create();
        $column = Column::factory()->for($project)->create(['name' => $columnName]);

        return Task::factory()->forProject($project, $column)->create([
            'assignee_id' => $user->getKey(),
            ...$attributes,
        ]);
    }
}
