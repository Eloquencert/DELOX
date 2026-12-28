<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Events\LabelsChanged;
use App\Models\Label;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LabelTest extends TestCase
{
    use RefreshDatabase;

    public function test_manager_creates_a_label_and_the_board_is_notified(): void
    {
        Event::fake([LabelsChanged::class]);
        $project = Project::factory()->create();

        $this->actingAs($project->workspace->owner)
            ->postJson(route('labels.store', $project), ['name' => 'Bug', 'color' => 'red'])
            ->assertCreated()
            ->assertJsonPath('labels.0.name', 'Bug')
            ->assertJsonPath('labels.0.color', 'red');

        $this->assertDatabaseHas('labels', ['project_id' => $project->getKey(), 'name' => 'Bug']);
        Event::assertDispatched(
            LabelsChanged::class,
            fn (LabelsChanged $event): bool => $event->projectId === $project->getKey()
                && $event->broadcastWith()['labels'][0]['name'] === 'Bug',
        );
    }

    public function test_label_name_is_unique_only_inside_its_project(): void
    {
        $project = Project::factory()->create();
        Label::factory()->for($project)->create(['name' => 'Bug']);
        Label::factory()->create(['name' => 'Design']);
        $this->actingAs($project->workspace->owner);

        $this->postJson(route('labels.store', $project), ['name' => 'Bug', 'color' => 'red'])
            ->assertJsonValidationErrors(['name' => __('app.errors.label_exists')]);
        $this->postJson(route('labels.store', $project), ['name' => 'Design', 'color' => 'red'])
            ->assertCreated();
    }

    public function test_label_with_an_unknown_color_is_rejected(): void
    {
        $project = Project::factory()->create();

        $this->actingAs($project->workspace->owner)
            ->postJson(route('labels.store', $project), ['name' => 'Bug', 'color' => 'url(evil)'])
            ->assertJsonValidationErrors('color');
    }

    public function test_label_can_change_color_and_keep_its_name(): void
    {
        $label = Label::factory()->create(['name' => 'Bug', 'color' => 'red']);

        $this->actingAs($label->project->workspace->owner)
            ->patchJson(route('labels.update', $label), ['name' => 'Bug', 'color' => 'sky'])
            ->assertOk();

        $this->assertSame('sky', $label->fresh()->color);
    }

    public function test_deleting_a_label_keeps_the_tasks_that_used_it(): void
    {
        $task = Task::factory()->create();
        $label = Label::factory()->for($task->project)->create();
        $task->labels()->attach($label);

        $this->actingAs($task->project->workspace->owner)
            ->deleteJson(route('labels.destroy', $label))
            ->assertOk()
            ->assertExactJson(['labels' => []]);

        $this->assertModelMissing($label);
        $this->assertModelExists($task);
        $this->assertDatabaseEmpty('label_task');
    }

    public function test_plain_member_cannot_manage_labels(): void
    {
        $label = Label::factory()->create();
        $member = User::factory()->create();
        $label->project->workspace->users()->attach($member, ['role' => 'member']);
        $this->actingAs($member);

        $this->postJson(route('labels.store', $label->project), ['name' => 'Bug', 'color' => 'red'])
            ->assertForbidden();
        $this->patchJson(route('labels.update', $label), ['color' => 'red'])->assertForbidden();
        $this->deleteJson(route('labels.destroy', $label))->assertForbidden();
    }

    public function test_manager_of_another_workspace_cannot_change_a_label(): void
    {
        $label = Label::factory()->create();
        $this->actingAs(Workspace::factory()->create()->owner);

        $this->patchJson(route('labels.update', $label), ['color' => 'red'])->assertForbidden();
        $this->deleteJson(route('labels.destroy', $label))->assertForbidden();
    }

    public function test_task_labels_are_replaced_and_logged_once(): void
    {
        $task = Task::factory()->create();
        [$old, $new] = Label::factory()->count(2)->for($task->project)->create()->all();
        $task->labels()->attach($old);
        $this->actingAs($task->project->workspace->owner);

        $this->patchJson(route('tasks.update', $task), ['label_ids' => [$new->getKey()]])
            ->assertOk()
            ->assertJsonCount(1, 'task.labels')
            ->assertJsonPath('task.labels.0.id', $new->getKey());
        $this->patchJson(route('tasks.update', $task), ['label_ids' => [$new->getKey()]])
            ->assertOk();

        $activity = $task->activities()->sole();
        $this->assertSame(['labels'], $activity->properties['fields']);
    }

    public function test_label_of_another_project_cannot_be_attached_to_a_task(): void
    {
        $task = Task::factory()->create();
        $foreignLabel = Label::factory()->create();

        $this->actingAs($task->project->workspace->owner)
            ->patchJson(route('tasks.update', $task), ['label_ids' => [$foreignLabel->getKey()]])
            ->assertJsonValidationErrors('label_ids.0');

        $this->assertDatabaseEmpty('label_task');
    }

    public function test_updating_other_fields_keeps_the_labels(): void
    {
        $task = Task::factory()->create();
        $task->labels()->attach(Label::factory()->for($task->project)->create());

        $this->actingAs($task->project->workspace->owner)
            ->patchJson(route('tasks.update', $task), ['title' => 'Renamed'])
            ->assertOk()
            ->assertJsonCount(1, 'task.labels');
    }

    public function test_board_receives_labels_and_checklists(): void
    {
        $task = Task::factory()->hasChecklistItems(2)->create();
        $task->labels()->attach(Label::factory()->for($task->project)->create(['name' => 'Bug']));

        $this->actingAs($task->project->workspace->owner)
            ->get(route('projects.board', $task->project))
            ->assertInertia(fn (Assert $page) => $page
                ->where('labels.0.name', 'Bug')
                ->where('columns.0.tasks.0.labels.0.name', 'Bug')
                ->has('columns.0.tasks.0.checklist_items', 2));
    }
}
