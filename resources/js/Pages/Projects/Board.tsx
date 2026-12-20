import ActivityFeed from '@/Components/ActivityFeed';
import BoardColumn from '@/Components/BoardColumn';
import ProjectChatDrawer from '@/Components/Chat/ProjectChatDrawer';
import Dropdown from '@/Components/Dropdown';
import { BoardSkeleton } from '@/Components/ui/SkeletonShimmer';
import TaskDetailDrawer from '@/Components/TaskDetailDrawer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { useTranslation } from '@/lib/i18n';
import { useBoardStore } from '@/stores/useBoardStore';
import {
    BoardColumn as BoardColumnType,
    BoardTask,
    ProjectActivity,
    ProjectBoard,
    TaskPriority,
    User,
} from '@/types/delox';
import {
    closestCorners,
    DndContext,
    DragOverlay,
    DragStartEvent,
    DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Head, router, useForm, usePoll } from '@inertiajs/react';
import axios from 'axios';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { History, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react';

interface BoardPageProps {
    project: ProjectBoard;
    columns: BoardColumnType[];
    activities: ProjectActivity[];
    members: User[];
    canManageProjects: boolean;
}

interface TaskEvent {
    task: BoardTask;
}

interface TaskDeletedEvent {
    taskId: number;
}

interface ColumnEvent {
    column: Omit<BoardColumnType, 'tasks'>;
}

interface ColumnDeletedEvent {
    columnId: number;
}

interface CommentEvent {
    comment: BoardTask['comments'][number];
}

export default function Board({
    project,
    columns,
    activities,
    members,
    canManageProjects,
}: BoardPageProps) {
    const { t } = useTranslation();
    const boardColumns = useBoardStore((state) => state.columns);
    const activeTaskId = useBoardStore((state) => state.activeTaskId);
    const error = useBoardStore((state) => state.error);
    const setColumns = useBoardStore((state) => state.setColumns);
    const setActiveTaskId = useBoardStore((state) => state.setActiveTaskId);
    const clearError = useBoardStore((state) => state.clearError);
    const updateTask = useBoardStore((state) => state.updateTask);
    const removeTask = useBoardStore((state) => state.removeTask);
    const addColumn = useBoardStore((state) => state.addColumn);
    const updateColumn = useBoardStore((state) => state.updateColumn);
    const removeColumn = useBoardStore((state) => state.removeColumn);
    const addComment = useBoardStore((state) => state.addComment);
    const moveTask = useBoardStore((state) => state.moveTask);
    const moveColumn = useBoardStore((state) => state.moveColumn);
    const setError = useBoardStore((state) => state.setError);

    const [search, setSearch] = useState('');
    const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>(
        'all',
    );
    const [assigneeFilter, setAssigneeFilter] = useState('all');
    const [newColumnName, setNewColumnName] = useState('');
    const [creatingColumn, setCreatingColumn] = useState(false);
    const [editingProject, setEditingProject] = useState(false);
    const [activityOpen, setActivityOpen] = useState(false);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [boardHydrated, setBoardHydrated] = useState(false);
    const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
    const [draggedColumnId, setDraggedColumnId] = useState<number | null>(null);
    const [activeViewers, setActiveViewers] = useState<
        Array<{ id: number; name: string }>
    >([]);
    const [remoteHighlightedTaskIds, setRemoteHighlightedTaskIds] = useState<
        Set<number>
    >(new Set());
    const [chatOpen, setChatOpen] = useState(false);
    const [chatTaskId, setChatTaskId] = useState<number | null>(null);
    const [chatUnread, setChatUnread] = useState(0);
    const chatOpenRef = useRef(chatOpen);
    const { start: startActivityPolling, stop: stopActivityPolling } = usePoll(
        30_000,
        { only: ['activities'] },
        { autoStart: false },
    );
    const requestedTaskId = new URLSearchParams(window.location.search).get(
        'task_id',
    );
    const projectForm = useForm({
        name: project.name,
        key: project.key,
        description: project.description ?? '',
    });

    useEffect(() => {
        chatOpenRef.current = chatOpen;
    }, [chatOpen]);

    useEffect(() => {
        setColumns(columns);
        setBoardHydrated(true);
    }, [columns, setColumns]);

    useEffect(() => {
        const focusCreateTask = () => {
            window.setTimeout(() => {
                document
                    .querySelector<HTMLInputElement>('[data-create-task]')
                    ?.focus();
            }, 0);
        };

        const handleShortcut = (event: KeyboardEvent) => {
            if (
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement ||
                event.target instanceof HTMLSelectElement
            ) {
                return;
            }

            if (event.key.toLowerCase() === 'c') {
                event.preventDefault();
                focusCreateTask();
            } else if (event.key === '/') {
                event.preventDefault();
                document
                    .querySelector<HTMLInputElement>('#task-search')
                    ?.focus();
            } else if (event.key === 'Escape') {
                setActiveTaskId(null);
                setEditingProject(false);
            }
        };

        window.addEventListener('delox:create-task', focusCreateTask);
        window.addEventListener('keydown', handleShortcut);
        return () => {
            window.removeEventListener('delox:create-task', focusCreateTask);
            window.removeEventListener('keydown', handleShortcut);
        };
    }, [setActiveTaskId]);

    useEffect(() => {
        if (requestedTaskId === null) {
            return;
        }

        const taskId = Number(requestedTaskId);
        const taskExists = columns.some((column) =>
            column.tasks.some((task) => task.id === taskId),
        );

        if (Number.isSafeInteger(taskId) && taskExists) {
            setActiveTaskId(taskId);
        }
    }, [columns, requestedTaskId, setActiveTaskId]);

    useEffect(() => {
        if (activityOpen) {
            startActivityPolling();
        } else {
            stopActivityPolling();
        }

        return stopActivityPolling;
    }, [activityOpen, startActivityPolling, stopActivityPolling]);

    useEffect(() => {
        const echo = window.Echo;

        if (!echo) {
            return;
        }

        const channel = echo.private(`project.${project.id}`);

        const highlightTask = (taskId: number) => {
            setRemoteHighlightedTaskIds((ids) => {
                const next = new Set(ids);
                next.add(taskId);
                return next;
            });
            window.setTimeout(() => {
                setRemoteHighlightedTaskIds((ids) => {
                    const next = new Set(ids);
                    next.delete(taskId);
                    return next;
                });
            }, 1600);
        };

        channel
            .listen('.TaskCreated', (event: TaskEvent) => updateTask(event.task))
            .listen('.TaskUpdated', (event: TaskEvent) => {
                updateTask(event.task);
                highlightTask(event.task.id);
            })
            .listen('.TaskMoved', (event: TaskEvent) => {
                updateTask(event.task);
                highlightTask(event.task.id);
            })
            .listen('.TaskDeleted', (event: TaskDeletedEvent) =>
                removeTask(event.taskId),
            )
            .listen('.ColumnCreated', (event: ColumnEvent) =>
                addColumn({ ...event.column, tasks: [] }),
            )
            .listen('.ColumnMoved', (event: ColumnEvent) => {
                const currentColumn = useBoardStore
                    .getState()
                    .columns.find((column) => column.id === event.column.id);

                if (currentColumn) {
                    updateColumn({
                        ...currentColumn,
                        position: event.column.position,
                    });
                }
            })
            .listen('.ColumnDeleted', (event: ColumnDeletedEvent) =>
                removeColumn(event.columnId),
            )
            .listen('.TaskCommentCreated', (event: CommentEvent) =>
                addComment(event.comment),
            )
            .listen('.MessageSent', () => {
                if (!chatOpenRef.current) {
                    setChatUnread((count) => count + 1);
                }
            });

        const presenceChannel = echo.join(`presence-project.${project.id}`);
        presenceChannel
            .here((members: Array<{ id: number; name: string }>) =>
                setActiveViewers(members),
            )
            .joining((member: { id: number; name: string }) =>
                setActiveViewers((viewers) =>
                    viewers.some((viewer) => viewer.id === member.id)
                        ? viewers
                        : [...viewers, member],
                ),
            )
            .leaving((member: { id: number; name: string }) =>
                setActiveViewers((viewers) =>
                    viewers.filter((viewer) => viewer.id !== member.id),
                ),
            );

        return () => {
            echo.leave(`project.${project.id}`);
            echo.leave(`presence-project.${project.id}`);
        };
    }, [
        addColumn,
        addComment,
        project.id,
        removeColumn,
        removeTask,
        updateColumn,
        updateTask,
    ]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const allTasks = useMemo(
        () => boardColumns.flatMap((column) => column.tasks),
        [boardColumns],
    );
    const selectedTask =
        allTasks.find((task) => task.id === activeTaskId) ?? null;
    const selectedColumnName =
        boardColumns.find((column) => column.id === selectedTask?.column_id)
            ?.name ?? t('common.unknown');

    const filteredColumns = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase();

        return boardColumns.map((column) => ({
            ...column,
            tasks: column.tasks.filter((task) => {
                const matchesSearch =
                    normalizedSearch.length === 0 ||
                    task.title.toLocaleLowerCase().includes(normalizedSearch) ||
                    `${project.key}-${task.number}`
                        .toLocaleLowerCase()
                        .includes(normalizedSearch);
                const matchesPriority =
                    priorityFilter === 'all' || task.priority === priorityFilter;
                const matchesAssignee =
                    assigneeFilter === 'all' ||
                    (assigneeFilter === 'unassigned'
                        ? task.assignee_id === null
                        : task.assignee_id?.toString() === assigneeFilter);

                return matchesSearch && matchesPriority && matchesAssignee;
            }),
        }));
    }, [assigneeFilter, boardColumns, priorityFilter, project.key, search]);

    const createColumn = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = newColumnName.trim();

        if (!canManageProjects || !name || creatingColumn) {
            return;
        }

        setCreatingColumn(true);
        clearError();

        try {
            const response = await window.axios.post<{
                column: Omit<BoardColumnType, 'tasks'>;
            }>(route('columns.store', { project: project.id }), { name });

            addColumn({ ...response.data.column, tasks: [] });
            setNewColumnName('');
        } catch (requestError: unknown) {
            setError(
                axios.isAxiosError<{ message?: string }>(requestError)
                    ? requestError.response?.data?.message ??
                      t('board.create_column_error')
                    : t('board.create_column_error'),
            );
        } finally {
            setCreatingColumn(false);
        }
    };

    const startDrag = ({ active }: DragStartEvent) => {
        const activeData = active.data.current;

        if (activeData?.type === 'task') {
            setDraggedTaskId(activeData.taskId as number);
        } else if (activeData?.type === 'column') {
            setDraggedColumnId(activeData.columnId as number);
        }
    };

    const finishDrag = ({ active, over }: DragEndEvent) => {
        setDraggedTaskId(null);
        setDraggedColumnId(null);

        if (!canManageProjects || !over || active.id === over.id) {
            return;
        }

        const activeData = active.data.current;
        const overData = over.data.current;

        if (!activeData || !overData) {
            return;
        }

        if (activeData.type === 'column') {
            const columnId = activeData.columnId;
            const destinationColumnId = overData.columnId;

            if (
                typeof columnId !== 'number' ||
                typeof destinationColumnId !== 'number'
            ) {
                return;
            }

            const sourceIndex = boardColumns.findIndex(
                (column) => column.id === columnId,
            );
            const overIndex = boardColumns.findIndex(
                (column) => column.id === destinationColumnId,
            );
            const withoutActive = boardColumns.filter(
                (column) => column.id !== columnId,
            );
            let destinationIndex = withoutActive.findIndex(
                (column) => column.id === destinationColumnId,
            );

            if (sourceIndex < overIndex) {
                destinationIndex += 1;
            }

            void moveColumn(columnId, destinationIndex);

            return;
        }

        if (activeData.type !== 'task') {
            return;
        }

        const taskId = activeData.taskId;
        const destinationColumnId = overData.columnId;

        if (
            typeof taskId !== 'number' ||
            typeof destinationColumnId !== 'number'
        ) {
            return;
        }

        const sourceColumn = boardColumns.find((column) =>
            column.tasks.some((task) => task.id === taskId),
        );
        const destinationColumn = boardColumns.find(
            (column) => column.id === destinationColumnId,
        );

        if (!sourceColumn || !destinationColumn) {
            return;
        }

        const destinationTasks = destinationColumn.tasks.filter(
            (task) => task.id !== taskId,
        );
        let destinationIndex =
            overData.type === 'task'
                ? destinationTasks.findIndex((task) => task.id === overData.taskId)
                : destinationTasks.length;

        if (destinationIndex < 0) {
            destinationIndex = destinationTasks.length;
        }

        if (
            sourceColumn.id === destinationColumn.id &&
            sourceColumn.tasks.findIndex((task) => task.id === taskId) <
            destinationColumn.tasks.findIndex(
                (task) => task.id === overData.taskId,
            )
        ) {
            destinationIndex += 1;
        }

        void moveTask(taskId, destinationColumnId, destinationIndex);
    };

    const saveProject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        projectForm.transform((data) => ({
            ...data,
            key: data.key.trim().toUpperCase(),
        }));
        projectForm.patch(route('projects.update', { project: project.id }), {
            onSuccess: () => setEditingProject(false),
        });
    };

    const deleteProject = () => {
        if (
            !window.confirm(
                t('board.delete_project_confirm', { name: project.name }),
            )
        ) {
            return;
        }

        router.delete(route('projects.destroy', { project: project.id }));
    };

    const openProjectChat = () => {
        setChatTaskId(null);
        setChatOpen(true);
        setChatUnread(0);
    };

    const openActivityFeed = () => {
        setActivityOpen(true);
        router.reload({ only: ['activities'] });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${project.key} · ${project.name}`} />

            <main className="flex h-[calc(100dvh-4rem)] min-h-0 flex-col overflow-hidden bg-canvas">
                <header className="border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-sm md:px-6 md:py-4">
                    <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="rounded-lg bg-sand/30 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-[#5a3626]">
                            {project.key}
                        </span>
                        <h1 className="truncate text-lg font-semibold tracking-tight text-ink">
                            {project.name}
                        </h1>
                        {activeViewers.length > 0 && (
                            <div className="hidden items-center -space-x-2 sm:flex">
                                {activeViewers.slice(0, 4).map((viewer) => (
                                    <span
                                        key={viewer.id}
                                        title={viewer.name}
                                        className="flex size-7 items-center justify-center rounded-full border-2 border-surface bg-accent-primary text-[9px] font-bold text-accent-text"
                                    >
                                        {viewer.name.slice(0, 1).toUpperCase()}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="hidden items-center gap-2 md:flex">
                        <button
                            type="button"
                            onClick={openProjectChat}
                            className="delox-brutal-interactive border-2 border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs font-bold"
                        >
                            {t('chat.button')} [{String(chatUnread).padStart(2, '0')}]
                        </button>
                        {canManageProjects && (
                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                        aria-label={t('board.edit_project')}
                                    >
                                        <MoreHorizontal size={18} aria-hidden="true" />
                                    </button>
                                </Dropdown.Trigger>
                                <Dropdown.Content width="48" contentClasses="bg-surface py-1">
                                    <button
                                        type="button"
                                        onClick={() => setEditingProject(true)}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm font-medium text-ink-body hover:bg-sand/15"
                                    >
                                        <Pencil size={15} aria-hidden="true" />
                                        {t('board.edit_project')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={deleteProject}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm font-medium text-[#9f4633] hover:bg-[#c96a50]/10 dark:text-[#f87171]"
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                        {t('board.delete_project')}
                                    </button>
                                </Dropdown.Content>
                            </Dropdown>
                        )}
                        <label htmlFor="task-search" className="sr-only">
                            {t('common.search_tasks')}
                        </label>
                        <input
                            id="task-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={t('common.search_tasks_placeholder')}
                            className="w-44 rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body placeholder:text-ink-muted/70 focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                        />
                        <select
                            value={priorityFilter}
                            onChange={(event) =>
                                setPriorityFilter(
                                    event.target.value as TaskPriority | 'all',
                                )
                            }
                            aria-label={t('common.filter_priority')}
                            className="rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                        >
                            <option value="all">
                                {t('board.priority_filter', { value: t('common.all') })}
                            </option>
                            {(['urgent', 'high', 'medium', 'low'] as const).map(
                                (priority) => (
                                    <option key={priority} value={priority}>
                                        {t('board.priority_filter', { value: t(`board.priority_${priority}`) })}
                                    </option>
                                ),
                            )}
                        </select>
                        <label htmlFor="assignee-filter" className="sr-only">
                            {t('common.filter_assignee')}
                        </label>
                        <select
                            id="assignee-filter"
                            value={assigneeFilter}
                            onChange={(event) =>
                                setAssigneeFilter(event.target.value)
                            }
                            className="max-w-40 rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                        >
                            <option value="all">
                                {t('common.all_assignees')}
                            </option>
                            {members.map((member) => (
                                <option key={member.id} value={member.id}>
                                    {member.name}
                                </option>
                            ))}
                            <option value="unassigned">
                                {t('common.unassigned')}
                            </option>
                        </select>
                    </div>
                    <div className="flex items-center gap-2 md:hidden">
                        <button
                            type="button"
                            onClick={openProjectChat}
                            className="rounded-xl border border-border px-3 py-2 font-mono text-xs font-bold text-ink-body"
                        >
                            {t('chat.button')} [{String(chatUnread).padStart(2, '0')}]
                        </button>
                        {canManageProjects && (
                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="inline-flex size-9 items-center justify-center rounded-xl border border-border text-ink-body"
                                        aria-label={t('board.project_actions')}
                                    >
                                        <MoreHorizontal size={18} aria-hidden="true" />
                                    </button>
                                </Dropdown.Trigger>
                                <Dropdown.Content width="48" contentClasses="bg-surface py-1">
                                    <button
                                        type="button"
                                        onClick={() => setEditingProject(true)}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm font-medium text-ink-body hover:bg-sand/15"
                                    >
                                        <Pencil size={15} aria-hidden="true" />
                                        {t('board.edit_project')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={deleteProject}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm font-medium text-[#9f4633] hover:bg-[#c96a50]/10 dark:text-[#f87171]"
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                        {t('board.delete_project')}
                                    </button>
                                </Dropdown.Content>
                            </Dropdown>
                        )}
                        <button
                            type="button"
                            onClick={() => setMobileFiltersOpen((open) => !open)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold text-ink-body"
                            aria-expanded={mobileFiltersOpen}
                        >
                            {t('common.filters')}
                            {(search.trim() ||
                                priorityFilter !== 'all' ||
                                assigneeFilter !== 'all') && (
                                <span className="flex size-5 items-center justify-center rounded-full bg-sage/30 text-[10px]">
                                    {(search.trim() ? 1 : 0) +
                                        (priorityFilter !== 'all' ? 1 : 0) +
                                        (assigneeFilter !== 'all' ? 1 : 0)}
                                </span>
                            )}
                        </button>
                    </div>
                    </div>

                    {mobileFiltersOpen && (
                        <div className="mt-3 grid gap-2 border-t border-border pt-3 md:hidden">
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('common.search_tasks_placeholder')}
                                className="w-full rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body"
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <select
                                    value={priorityFilter}
                                    onChange={(event) =>
                                        setPriorityFilter(
                                            event.target.value as TaskPriority | 'all',
                                        )
                                    }
                                    className="min-w-0 rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body"
                                    aria-label={t('common.filter_priority')}
                                >
                                    <option value="all">{t('board.priority_filter', { value: t('common.all') })}</option>
                                    {(['urgent', 'high', 'medium', 'low'] as const).map(
                                        (priority) => (
                                            <option key={priority} value={priority}>
                                                {t('board.priority_filter', { value: t(`board.priority_${priority}`) })}
                                            </option>
                                        ),
                                    )}
                                </select>
                                <select
                                    value={assigneeFilter}
                                    onChange={(event) =>
                                        setAssigneeFilter(event.target.value)
                                    }
                                    className="min-w-0 rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body"
                                >
                                    <option value="all">{t('common.all_assignees')}</option>
                                    {members.map((member) => (
                                        <option key={member.id} value={member.id}>
                                            {member.name}
                                        </option>
                                    ))}
                                    <option value="unassigned">{t('common.unassigned')}</option>
                                </select>
                            </div>
                        </div>
                    )}
                </header>

                {error && (
                    <div
                        role="alert"
                        className="flex items-center justify-between gap-3 border-b border-[#c96a50]/30 bg-[#c96a50]/10 px-6 py-3 text-sm text-[#8f3822]"
                    >
                        {t(error)}
                        <button
                            type="button"
                            onClick={clearError}
                            className="font-medium underline"
                        >
                            {t('common.dismiss')}
                        </button>
                    </div>
                )}

                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-0 py-4 md:p-6">
                    <div className="flex items-center justify-between gap-4 px-4 md:px-0">
                        <p className="hidden text-xs text-ink-muted md:block">
                            {t('board.keep_moving')}
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={openActivityFeed}
                                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-ink-body transition hover:border-sage hover:bg-sage/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50"
                            >
                                <History size={15} aria-hidden="true" />
                                {t('common.activity')}
                            </button>
                        </div>
                    </div>

                    <DndContext
                        sensors={canManageProjects ? sensors : []}
                        collisionDetection={closestCorners}
                        onDragStart={startDrag}
                        onDragEnd={finishDrag}
                        onDragCancel={() => {
                            setDraggedTaskId(null);
                            setDraggedColumnId(null);
                        }}
                    >
                        {!boardHydrated ? (
                            <BoardSkeleton />
                        ) : (
                        <SortableContext
                            items={boardColumns.map(
                                (column) => `column-${column.id}`,
                            )}
                            strategy={horizontalListSortingStrategy}
                        >
                            <div className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto px-4 pb-4 snap-x snap-mandatory md:gap-4 md:px-0 md:snap-none">
                                {filteredColumns.map((column) => (
                                    <BoardColumn
                                        key={column.id}
                                        column={column}
                                        projectId={project.id}
                                        projectKey={project.key}
                                        canManage={canManageProjects}
                                        onOpenTask={(task) =>
                                            setActiveTaskId(task.id)
                                        }
                                        highlightedTaskIds={
                                            remoteHighlightedTaskIds
                                        }
                                    />
                                ))}
                                {canManageProjects && (
                                    <form
                                        onSubmit={createColumn}
                                        className="flex w-[82vw] shrink-0 snap-start items-center gap-2 rounded-2xl border border-dashed border-sage/60 bg-surface p-3 md:w-72"
                                    >
                                        <label
                                            htmlFor="new-column-name"
                                            className="sr-only"
                                        >
                                            {t('board.new_column')}
                                        </label>
                                        <input
                                            id="new-column-name"
                                            value={newColumnName}
                                            onChange={(event) =>
                                                setNewColumnName(event.target.value)
                                            }
                                            placeholder={t('board.new_column')}
                                            maxLength={100}
                                            className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body placeholder:text-ink-muted/70"
                                        />
                                        <button
                                            type="submit"
                                            disabled={
                                                creatingColumn ||
                                                !newColumnName.trim()
                                            }
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-accent-text disabled:cursor-not-allowed disabled:opacity-55"
                                        >
                                            <span aria-hidden="true">+</span>
                                            {t('board.add_column')}
                                        </button>
                                    </form>
                                )}
                                {boardColumns.length === 0 && (
                                    <p className="rounded-2xl border border-dashed border-sage/60 bg-surface/60 p-6 text-sm text-ink-muted">
                                        {t('board.no_columns')}
                                    </p>
                                )}
                                {boardColumns.length > 0 &&
                                    filteredColumns.every(
                                        (column) => column.tasks.length === 0,
                                    ) &&
                                    (search.trim() ||
                                        priorityFilter !== 'all' ||
                                        assigneeFilter !== 'all') && (
                                        <p className="w-72 shrink-0 rounded-2xl border border-dashed border-border bg-surface/60 p-6 text-sm text-ink-muted">
                                            {t('board.no_search_results')}
                                        </p>
                                    )}
                            </div>
                        </SortableContext>
                        )}
                        {createPortal(
                        <DragOverlay
                            zIndex={9999}
                            dropAnimation={{
                                duration: 180,
                                easing: 'ease-out',
                            }}
                        >
                            {draggedTaskId !== null
                                ? (() => {
                                      const task = boardColumns
                                          .flatMap((column) => column.tasks)
                                          .find(
                                              (item) =>
                                                  item.id === draggedTaskId,
                                          );

                                      return task ? (
                                          <div className="w-80 rotate-2 rounded-xl border-2 border-[#06151E] bg-surface p-3.5 shadow-2xl dark:border-[#F1E9E1]">
                                              <p className="text-sm font-semibold text-ink">
                                                  {task.title}
                                              </p>
                                          </div>
                                      ) : null;
                                  })()
                                : draggedColumnId !== null
                                  ? (() => {
                                        const column = boardColumns.find(
                                            (item) =>
                                                item.id === draggedColumnId,
                                        );

                                        return column ? (
                                            <div className="w-80 rotate-2 rounded-2xl border-2 border-[#06151E] bg-surface-subtle p-4 shadow-2xl dark:border-[#F1E9E1]">
                                                <p className="text-sm font-semibold text-ink">
                                                    {column.name}
                                                </p>
                                            </div>
                                        ) : null;
                                    })()
                                  : null}
                        </DragOverlay>,
                        document.body,
                    )}
                    </DndContext>
                </div>
            </main>

            {activityOpen && (
                <ActivityFeed
                    activities={activities}
                    onClose={() => setActivityOpen(false)}
                    onSelectTask={(taskId) => {
                        setActivityOpen(false);
                        setActiveTaskId(taskId);
                    }}
                />
            )}

            <TaskDetailDrawer
                task={selectedTask}
                members={members}
                projectKey={project.key}
                columnName={selectedColumnName}
                canManage={canManageProjects}
                onClose={() => setActiveTaskId(null)}
                onTaskUpdated={updateTask}
                onTaskDeleted={removeTask}
                onCommentAdded={addComment}
                onOpenChat={(task) => {
                    setChatTaskId(task.id);
                    setChatOpen(true);
                    setChatUnread(0);
                    setActiveTaskId(null);
                }}
            />

            <ProjectChatDrawer
                open={chatOpen}
                projectId={project.id}
                projectKey={project.key}
                taskId={chatTaskId}
                taskNumber={
                    chatTaskId === null
                        ? null
                        : boardColumns
                              .flatMap((column) => column.tasks)
                              .find((task) => task.id === chatTaskId)?.number ??
                          null
                }
                onClose={() => setChatOpen(false)}
            />

            {editingProject && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setEditingProject(false);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-project-title"
                        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl"
                    >
                        <header className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <h2
                                    id="edit-project-title"
                                    className="text-lg font-semibold text-ink"
                                >
                                    {t('board.project_edit_title')}
                                </h2>
                                <p className="mt-1 text-sm text-ink-muted">
                                    {t('board.project_edit_description')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingProject(false)}
                                className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
                                aria-label={t('common.close')}
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        </header>
                        <form onSubmit={saveProject} className="space-y-4">
                            <label className="block text-sm font-semibold text-ink-body">
                                {t('common.name')}
                                <input
                                    value={projectForm.data.name}
                                    placeholder={t('common.name_placeholder')}
                                    onChange={(event) =>
                                        projectForm.setData('name', event.target.value)
                                    }
                                    maxLength={255}
                                    required
                                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                                />
                                {projectForm.errors.name && (
                                    <span role="alert" className="mt-1 block text-xs text-[#9f4633]">
                                        {projectForm.errors.name}
                                    </span>
                                )}
                            </label>
                            <label className="block text-sm font-semibold text-ink-body">
                                {t('common.key')}
                                <input
                                    value={projectForm.data.key}
                                    placeholder={t('common.key_placeholder')}
                                    onChange={(event) =>
                                        projectForm.setData(
                                            'key',
                                            event.target.value.toUpperCase().slice(0, 6),
                                        )
                                    }
                                    maxLength={6}
                                    required
                                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface-subtle font-mono uppercase tabular-nums text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                                />
                                {projectForm.errors.key && (
                                    <span role="alert" className="mt-1 block text-xs text-[#9f4633]">
                                        {projectForm.errors.key}
                                    </span>
                                )}
                            </label>
                            <label className="block text-sm font-semibold text-ink-body">
                                {t('common.description')}
                                <textarea
                                    value={projectForm.data.description}
                                    placeholder={t('common.description_placeholder')}
                                    onChange={(event) =>
                                        projectForm.setData('description', event.target.value)
                                    }
                                    rows={3}
                                    maxLength={10000}
                                    className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface-subtle text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary/40"
                                />
                                {projectForm.errors.description && (
                                    <span role="alert" className="mt-1 block text-xs text-[#9f4633]">
                                        {projectForm.errors.description}
                                    </span>
                                )}
                            </label>
                            <footer className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingProject(false)}
                                    className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-ink-body transition hover:bg-surface-subtle"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={projectForm.processing}
                                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-accent-text transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {projectForm.processing
                                        ? t('common.saving')
                                        : t('board.save_changes')}
                                </button>
                            </footer>
                        </form>
                    </section>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
