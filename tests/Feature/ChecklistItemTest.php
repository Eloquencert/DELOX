<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Events\TaskUpdated;
use App\Models\ChecklistItem;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class ChecklistItemTest extends TestCase
{
    use RefreshDatabase;

    public function test_manager_adds_an_item_and_the_board_receives_the_task(): void
    {
        Event::fake([TaskUpdated::class]);
        $task = Task::factory()->create();

        $this->actingAs($task->project->workspace->owner)
            ->postJson(route('checklist-items.store', $task), ['title' => 'Write tests'])
            ->assertCreated()
            ->assertJsonPath('task.checklist_items.0.title', 'Write tests')
            ->assertJsonPath('task.checklist_items.0.is_completed', false);

        Event::assertDispatched(
            TaskUpdated::class,
            fn (TaskUpdated $event): bool => $event->broadcastWith()['task']['checklist_items'][0]['title'] === 'Write tests',
        );
    }

    public function test_checklist_does_not_grow_past_its_limit(): void
    {
        $task = Task::factory()->hasChecklistItems(ChecklistItem::MAX_PER_TASK)->create();

        $this->actingAs($task->project->workspace->owner)
            ->postJson(route('checklist-items.store', $task), ['title' => 'One more'])
            ->assertUnprocessable()
            ->assertJsonPath('message', __('app.errors.checklist_full', ['count' => ChecklistItem::MAX_PER_TASK]));

        $this->assertDatabaseCount('checklist_items', ChecklistItem::MAX_PER_TASK);
    }

    public function test_assignee_can_tick_an_item_but_not_change_the_checklist(): void
    {
        [$item, $assignee] = $this->itemWithMember(assigned: true);
        $this->actingAs($assignee);

        $this->patchJson(route('checklist-items.update', $item), ['is_completed' => true])
            ->assertOk()
            ->assertJsonPath('task.checklist_items.0.is_completed', true);
        $this->patchJson(route('checklist-items.update', $item), ['is_completed' => false, 'title' => 'Hijacked'])
            ->assertForbidden();
        $this->postJson(route('checklist-items.store', $item->task), ['title' => 'Extra'])
            ->assertForbidden();
        $this->deleteJson(route('checklist-items.destroy', $item))->assertForbidden();

        $this->assertTrue($item->fresh()->is_completed);
    }

    public function test_member_without_the_task_cannot_tick_an_item(): void
    {
        [$item, $member] = $this->itemWithMember(assigned: false);

        $this->actingAs($member)
            ->patchJson(route('checklist-items.update', $item), ['is_completed' => true])
            ->assertForbidden();
    }

    public function test_assignee_removed_from_the_workspace_cannot_tick_an_item(): void
    {
        [$item, $assignee] = $this->itemWithMember(assigned: true);
        $item->task->project->workspace->users()->detach($assignee);

        $this->actingAs($assignee)
            ->patchJson(route('checklist-items.update', $item), ['is_completed' => true])
            ->assertForbidden();
    }

    public function test_manager_removes_an_item(): void
    {
        $item = ChecklistItem::factory()->create();

        $this->actingAs($item->task->project->workspace->owner)
            ->deleteJson(route('checklist-items.destroy', $item))
            ->assertOk()
            ->assertJsonCount(0, 'task.checklist_items');

        $this->assertModelMissing($item);
    }

    /**
     * @return array{ChecklistItem, User}
     */
    private function itemWithMember(bool $assigned): array
    {
        $member = User::factory()->create();
        $task = Task::factory()->create(['assignee_id' => $assigned ? $member->getKey() : null]);
        $task->project->workspace->users()->attach($member, ['role' => 'member']);

        return [ChecklistItem::factory()->for($task)->create(), $member];
    }
}
