import { priorityStyles } from '@/Components/ui/PriorityBadge';
import { addDays, toDateKey } from '@/lib/dates';
import { useTranslation } from '@/lib/i18n';
import { BoardColumn, BoardTask } from '@/types/delox';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

interface BoardCalendarProps {
    columns: BoardColumn[];
    projectKey: string;
    onOpenTask: (task: BoardTask) => void;
}

const MAX_TASKS_PER_DAY = 3;

const navigationButtonClasses =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-xl border border-border bg-surface px-2.5 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary';

export default function BoardCalendar({
    columns,
    projectKey,
    onOpenTask,
}: BoardCalendarProps) {
    const { t, locale } = useTranslation();
    const [month, setMonth] = useState(() => {
        const now = new Date();

        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const [expandedDay, setExpandedDay] = useState<string | null>(null);
    const dateLocale = locale === 'uk' ? 'uk-UA' : 'en-US';
    const today = toDateKey(new Date());

    const { tasksByDay, doneTaskIds, undatedCount } = useMemo(() => {
        const byDay = new Map<string, BoardTask[]>();
        const doneIds = new Set<number>();
        let undated = 0;

        columns.forEach((column) =>
            column.tasks.forEach((task) => {
                if (column.name === 'Done') {
                    doneIds.add(task.id);
                }

                if (task.due_date) {
                    byDay.set(task.due_date, [
                        ...(byDay.get(task.due_date) ?? []),
                        task,
                    ]);
                } else {
                    undated += 1;
                }
            }),
        );

        return {
            tasksByDay: byDay,
            doneTaskIds: doneIds,
            undatedCount: undated,
        };
    }, [columns]);

    const days = useMemo(() => {
        const mondayOffset = (month.getDay() + 6) % 7;
        const daysInMonth = new Date(
            month.getFullYear(),
            month.getMonth() + 1,
            0,
        ).getDate();
        const cellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

        return Array.from({ length: cellCount }, (_, index) =>
            addDays(month, index - mondayOffset),
        );
    }, [month]);
    const daysWithTasks = days.filter(
        (day) =>
            day.getMonth() === month.getMonth() &&
            tasksByDay.has(toDateKey(day)),
    );

    const changeMonth = (offset: number) => {
        setExpandedDay(null);
        setMonth(new Date(month.getFullYear(), month.getMonth() + offset, 1));
    };

    const showCurrentMonth = () => {
        const now = new Date();
        setExpandedDay(null);
        setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    };

    const formatDay = (day: Date) =>
        new Intl.DateTimeFormat(dateLocale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
        }).format(day);

    const renderTask = (task: BoardTask) => (
        <li key={task.id}>
            <button
                type="button"
                onClick={() => onOpenTask(task)}
                title={task.title}
                aria-label={t('board.open_task', {
                    task: `${projectKey}-${task.number}`,
                    title: task.title,
                })}
                className={`block w-full truncate rounded px-1.5 py-1 text-left text-xs font-medium leading-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${priorityStyles[task.priority]} ${
                    doneTaskIds.has(task.id) ? 'line-through opacity-60' : ''
                }`}
            >
                {task.title}
            </button>
        </li>
    );

    return (
        <section
            aria-labelledby="calendar-month"
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-3 md:px-6"
        >
            <div className="flex flex-wrap items-center gap-2">
                <h2
                    id="calendar-month"
                    aria-live="polite"
                    className="mr-auto text-lg font-bold text-ink first-letter:uppercase"
                >
                    {new Intl.DateTimeFormat(dateLocale, {
                        month: 'long',
                        year: 'numeric',
                    }).format(month)}
                </h2>
                {undatedCount > 0 && (
                    <span className="text-sm text-ink-muted">
                        {t('calendar.undated', { count: undatedCount })}
                    </span>
                )}
                <button
                    type="button"
                    onClick={showCurrentMonth}
                    className={navigationButtonClasses}
                >
                    {t('calendar.today')}
                </button>
                <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    aria-label={t('calendar.previous')}
                    title={t('calendar.previous')}
                    className={navigationButtonClasses}
                >
                    <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label={t('calendar.next')}
                    title={t('calendar.next')}
                    className={navigationButtonClasses}
                >
                    <ChevronRight size={16} aria-hidden="true" />
                </button>
            </div>

            <div className="hidden border-l border-t border-border md:block">
                <div className="grid grid-cols-7">
                    {days.slice(0, 7).map((day) => (
                        <div
                            key={day.getDay()}
                            className="border-b border-r border-border bg-surface-subtle px-2 py-1.5 text-xs font-semibold text-ink-muted first-letter:uppercase"
                        >
                            {new Intl.DateTimeFormat(dateLocale, {
                                weekday: 'short',
                            }).format(day)}
                        </div>
                    ))}
                    {days.map((day) => {
                        const key = toDateKey(day);
                        const tasks = tasksByDay.get(key) ?? [];
                        const expanded = expandedDay === key;
                        const visibleTasks = expanded
                            ? tasks
                            : tasks.slice(0, MAX_TASKS_PER_DAY);

                        return (
                            <div
                                key={key}
                                className={`min-h-24 min-w-0 border-b border-r border-border p-1.5 ${
                                    day.getMonth() === month.getMonth()
                                        ? 'bg-surface'
                                        : 'bg-surface-subtle opacity-60'
                                }`}
                            >
                                <time
                                    dateTime={key}
                                    aria-label={formatDay(day)}
                                    aria-current={
                                        key === today ? 'date' : undefined
                                    }
                                    className={`mb-1 inline-flex h-6 min-w-6 items-center justify-center px-1 text-xs font-semibold tabular-nums ${
                                        key === today
                                            ? 'bg-highlight text-highlight-text'
                                            : 'text-ink-muted'
                                    }`}
                                >
                                    {day.getDate()}
                                </time>
                                <ul className="grid gap-1">
                                    {visibleTasks.map(renderTask)}
                                </ul>
                                {tasks.length > MAX_TASKS_PER_DAY && (
                                    <button
                                        type="button"
                                        aria-expanded={expanded}
                                        onClick={() =>
                                            setExpandedDay(
                                                expanded ? null : key,
                                            )
                                        }
                                        className="mt-1 px-1.5 text-xs font-semibold text-ink-muted hover:text-ink hover:underline"
                                    >
                                        {expanded
                                            ? t('calendar.less')
                                            : t('calendar.more', {
                                                  count:
                                                      tasks.length -
                                                      MAX_TASKS_PER_DAY,
                                              })}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="grid gap-4 md:hidden">
                {daysWithTasks.map((day) => {
                    const key = toDateKey(day);

                    return (
                        <div key={key}>
                            <h3
                                className={`mb-1.5 w-fit text-sm font-semibold first-letter:uppercase ${key === today ? 'bg-highlight px-1.5 text-highlight-text' : 'text-ink'}`}
                            >
                                {formatDay(day)}
                            </h3>
                            <ul className="grid gap-1.5">
                                {tasksByDay.get(key)?.map(renderTask)}
                            </ul>
                        </div>
                    );
                })}
                {daysWithTasks.length === 0 && (
                    <p className="border border-dashed border-border px-4 py-8 text-center text-sm text-ink-muted">
                        {t('calendar.empty')}
                    </p>
                )}
            </div>
        </section>
    );
}
