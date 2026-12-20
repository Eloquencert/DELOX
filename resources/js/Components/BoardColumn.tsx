import TaskCard from '@/Components/TaskCard';
import Kbd from '@/Components/ui/Kbd';
import { useTranslation } from '@/lib/i18n';
import { useBoardStore } from '@/stores/useBoardStore';
import { confirmAction } from '@/stores/useConfirmStore';
import { BoardColumn as BoardColumnType, BoardTask } from '@/types/delox';
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import axios from 'axios';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { FormEvent, memo, useState } from 'react';

interface BoardColumnProps {
    column: BoardColumnType;
    projectId: number;
    projectKey: string;
    canManage: boolean;
    isFirst: boolean;
    isFiltered: boolean;
    onOpenTask: (task: BoardTask) => void;
    highlightedTaskIds?: Set<number>;
}

function BoardColumn({
    column,
    projectId,
    projectKey,
    canManage,
    isFirst,
    isFiltered,
    onOpenTask,
    highlightedTaskIds,
}: BoardColumnProps) {
    const { t } = useTranslation();
    const addTask = useBoardStore((state) => state.addTask);
    const removeColumn = useBoardStore((state) => state.removeColumn);
    const setError = useBoardStore((state) => state.setError);
    const [title, setTitle] = useState('');
    const [creating, setCreating] = useState(false);

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
        isOver,
    } = useSortable({
        id: `column-${column.id}`,
        data: { type: 'column', columnId: column.id },
        disabled: !canManage,
    });

    const createTask = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const taskTitle = title.trim();

        if (!taskTitle || creating) {
            return;
        }

        setCreating(true);

        try {
            const response = await window.axios.post<{ task: BoardTask }>(
                route('tasks.store', { project: projectId }),
                {
                    column_id: column.id,
                    title: taskTitle,
                    priority: 'medium',
                },
            );
            addTask(response.data.task);
            setTitle('');
        } catch (error: unknown) {
            setError(
                axios.isAxiosError<{ message?: string }>(error)
                    ? (error.response?.data?.message ??
                          t('board.create_task_error'))
                    : t('board.create_task_error'),
            );
        } finally {
            setCreating(false);
        }
    };

    const deleteColumn = async () => {
        const confirmed = await confirmAction({
            title: t('board.delete_column', { name: column.name }),
            message: t('board.delete_column_confirm', { name: column.name }),
            confirmLabel: t('common.delete'),
        });

        if (!confirmed) {
            return;
        }

        try {
            await window.axios.delete(
                route('columns.destroy', { column: column.id }),
            );
            removeColumn(column.id);
        } catch (error: unknown) {
            setError(
                axios.isAxiosError<{ message?: string }>(error)
                    ? (error.response?.data?.message ?? 'board.update_error')
                    : 'board.update_error',
            );
        }
    };

    return (
        <section
            ref={setNodeRef}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            className={`flex h-full w-[82vw] shrink-0 snap-start flex-col rounded-2xl border border-border bg-surface-subtle md:w-72 ${
                isDragging
                    ? 'opacity-60'
                    : isOver
                      ? 'ring-2 ring-accent-primary/40'
                      : ''
            }`}
            aria-label={t('board.column_label', { name: column.name })}
        >
            <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border px-2">
                <div
                    className={`flex min-w-0 items-center gap-2 ${canManage ? '' : 'pl-1.5'}`}
                >
                    {canManage && (
                        <button
                            type="button"
                            className="flex h-8 w-6 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary active:cursor-grabbing"
                            aria-label={t('board.reorder_column', {
                                name: column.name,
                            })}
                            {...attributes}
                            {...listeners}
                        >
                            <GripVertical size={16} aria-hidden="true" />
                        </button>
                    )}
                    <h2
                        className="truncate text-sm font-bold normal-case tracking-normal text-ink"
                        title={column.name}
                    >
                        {column.name}
                    </h2>
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium tabular-nums text-ink-muted">
                        {column.tasks.length}
                    </span>
                </div>
                {canManage && (
                    <button
                        type="button"
                        onClick={() => void deleteColumn()}
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-danger hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                        aria-label={t('board.delete_column', {
                            name: column.name,
                        })}
                        title={t('common.delete')}
                    >
                        <Trash2 size={15} aria-hidden="true" />
                    </button>
                )}
            </header>

            <SortableContext
                items={column.tasks.map((task) => `task-${task.id}`)}
                strategy={verticalListSortingStrategy}
            >
                <div className="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden p-2">
                    {column.tasks.length === 0 && (
                        <p className="m-auto max-w-52 text-center text-sm leading-5 text-ink-muted">
                            {t(
                                isFiltered
                                    ? 'board.no_search_results'
                                    : 'board.empty_column',
                            )}
                        </p>
                    )}
                    {column.tasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            projectKey={projectKey}
                            canDrag={canManage}
                            onOpen={onOpenTask}
                            highlighted={highlightedTaskIds?.has(task.id)}
                        />
                    ))}
                </div>
            </SortableContext>

            {canManage && (
                <form
                    onSubmit={createTask}
                    className="flex shrink-0 items-center gap-2 border-t border-border p-2"
                >
                    <div className="relative min-w-0 flex-1">
                        <input
                            data-create-task
                            aria-label={t('board.create_task')}
                            value={title}
                            placeholder={t('board.add_task_placeholder')}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={255}
                            className="peer h-10 w-full rounded-xl border border-border bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                        />
                        {isFirst && title === '' && (
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 right-2.5 hidden items-center peer-focus:hidden md:flex"
                            >
                                <Kbd>C</Kbd>
                            </span>
                        )}
                    </div>
                    <button
                        type="submit"
                        disabled={creating || title.trim().length === 0}
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent-text hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-transparent disabled:text-ink-muted"
                        aria-label={t('board.create_task')}
                    >
                        <Plus size={16} aria-hidden="true" />
                    </button>
                </form>
            )}
        </section>
    );
}

export default memo(BoardColumn);
