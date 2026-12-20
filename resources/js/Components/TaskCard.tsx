import { BoardTask } from '@/types/delox';
import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    AlertTriangle,
    BarChart2,
    CalendarDays,
    MessageSquare,
} from 'lucide-react';
import { memo } from 'react';

const priorityStyles: Record<BoardTask['priority'], string> = {
    low: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700/60 dark:text-zinc-200',
    medium: 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300',
    high: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
    urgent: 'bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300',
};

const priorityIcons = {
    low: BarChart2,
    medium: BarChart2,
    high: AlertTriangle,
    urgent: AlertTriangle,
} as const;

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
    const PriorityIcon = priorityIcons[task.priority];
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
                <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${priorityStyles[task.priority]}`}
                >
                    <PriorityIcon
                        size={12}
                        strokeWidth={2.25}
                        aria-hidden="true"
                    />
                    <span className="inline-block first-letter:uppercase">
                        {t(`board.priority_${task.priority}`)}
                    </span>
                </span>
            </div>
            <p className="text-sm font-medium leading-5 text-ink">
                {task.title}
            </p>
            {(task.due_date || task.comments.length > 0 || task.assignee) && (
                <div className="mt-3 flex min-h-7 items-center justify-between gap-2 text-xs text-ink-muted">
                    <div className="flex items-center gap-3">
                        {task.due_date && (
                            <span
                                className={`inline-flex items-center gap-1 tabular-nums ${isOverdue ? 'font-semibold text-danger' : ''}`}
                            >
                                <CalendarDays size={14} aria-hidden="true" />
                                {formatDate(task.due_date)}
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
