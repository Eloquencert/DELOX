<?php

declare(strict_types=1);

use App\Services\FractionalIndexingService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->setPositionCollation('"C"');
        $this->renumberDuplicatePositions('columns', 'project_id');
        $this->renumberDuplicatePositions('tasks', 'column_id');

        Schema::table('columns', function (Blueprint $table): void {
            $table->index('project_id');
        });

        Schema::table('workspace_user', function (Blueprint $table): void {
            $table->index('user_id');
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->index('assignee_id');
            $table->index('due_date');
            $table->dropForeign(['creator_id']);
            $table->unsignedBigInteger('creator_id')->nullable()->change();
            $table->foreign('creator_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::table('task_comments', function (Blueprint $table): void {
            $table->index('task_id');
            $table->dropForeign(['user_id']);
            $table->unsignedBigInteger('user_id')->nullable()->change();
            $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
        });

        Schema::table('messages', function (Blueprint $table): void {
            $table->dropForeign(['user_id']);
            $table->unsignedBigInteger('user_id')->nullable()->change();
            $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
            $table->dropForeign(['task_id']);
            $table->foreign('task_id')->references('id')->on('tasks')->cascadeOnDelete();
        });
    }

    /**
     * Author columns stay nullable: rows left by deleted accounts cannot be restored.
     */
    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table): void {
            $table->dropForeign(['task_id']);
            $table->foreign('task_id')->references('id')->on('tasks')->nullOnDelete();
            $table->dropForeign(['user_id']);
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::table('task_comments', function (Blueprint $table): void {
            $table->dropForeign(['user_id']);
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->dropIndex(['task_id']);
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropForeign(['creator_id']);
            $table->foreign('creator_id')->references('id')->on('users')->cascadeOnDelete();
            $table->dropIndex(['due_date']);
            $table->dropIndex(['assignee_id']);
        });

        Schema::table('workspace_user', function (Blueprint $table): void {
            $table->dropIndex(['user_id']);
        });

        Schema::table('columns', function (Blueprint $table): void {
            $table->dropIndex(['project_id']);
        });

        $this->setPositionCollation('"default"');
    }

    /**
     * Position keys are compared byte by byte in PHP, so PostgreSQL must sort them the same way.
     */
    private function setPositionCollation(string $collation): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        foreach (['columns', 'tasks'] as $table) {
            DB::statement("ALTER TABLE {$table} ALTER COLUMN position TYPE varchar(255) COLLATE {$collation}");
        }
    }

    private function renumberDuplicatePositions(string $table, string $parentColumn): void
    {
        $indexing = new FractionalIndexingService;

        $parentIds = DB::table($table)
            ->select($parentColumn)
            ->groupBy($parentColumn, 'position')
            ->havingRaw('count(*) > 1')
            ->pluck($parentColumn)
            ->unique();

        foreach ($parentIds as $parentId) {
            $position = null;
            $ids = DB::table($table)
                ->where($parentColumn, $parentId)
                ->orderBy('position')
                ->orderBy('id')
                ->pluck('id');

            foreach ($ids as $id) {
                $position = $indexing->generateKeyBetween($position, null);
                DB::table($table)->where('id', $id)->update(['position' => $position]);
            }
        }
    }
};
