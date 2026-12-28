import LabelBadge from '@/Components/ui/LabelBadge';
import PriorityBadge from '@/Components/ui/PriorityBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { addDays, toDateKey } from '@/lib/dates';
import { useTranslation } from '@/lib/i18n';
import { AssignedTask } from '@/types/delox';
import { Head, Link } from '@inertiajs/react';
import { CalendarDays, ListChecks } from 'lucide-react';

type TaskGroup = 'overdue' | 'today' | 'week' | 'later' | 'undated';

const groupOrder: TaskGroup[] = [
    'overdue',
    'today',
    'week',
    'later',
    'undated',
];

const groupLabels: Record<TaskGroup, string> = {
    overdue: 'my_tasks.overdue',
    today: 'my_tasks.today',
    week: 'my_tasks.week',
    later: 'my_tasks.later',
    undated: 'common.no_due_date',
};

/** Dates are grouped in the browser, because only it knows the user's time zone. */
function groupTasks(tasks: AssignedTask[]): Record<TaskGroup, AssignedTask[]> {
    const now = new Date();
    const today = toDateKey(now);
    const weekEnd = toDateKey(addDays(now, 7));
    const groups: Record<TaskGroup, AssignedTask[]> = {
        overdue: [],
        today: [],
        week: [],
        later: [],
        undated: [],
    };

    tasks.forEach((task) => {
        if (!task.due_date) {
            groups.undated.push(task);
        } else if (task.due_date < today) {
            groups.overdue.push(task);
        } else if (task.due_date === today) {
            groups.today.push(task);
        } else if (task.due_date <= weekEnd) {
            groups.week.push(task);
        } else {
            groups.later.push(task);
        }
    });

    return groups;
}

export default function MyTasks({ tasks }: { tasks: AssignedTask[] }) {
    const { t, formatDate } = useTranslation();
    const groups = groupTasks(tasks);

    return (
        <AuthenticatedLayout>
            <Head title={t('common.my_tasks')} />

            <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                <div>
                    <h1 className="text-2xl font-bold text-ink">
                        {t('common.my_tasks')}
                    </h1>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('my_tasks.description')}
                    </p>
                </div>

                {tasks.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-12 text-center">
                        <p className="font-semibold text-ink">
                            {t('my_tasks.empty')}
                        </p>
                        <p className="mt-1 text-sm text-ink-muted">
                            {t('my_tasks.empty_hint')}
                        </p>
                    </div>
                )}

                {groupOrder
                    .filter((group) => groups[group].length > 0)
                    .map((group) => (
                        <section
                            key={group}
                            aria-labelledby={`my-tasks-${group}`}
                        >
                            <h2
                                id={`my-tasks-${group}`}
                                className={`mb-2 flex items-center gap-2 text-sm font-bold ${group === 'overdue' ? 'text-danger' : 'text-ink'}`}
                            >
                                {t(groupLabels[group])}
                                <span className="font-medium tabular-nums text-ink-muted">
                                    {groups[group].length}
                                </span>
                            </h2>
                            <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
                                {groups[group].map((task) => (
                                    <li
                                        key={task.id}
                                        className="border-b border-border/30 last:border-b-0"
                                    >
                                        <Link
                                            href={route('projects.board', {
                                                project: task.project.id,
                                                _query: { task_id: task.id },
                                            })}
                                            className="block px-4 py-3 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary sm:px-5"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="min-w-0 break-words text-sm font-medium leading-5 text-ink">
                                                    {task.title}
                                                </p>
                                                <PriorityBadge
                                                    priority={task.priority}
                                                />
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-muted">
                                                <span className="font-mono tabular-nums">
                                                    {task.project.key}-
                                                    {task.number}
                                                </span>
                                                <span>
                                                    {task.workspace} /{' '}
                                                    {task.project.name}
                                                </span>
                                                <span className="font-semibold text-ink-body">
                                                    {task.column}
                                                </span>
                                                {task.due_date && (
                                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                                        <CalendarDays
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                        {formatDate(
                                                            task.due_date,
                                                        )}
                                                    </span>
                                                )}
                                                {task.checklist_items_count >
                                                    0 && (
                                                    <span className="inline-flex items-center gap-1 tabular-nums">
                                                        <ListChecks
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                        {
                                                            task.completed_checklist_items_count
                                                        }
                                                        /
                                                        {
                                                            task.checklist_items_count
                                                        }
                                                    </span>
                                                )}
                                                {task.labels.map((label) => (
                                                    <LabelBadge
                                                        key={label.id}
                                                        label={label}
                                                    />
                                                ))}
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
            </main>
        </AuthenticatedLayout>
    );
}
