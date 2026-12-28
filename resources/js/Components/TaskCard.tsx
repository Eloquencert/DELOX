import { BoardTask } from '@/types/delox';
import LabelBadge from '@/Components/ui/LabelBadge';
import PriorityBadge from '@/Components/ui/PriorityBadge';
import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, ListChecks, MessageSquare } from 'lucide-react';
import { memo } from 'react';

interface TaskCardProps {
    task: BoardTask;
    projectKey: string;
    canDrag: boolean;
    onOpen: (task: BoardTask) => void;
    highlighted?: boolean;
}

function TaskCard({
    task,
    projectKey,
    canDrag,
    onOpen,
    highlighted = false,
}: TaskCardProps) {
    const { t, formatDate } = useTranslation();
    const completedItems = task.checklist_items.filter(
        (item) => item.is_completed,
    ).length;
    const today = new Intl.DateTimeFormat('en-CA').format(new Date());
    const isOverdue = task.due_date !== null && task.due_date < today;
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: `task-${task.id}`,
        data: { type: 'task', taskId: task.id, columnId: task.column_id },
        disabled: !canDrag,
    });

    return (
        <button
            ref={setNodeRef}
            type="button"
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            onClick={() => onOpen(task)}
            {...attributes}
            {...listeners}
            className={`w-full min-w-0 max-w-full shrink-0 break-words rounded-xl border border-border bg-surface p-3.5 text-left hover:border-ink hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                canDrag ? 'cursor-grab active:cursor-grabbing' : ''
            } ${
                isDragging
                    ? 'border-dashed opacity-30'
                    : highlighted
                      ? 'remote-update-pulse'
                      : ''
            }`}
            aria-label={t('board.open_task', {
                task: `${projectKey}-${task.number}`,
                title: task.title,
            })}
        >
            <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {projectKey}-{task.number}
                </span>
                <PriorityBadge priority={task.priority} />
            </div>
            <p className="text-sm font-medium leading-5 text-ink">
                {task.title}
            </p>
            {task.labels.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                    {task.labels.map((label) => (
                        <LabelBadge key={label.id} label={label} />
                    ))}
                </div>
            )}
            {(task.due_date ||
                task.comments.length > 0 ||
                task.checklist_items.length > 0 ||
                task.assignee) && (
                <div className="mt-3 flex min-h-7 items-center justify-between gap-2 text-xs text-ink-muted">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {task.due_date && (
                            <span
                                className={`inline-flex items-center gap-1 tabular-nums ${isOverdue ? 'font-semibold text-danger' : ''}`}
                            >
                                <CalendarDays size={14} aria-hidden="true" />
                                {formatDate(task.due_date)}
                            </span>
                        )}
                        {task.checklist_items.length > 0 && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <ListChecks size={14} aria-hidden="true" />
                                {completedItems}/{task.checklist_items.length}
                            </span>
                        )}
                        {task.comments.length > 0 && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <MessageSquare size={14} aria-hidden="true" />
                                {task.comments.length}
                            </span>
                        )}
                    </div>
                    {task.assignee && (
                        <span title={task.assignee.name}>
                            <UserAvatar user={task.assignee} size="sm" />
                        </span>
                    )}
                </div>
            )}
        </button>
    );
}

export default memo(TaskCard);
