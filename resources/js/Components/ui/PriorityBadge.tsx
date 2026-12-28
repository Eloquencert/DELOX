import { useTranslation } from '@/lib/i18n';
import { TaskPriority } from '@/types/delox';
import { AlertTriangle, BarChart2 } from 'lucide-react';

export const priorityStyles: Record<TaskPriority, string> = {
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

export default function PriorityBadge({
    priority,
}: {
    priority: TaskPriority;
}) {
    const { t } = useTranslation();
    const PriorityIcon = priorityIcons[priority];

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${priorityStyles[priority]}`}
        >
            <PriorityIcon size={12} strokeWidth={2.25} aria-hidden="true" />
            <span className="inline-block first-letter:uppercase">
                {t(`board.priority_${priority}`)}
            </span>
        </span>
    );
}
