import ActivityFeed from '@/Components/ActivityFeed';
import BoardCalendar from '@/Components/BoardCalendar';
import BoardColumn from '@/Components/BoardColumn';
import ProjectChatDrawer from '@/Components/Chat/ProjectChatDrawer';
import Dropdown from '@/Components/Dropdown';
import InputError from '@/Components/InputError';
import ManageLabelsModal from '@/Components/ManageLabelsModal';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import Kbd from '@/Components/ui/Kbd';
import { BoardSkeleton } from '@/Components/ui/SkeletonShimmer';
import TaskDetailDrawer from '@/Components/TaskDetailDrawer';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { useTranslation } from '@/lib/i18n';
import { isDialogOpen, isPlainKey, isTyping } from '@/lib/shortcuts';
import { useRealtimeReconnect } from '@/lib/useRealtimeReconnect';
import { useBoardStore } from '@/stores/useBoardStore';
import { useChatStore } from '@/stores/useChatStore';
import { confirmAction } from '@/stores/useConfirmStore';
import { PageProps } from '@/types';
import {
    AppNotification,
    BoardColumn as BoardColumnType,
    BoardTask,
    ProjectActivity,
    ProjectBoard,
    TaskLabel,
    TaskPriority,
    User,
} from '@/types/delox';
import {
    closestCenter,
    closestCorners,
    CollisionDetection,
    DndContext,
    DragOverlay,
    DragStartEvent,
    DragEndEvent,
    KeyboardCode,
    KeyboardSensor,
    pointerWithin,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Head, router, useForm, usePage, usePoll } from '@inertiajs/react';
import axios from 'axios';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    CalendarDays,
    Columns3,
    History,
    MessageSquare,
    MoreHorizontal,
    Pencil,
    Plus,
    SlidersHorizontal,
    Tag,
    Trash2,
    X,
} from 'lucide-react';

interface BoardPageProps {
    project: ProjectBoard;
    columns: BoardColumnType[];
    activities: ProjectActivity[];
    labels: TaskLabel[];
    members: User[];
    canManageProjects: boolean;
}

const toolbarButtonClasses =
    'relative inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-2.5 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary';

const fieldClasses =
    'h-10 w-full min-w-0 rounded-xl border border-border bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary';

const badgeClasses =
    'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1 text-[11px] font-bold tabular-nums text-highlight-text';

interface TaskEvent {
    task: BoardTask;
}

interface LabelsEvent {
    labels: TaskLabel[];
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

/** Inertia restores the address it knows, so the parameter has to be removed through its router. */
function removeQueryParameter(name: string): void {
    const url = new URL(window.location.href);
    url.searchParams.delete(name);
    router.replace({
        url: url.pathname + url.search,
        preserveState: true,
        preserveScroll: true,
    });
}

/**
 * Picks the drop target from the pointer position, so a task moves to another
 * column as soon as the cursor is over it, wherever the dragged card sits.
 */
const detectBoardCollisions: CollisionDetection = (args) => {
    const isColumn = (container: { data: { current?: { type?: string } } }) =>
        container.data.current?.type === 'column';
    const columns = args.droppableContainers.filter(isColumn);

    if (args.active.data.current?.type === 'column') {
        return closestCenter({ ...args, droppableContainers: columns });
    }

    const pointer = args.pointerCoordinates;

    if (!pointer) {
        return closestCorners(args);
    }

    const hits = pointerWithin(args);
    const taskHit = hits.find(
        (hit) => hit.data?.droppableContainer.data.current?.type === 'task',
    );

    if (taskHit) {
        return [taskHit];
    }

    const columnHit = hits.find((hit) =>
        hit.data ? isColumn(hit.data.droppableContainer) : false,
    );

    if (!columnHit) {
        return closestCenter({ ...args, droppableContainers: columns });
    }

    const columnId = columnHit.data?.droppableContainer.data.current?.columnId;
    const tasksInColumn = args.droppableContainers.filter(
        (container) =>
            container.id !== args.active.id &&
            container.data.current?.type === 'task' &&
            container.data.current.columnId === columnId,
    );
    const lastTaskBottom = Math.max(
        ...tasksInColumn.map(
            (container) =>
                args.droppableRects.get(container.id)?.bottom ?? -Infinity,
        ),
    );

    if (tasksInColumn.length === 0 || pointer.y > lastTaskBottom) {
        return [columnHit];
    }

    return closestCenter({ ...args, droppableContainers: tasksInColumn });
};

export default function Board({
    project,
    columns,
    activities,
    labels,
    members,
    canManageProjects,
}: BoardPageProps) {
    const { t } = useTranslation();
    const { auth, notifications } = usePage<
        PageProps<{ notifications: AppNotification[] }>
    >().props;
    const boardColumns = useBoardStore((state) => state.columns);
    const activeTaskId = useBoardStore((state) => state.activeTaskId);
    const error = useBoardStore((state) => state.error);
    const boardLabels = useBoardStore((state) => state.labels);
    const setLabels = useBoardStore((state) => state.setLabels);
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
    const [labelFilter, setLabelFilter] = useState('all');
    const [view, setView] = useState<'board' | 'calendar'>('board');
    const [managingLabels, setManagingLabels] = useState(false);
    const [newColumnName, setNewColumnName] = useState('');
    const [creatingColumn, setCreatingColumn] = useState(false);
    const [editingProject, setEditingProject] = useState(false);
    const [activityOpen, setActivityOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [boardHydrated, setBoardHydrated] = useState(false);
    const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
    const [draggedColumnId, setDraggedColumnId] = useState<number | null>(null);
    const [activeViewers, setActiveViewers] = useState<
        Array<{ id: number; name: string }>
    >([]);
    const [remoteHighlightedTaskIds, setRemoteHighlightedTaskIds] = useState<
        Set<number>
    >(new Set());
    const chatOpen = useChatStore((state) => state.projectId === project.id);
    const chatTaskId = useChatStore((state) => state.taskId);
    const openChat = useChatStore((state) => state.openChat);
    const closeChat = useChatStore((state) => state.closeChat);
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

    useEffect(
        () => () => {
            if (useChatStore.getState().projectId === project.id) {
                closeChat();
            }
        },
        [closeChat, project.id],
    );

    useRealtimeReconnect(() =>
        router.reload({ only: ['columns', 'labels', 'activities'] }),
    );

    useEffect(() => {
        setColumns(columns);
        setLabels(labels);
        setBoardHydrated(true);
    }, [columns, labels, setColumns, setLabels]);

    useEffect(() => {
        const focusCreateTask = () => {
            setView('board');
            window.setTimeout(() => {
                document
                    .querySelector<HTMLInputElement>('[data-create-task]')
                    ?.focus();
            }, 50);
        };

        const handleShortcut = (event: KeyboardEvent) => {
            if (isTyping(event) || isDialogOpen()) {
                return;
            }

            if (isPlainKey(event, 'KeyC')) {
                event.preventDefault();
                focusCreateTask();
            } else if (isPlainKey(event, 'Slash')) {
                event.preventDefault();
                setFiltersOpen(true);
                window.setTimeout(() => {
                    document
                        .querySelector<HTMLInputElement>('#task-search')
                        ?.focus();
                }, 0);
            }
        };

        window.addEventListener('delox:create-task', focusCreateTask);
        window.addEventListener('keydown', handleShortcut);
        return () => {
            window.removeEventListener('delox:create-task', focusCreateTask);
            window.removeEventListener('keydown', handleShortcut);
        };
    }, []);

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
            removeQueryParameter('task_id');
        }
    }, [columns, requestedTaskId, setActiveTaskId]);

    useEffect(() => {
        const requestedChat = new URLSearchParams(window.location.search).get(
            'chat',
        );

        if (requestedChat === null) {
            return;
        }

        const taskId =
            requestedChat === 'project' ? null : Number(requestedChat);

        if (
            taskId === null ||
            columns.some((column) =>
                column.tasks.some((task) => task.id === taskId),
            )
        ) {
            openChat(project.id, taskId);
        }

        removeQueryParameter('chat');
    }, [columns, openChat, project.id]);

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
            .listen('.LabelsChanged', (event: LabelsEvent) =>
                setLabels(event.labels),
            )
            .listen('.TaskCommentCreated', (event: CommentEvent) =>
                addComment(event.comment),
            );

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
        setLabels,
        updateColumn,
        updateTask,
    ]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
            keyboardCodes: {
                start: [KeyboardCode.Space],
                cancel: [KeyboardCode.Esc],
                end: [KeyboardCode.Space, KeyboardCode.Enter],
            },
        }),
    );

    const allTasks = useMemo(
        () => boardColumns.flatMap((column) => column.tasks),
        [boardColumns],
    );
    const selectedTask =
        allTasks.find((task) => task.id === activeTaskId) ?? null;
    const draggedTask =
        allTasks.find((task) => task.id === draggedTaskId) ?? null;
    const draggedColumn =
        boardColumns.find((column) => column.id === draggedColumnId) ?? null;
    // A deleted label must not keep hiding every task.
    const activeLabelFilter = boardLabels.some(
        (label) => label.id.toString() === labelFilter,
    )
        ? labelFilter
        : 'all';
    const activeFilterCount =
        (search.trim() ? 1 : 0) +
        (priorityFilter !== 'all' ? 1 : 0) +
        (assigneeFilter !== 'all' ? 1 : 0) +
        (activeLabelFilter !== 'all' ? 1 : 0);

    const unreadInChat = (taskId: number | null) =>
        notifications
            .filter(
                ({ data, read_at }) =>
                    read_at === null &&
                    data.event === 'chat_message' &&
                    data.project_id === project.id &&
                    data.task_id === taskId,
            )
            .reduce((total, { data }) => total + (data.unread_count ?? 1), 0);
    const unreadProjectMessages = unreadInChat(null);

    const clearFilters = () => {
        setSearch('');
        setPriorityFilter('all');
        setAssigneeFilter('all');
        setLabelFilter('all');
    };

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

                const matchesLabel =
                    activeLabelFilter === 'all' ||
                    task.labels.some(
                        (label) => label.id.toString() === activeLabelFilter,
                    );

                return (
                    matchesSearch &&
                    matchesPriority &&
                    matchesAssignee &&
                    matchesLabel
                );
            }),
        }));
    }, [activeLabelFilter, assigneeFilter, boardColumns, priorityFilter, project.key, search]);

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

    const isDragging = draggedTaskId !== null || draggedColumnId !== null;

    useEffect(() => {
        document.documentElement.classList.toggle('is-dragging', isDragging);

        return () => document.documentElement.classList.remove('is-dragging');
    }, [isDragging]);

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
            onSuccess: () => {
                projectForm.setDefaults();
                setEditingProject(false);
            },
        });
    };

    const deleteProject = async () => {
        const confirmed = await confirmAction({
            title: t('board.delete_project'),
            message: t('board.delete_project_confirm', { name: project.name }),
            confirmLabel: t('common.delete'),
        });

        if (confirmed) {
            router.delete(route('projects.destroy', { project: project.id }));
        }
    };

    const closeProjectForm = () => {
        if (projectForm.processing) {
            return;
        }

        projectForm.reset();
        projectForm.clearErrors();
        setEditingProject(false);
    };

    const openActivityFeed = () => {
        setActivityOpen(true);
        router.reload({ only: ['activities'] });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${project.key} · ${project.name}`} />

            <main className="flex h-[calc(100dvh-4rem-1px)] min-h-0 flex-col overflow-hidden bg-canvas pb-[env(safe-area-inset-bottom)]">
                <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-3 border-b border-border bg-surface px-4 py-3 md:px-6">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="hidden rounded-lg bg-surface-subtle px-2 py-1 font-mono text-xs font-semibold tabular-nums text-ink-body sm:inline">
                            {project.key}
                        </span>
                        <h1
                            className="truncate text-lg font-bold normal-case text-ink"
                            title={project.name}
                        >
                            {project.name}
                        </h1>
                        {activeViewers.length > 1 && (
                            <div className="hidden shrink-0 items-center -space-x-1.5 sm:flex">
                                {activeViewers.slice(0, 4).map((viewer) => (
                                    <span
                                        key={viewer.id}
                                        title={viewer.name}
                                        className="flex size-7 items-center justify-center rounded-full border border-border bg-surface-subtle text-[11px] font-bold text-ink-body"
                                    >
                                        {viewer.name.slice(0, 1).toUpperCase()}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div
                        className={`${filtersOpen ? 'grid' : 'hidden'} order-last w-full grid-cols-2 gap-2 xl:order-none xl:flex xl:w-auto`}
                    >
                        <div className="relative col-span-2 xl:w-44">
                            <input
                                id="task-search"
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                aria-label={t('common.search_tasks')}
                                placeholder={t(
                                    'common.search_tasks_placeholder',
                                )}
                                className={`peer ${fieldClasses}`}
                            />
                            {search === '' && (
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 right-2 hidden items-center peer-focus:hidden xl:flex"
                                >
                                    <Kbd>/</Kbd>
                                </span>
                            )}
                        </div>
                        <select
                            value={priorityFilter}
                            onChange={(event) =>
                                setPriorityFilter(
                                    event.target.value as TaskPriority | 'all',
                                )
                            }
                            aria-label={t('common.filter_priority')}
                            className={`${fieldClasses} xl:w-40`}
                        >
                            <option value="all">
                                {t('board.priority_filter', {
                                    value: t('common.all').toLowerCase(),
                                })}
                            </option>
                            {(['urgent', 'high', 'medium', 'low'] as const).map(
                                (priority) => (
                                    <option key={priority} value={priority}>
                                        {t('board.priority_filter', {
                                            value: t(
                                                `board.priority_${priority}`,
                                            ),
                                        })}
                                    </option>
                                ),
                            )}
                        </select>
                        <select
                            value={assigneeFilter}
                            onChange={(event) =>
                                setAssigneeFilter(event.target.value)
                            }
                            aria-label={t('common.filter_assignee')}
                            className={`${fieldClasses} xl:w-40`}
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
                        {boardLabels.length > 0 && (
                            <select
                                value={activeLabelFilter}
                                onChange={(event) =>
                                    setLabelFilter(event.target.value)
                                }
                                aria-label={t('common.filter_label')}
                                className={`${fieldClasses} col-span-2 xl:w-40`}
                            >
                                <option value="all">
                                    {t('common.all_labels')}
                                </option>
                                {boardLabels.map((label) => (
                                    <option key={label.id} value={label.id}>
                                        {label.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                title={t('common.clear_filters')}
                                className={`${toolbarButtonClasses} col-span-2`}
                            >
                                <X size={16} aria-hidden="true" />
                                <span className="xl:sr-only">
                                    {t('common.clear_filters')}
                                </span>
                            </button>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <div
                            role="group"
                            aria-label={t('board.view')}
                            className="flex h-10 overflow-hidden rounded-xl border border-border bg-surface"
                        >
                            {(
                                [
                                    ['board', Columns3],
                                    ['calendar', CalendarDays],
                                ] as const
                            ).map(([option, Icon]) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => setView(option)}
                                    aria-pressed={view === option}
                                    aria-label={t(`board.view_${option}`)}
                                    title={t(`board.view_${option}`)}
                                    className={`flex w-10 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary ${
                                        view === option
                                            ? 'bg-highlight text-highlight-text'
                                            : 'text-ink-body hover:bg-surface-subtle'
                                    }`}
                                >
                                    <Icon size={16} aria-hidden="true" />
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => setFiltersOpen((open) => !open)}
                            aria-label={t('common.filters')}
                            aria-expanded={filtersOpen}
                            className={`${toolbarButtonClasses} xl:hidden`}
                        >
                            <SlidersHorizontal size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">
                                {t('common.filters')}
                            </span>
                            {activeFilterCount > 0 && (
                                <span className={badgeClasses}>
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={openActivityFeed}
                            aria-label={t('common.activity')}
                            title={t('common.activity')}
                            className={toolbarButtonClasses}
                        >
                            <History size={16} aria-hidden="true" />
                            <span className="hidden 2xl:inline">
                                {t('common.activity')}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => openChat(project.id, null)}
                            aria-label={t('chat.button')}
                            title={t('chat.button')}
                            className={toolbarButtonClasses}
                        >
                            <MessageSquare size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">
                                {t('chat.button')}
                            </span>
                            {unreadProjectMessages > 0 && (
                                <span className={badgeClasses}>
                                    {unreadProjectMessages > 99
                                        ? '99+'
                                        : unreadProjectMessages}
                                </span>
                            )}
                        </button>
                        {canManageProjects && (
                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className={toolbarButtonClasses}
                                        aria-label={t('board.project_actions')}
                                        title={t('board.project_actions')}
                                    >
                                        <MoreHorizontal
                                            size={18}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </Dropdown.Trigger>
                                <Dropdown.Content
                                    width="48"
                                    contentClasses="bg-surface py-1"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setEditingProject(true)}
                                        className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm font-medium text-ink-body hover:bg-surface-subtle"
                                    >
                                        <Pencil size={15} aria-hidden="true" />
                                        {t('board.edit_project')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setManagingLabels(true)}
                                        className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm font-medium text-ink-body hover:bg-surface-subtle"
                                    >
                                        <Tag size={15} aria-hidden="true" />
                                        {t('board.manage_labels')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void deleteProject()}
                                        className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm font-medium text-danger hover:bg-danger hover:text-danger-text"
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                        {t('board.delete_project')}
                                    </button>
                                </Dropdown.Content>
                            </Dropdown>
                        )}
                    </div>
                </header>

                {error && (
                    <div
                        role="alert"
                        className="flex shrink-0 items-center justify-between gap-3 border-b border-danger bg-danger/10 px-4 py-2 text-sm text-ink md:px-6"
                    >
                        {t(error)}
                        <button
                            type="button"
                            onClick={clearError}
                            className="shrink-0 py-1 font-semibold underline underline-offset-4"
                        >
                            {t('common.dismiss')}
                        </button>
                    </div>
                )}

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden py-4 md:pb-2">
                    {view === 'calendar' ? (
                        <BoardCalendar
                            columns={filteredColumns}
                            projectKey={project.key}
                            onOpenTask={(task) => setActiveTaskId(task.id)}
                        />
                    ) : (
                    <DndContext
                        sensors={canManageProjects ? sensors : []}
                        collisionDetection={detectBoardCollisions}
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
                            <div className="flex min-h-0 flex-1 snap-x snap-mandatory items-start gap-3 overflow-x-auto scroll-px-4 px-4 pb-3 md:snap-none md:gap-4 md:px-6">
                                {filteredColumns.map((column, index) => (
                                    <BoardColumn
                                        key={column.id}
                                        column={column}
                                        projectId={project.id}
                                        projectKey={project.key}
                                        canManage={canManageProjects}
                                        isFirst={index === 0}
                                        isFiltered={activeFilterCount > 0}
                                        onOpenTask={(task) =>
                                            setActiveTaskId(task.id)
                                        }
                                        highlightedTaskIds={
                                            remoteHighlightedTaskIds
                                        }
                                    />
                                ))}
                                {boardColumns.length === 0 && (
                                    <p className="shrink-0 rounded-2xl border border-dashed border-border p-5 text-sm text-ink-muted">
                                        {t('board.no_columns')}
                                    </p>
                                )}
                                {canManageProjects && (
                                    <form
                                        onSubmit={createColumn}
                                        className="flex w-[82vw] shrink-0 snap-start items-center gap-2 rounded-2xl border border-dashed border-border p-2 md:w-72"
                                    >
                                        <input
                                            value={newColumnName}
                                            onChange={(event) =>
                                                setNewColumnName(
                                                    event.target.value,
                                                )
                                            }
                                            aria-label={t('board.new_column')}
                                            placeholder={t('board.new_column')}
                                            maxLength={100}
                                            className={`${fieldClasses} flex-1`}
                                        />
                                        <button
                                            type="submit"
                                            disabled={
                                                creatingColumn ||
                                                !newColumnName.trim()
                                            }
                                            aria-label={t('board.add_column')}
                                            title={t('board.add_column')}
                                            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent-text hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-transparent disabled:text-ink-muted"
                                        >
                                            <Plus size={16} aria-hidden="true" />
                                        </button>
                                    </form>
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
                            {draggedTask && (
                                <div className="w-full rotate-2 rounded-xl border border-ink bg-surface p-3.5 shadow-2xl">
                                    <p className="font-mono text-xs text-ink-muted">
                                        {project.key}-{draggedTask.number}
                                    </p>
                                    <p className="mt-2 text-sm font-medium leading-5 text-ink">
                                        {draggedTask.title}
                                    </p>
                                </div>
                            )}
                            {draggedColumn && (
                                <div className="w-72 rotate-1 rounded-2xl border border-ink bg-surface-subtle p-4 shadow-2xl">
                                    <p className="text-sm font-bold text-ink">
                                        {draggedColumn.name}
                                    </p>
                                </div>
                            )}
                        </DragOverlay>,
                        document.body,
                    )}
                    </DndContext>
                    )}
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
                columns={boardColumns}
                members={members}
                labels={boardLabels}
                currentUserId={auth.user.id}
                projectKey={project.key}
                canManage={canManageProjects}
                unreadChatMessages={
                    selectedTask ? unreadInChat(selectedTask.id) : 0
                }
                onClose={() => setActiveTaskId(null)}
                onTaskUpdated={updateTask}
                onTaskMoved={(taskId, columnId) =>
                    void moveTask(taskId, columnId, Number.MAX_SAFE_INTEGER)
                }
                onTaskDeleted={removeTask}
                onCommentAdded={addComment}
                onOpenChat={(task) => {
                    openChat(project.id, task.id);
                    setActiveTaskId(null);
                }}
            />

            {chatOpen && (
                <ProjectChatDrawer
                    projectId={project.id}
                    projectName={project.name}
                    projectKey={project.key}
                    members={members}
                    taskId={chatTaskId}
                    taskNumber={
                        allTasks.find((task) => task.id === chatTaskId)
                            ?.number ?? null
                    }
                    onSelectChat={(taskId) => openChat(project.id, taskId)}
                    onClose={closeChat}
                />
            )}

            <ManageLabelsModal
                show={managingLabels}
                projectId={project.id}
                labels={boardLabels}
                onLabelsChanged={setLabels}
                onClose={() => setManagingLabels(false)}
            />

            <Modal show={editingProject} onClose={closeProjectForm} maxWidth="lg">
                <form onSubmit={saveProject} className="p-6 sm:p-7">
                    <h2 className="text-lg font-bold text-ink">
                        {t('board.project_edit_title')}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('board.project_edit_description')}
                    </p>
                    <div className="mt-6 grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                        <label className="block text-sm font-semibold text-ink-body">
                            {t('common.name')}
                            <input
                                value={projectForm.data.name}
                                placeholder={t(
                                    'common.project_name_placeholder',
                                )}
                                onChange={(event) =>
                                    projectForm.setData(
                                        'name',
                                        event.target.value,
                                    )
                                }
                                maxLength={255}
                                required
                                className={`mt-1.5 ${fieldClasses}`}
                            />
                            <InputError
                                message={projectForm.errors.name}
                                className="mt-1 font-normal"
                            />
                        </label>
                        <label className="block text-sm font-semibold text-ink-body">
                            {t('common.key')}
                            <input
                                value={projectForm.data.key}
                                placeholder={t('common.key_placeholder')}
                                onChange={(event) =>
                                    projectForm.setData(
                                        'key',
                                        event.target.value
                                            .toUpperCase()
                                            .slice(0, 6),
                                    )
                                }
                                maxLength={6}
                                required
                                className={`mt-1.5 font-mono uppercase tabular-nums placeholder:normal-case ${fieldClasses}`}
                            />
                            <InputError
                                message={projectForm.errors.key}
                                className="mt-1 font-normal"
                            />
                        </label>
                    </div>
                    <label className="mt-4 block text-sm font-semibold text-ink-body">
                        {t('common.description')}
                        <textarea
                            value={projectForm.data.description}
                            placeholder={t('common.description_placeholder')}
                            onChange={(event) =>
                                projectForm.setData(
                                    'description',
                                    event.target.value,
                                )
                            }
                            rows={3}
                            maxLength={10000}
                            className="mt-1.5 w-full rounded-xl border border-border bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                        />
                        <InputError
                            message={projectForm.errors.description}
                            className="mt-1 font-normal"
                        />
                    </label>
                    <footer className="mt-6 flex justify-end gap-2">
                        <SecondaryButton
                            onClick={closeProjectForm}
                            disabled={projectForm.processing}
                        >
                            {t('common.cancel')}
                        </SecondaryButton>
                        <PrimaryButton disabled={projectForm.processing}>
                            {projectForm.processing
                                ? t('common.saving')
                                : t('board.save_changes')}
                        </PrimaryButton>
                    </footer>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
