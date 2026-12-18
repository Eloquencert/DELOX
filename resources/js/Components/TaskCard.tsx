import { BoardTask } from '@/types/delox';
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
    low: 'border-[#4f6d66] bg-[#dce8e3] text-[#203a34] dark:border-[#9fbab3] dark:bg-[#17332f] dark:text-[#dfeee9]',
    medium: 'border-[#776e61] bg-[#ece7df] text-[#463f36] dark:border-[#cdc3b5] dark:bg-[#39352f] dark:text-[#f1ece5]',
    high: 'border-[#8a5a27] bg-[#f2dfc6] text-[#603b16] dark:border-[#e1b678] dark:bg-[#4a3521] dark:text-[#f7ddb8]',
    urgent: 'border-[#9c2f24] bg-[#f5d9d5] text-[#74241b] dark:border-[#f08a7d] dark:bg-[#4c2522] dark:text-[#ffd7d2]',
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
    const today = new Date().toISOString().slice(0, 10);
    const isOverdue =
        task.due_date !== null &&
        task.due_date.slice(0, 10) < today;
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
            className={`w-full min-w-0 max-w-full touch-none break-words cursor-grab rounded-xl border border-border-subtle bg-surface p-3.5 text-left shadow-[0_1px_4px_rgba(31,36,33,0.03)] transition-all hover:border-sage hover:shadow-[0_4px_12px_rgba(31,36,33,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary active:cursor-grabbing ${
                isDragging
                    ? 'cursor-grabbing border-dashed opacity-30'
                    : highlighted
                      ? 'remote-update-pulse border-accent-primary'
                    : ''
            }`}
            aria-label={t('board.open_task', {
                task: `${projectKey}-${task.number}`,
                title: task.title,
            })}
        >
            <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-xs tracking-wide tabular-nums text-ink opacity-75">
                    {projectKey}-{task.number}
                </span>
                <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize tracking-wide ${priorityStyles[task.priority]}`}
                >
                    <PriorityIcon
                        size={11}
                        strokeWidth={2.25}
                        aria-hidden="true"
                    />
                    {t(`board.priority_${task.priority}`)}
                </span>
            </div>
            <p className="text-sm font-medium leading-5 text-ink">
                {task.title}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
                <div className="flex items-center gap-3">
                    {task.due_date && (
                        <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 tabular-nums ${
                                isOverdue
                                    ? 'border-[#9c2f24] bg-[#f5d9d5] text-[#74241b] dark:border-[#f08a7d] dark:bg-[#4c2522] dark:text-[#ffd7d2]'
                                    : 'border-[#776e61] bg-[#ece7df] text-[#463f36] dark:border-[#cdc3b5] dark:bg-[#39352f] dark:text-[#f1ece5]'
                            }`}
                        >
                            <CalendarDays size={13} aria-hidden="true" />
                            {formatDate(task.due_date)}
                        </span>
                    )}
                    {task.comments.length > 0 && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                            <MessageSquare size={13} aria-hidden="true" />
                            {task.comments.length}
                        </span>
                    )}
                </div>
                {task.assignee && (
                    <span
                        className="flex size-6 items-center justify-center rounded-full bg-sage/45 text-[10px] font-semibold text-ink"
                        title={task.assignee.name}
                    >
                        {task.assignee.name.slice(0, 1).toUpperCase()}
                    </span>
                )}
            </div>
        </button>
    );
}

export default memo(TaskCard);
