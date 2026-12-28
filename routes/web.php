<?php

declare(strict_types=1);

use App\Http\Controllers\ChecklistItemController;
use App\Http\Controllers\ColumnController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LabelController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\MyTasksController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectBoardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectMessageController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\TaskCommentController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\WorkspaceController;
use App\Http\Controllers\WorkspaceMemberController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::patch('/locale', [LocaleController::class, 'update'])->name('locale.update');

Route::get('/', function () {
    if (auth()->check()) {
        return to_route('dashboard');
    }

    return Inertia::render('Welcome');
});

Route::middleware('auth')->group(function () {
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])
        ->name('notifications.read');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead'])
        ->name('notifications.read-all');
    Route::post('/push-subscriptions', [PushSubscriptionController::class, 'store'])
        ->name('push-subscriptions.store');
    Route::delete('/push-subscriptions', [PushSubscriptionController::class, 'destroy'])
        ->name('push-subscriptions.destroy');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profile/avatar', [ProfileController::class, 'avatar'])->name('profile.avatar');
    Route::delete('/profile/avatar', [ProfileController::class, 'removeAvatar'])->name('profile.avatar.destroy');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/my-tasks', [MyTasksController::class, 'index'])->name('my-tasks');

    Route::post('/workspaces', [WorkspaceController::class, 'store'])->name('workspaces.store');
    Route::delete('/workspaces/{workspace}', [WorkspaceController::class, 'destroy'])
        ->name('workspaces.destroy');
    Route::get('/workspaces/{workspace}', [WorkspaceController::class, 'show'])
        ->name('workspaces.show');
    Route::get('/workspaces/{workspace}/members', [WorkspaceController::class, 'members'])
        ->name('workspaces.members');
    Route::post('/workspaces/{workspace}/members', [WorkspaceMemberController::class, 'store'])
        ->name('workspaces.members.store');
    Route::patch('/workspaces/{workspace}/members/{user}', [WorkspaceMemberController::class, 'update'])
        ->scopeBindings()
        ->name('workspaces.members.update');
    Route::delete('/workspaces/{workspace}/members/{user}', [WorkspaceMemberController::class, 'destroy'])
        ->scopeBindings()
        ->name('workspaces.members.destroy');

    Route::post('/workspaces/{workspace}/projects', [ProjectController::class, 'store'])
        ->name('projects.store');
    Route::patch('/projects/{project}', [ProjectController::class, 'update'])
        ->name('projects.update');
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy'])
        ->name('projects.destroy');
    Route::get('/projects/{project}/board', [ProjectBoardController::class, 'show'])
        ->name('projects.board');
    Route::get('/projects/{project}/messages', [ProjectMessageController::class, 'index'])
        ->name('projects.messages.index');
    Route::post('/projects/{project}/messages', [ProjectMessageController::class, 'store'])
        ->name('projects.messages.store');
    Route::patch('/projects/{project}/messages/read', [ProjectMessageController::class, 'markRead'])
        ->name('projects.messages.read');

    Route::post('/projects/{project}/tasks', [TaskController::class, 'store'])->name('tasks.store');
    Route::patch('/tasks/{task}', [TaskController::class, 'update'])->name('tasks.update');
    Route::patch('/tasks/{task}/move', [TaskController::class, 'move'])->name('tasks.move');
    Route::delete('/tasks/{task}', [TaskController::class, 'destroy'])->name('tasks.destroy');
    Route::post('/tasks/{task}/comments', [TaskCommentController::class, 'store'])
        ->name('tasks.comments.store');
    Route::post('/tasks/{task}/checklist-items', [ChecklistItemController::class, 'store'])
        ->name('checklist-items.store');
    Route::patch('/checklist-items/{checklistItem}', [ChecklistItemController::class, 'update'])
        ->name('checklist-items.update');
    Route::delete('/checklist-items/{checklistItem}', [ChecklistItemController::class, 'destroy'])
        ->name('checklist-items.destroy');

    Route::post('/projects/{project}/labels', [LabelController::class, 'store'])->name('labels.store');
    Route::patch('/labels/{label}', [LabelController::class, 'update'])->name('labels.update');
    Route::delete('/labels/{label}', [LabelController::class, 'destroy'])->name('labels.destroy');

    Route::post('/projects/{project}/columns', [ColumnController::class, 'store'])
        ->name('columns.store');
    Route::patch('/columns/{column}/move', [ColumnController::class, 'move'])->name('columns.move');
    Route::delete('/columns/{column}', [ColumnController::class, 'destroy'])->name('columns.destroy');
});

require __DIR__.'/auth.php';
