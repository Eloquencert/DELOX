import { ProjectActivity } from '@/types/delox';
import { useTranslation } from '@/lib/i18n';
import { isModalOpen } from '@/lib/shortcuts';
import { X } from 'lucide-react';
import { useEffect } from 'react';

interface ActivityFeedProps {
    activities: ProjectActivity[];
    onClose: () => void;
    onSelectTask: (taskId: number) => void;
}

export default function ActivityFeed({
    activities,
    onClose,
    onSelectTask,
}: ActivityFeedProps) {
    const { t, formatDateTime } = useTranslation();

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isModalOpen()) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[70] flex justify-end">
            <button
                type="button"
                tabIndex={-1}
                aria-label={t('common.close')}
                className="absolute inset-0 cursor-default bg-black/50"
                onClick={onClose}
            />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="activity-feed-title"
                className="relative flex h-full w-full max-w-md animate-[drawer-in_180ms_ease-out] flex-col border-l border-border bg-surface shadow-2xl"
            >
                <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
                    <div>
                        <h2
                            id="activity-feed-title"
                            className="text-base font-bold text-ink"
                        >
                            {t('board.activity_history')}
                        </h2>
                        <p className="mt-1 text-sm text-ink-muted">
                            {t('board.activity_description')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="flex size-10 shrink-0 items-center justify-center text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>
                <div className="flex-1 overflow-y-auto px-5 py-2">
                    {activities.length === 0 ? (
                        <p className="py-8 text-center text-sm text-ink-muted">
                            {t('board.activity_empty')}
                        </p>
                    ) : (
                        <ol className="divide-y divide-border/30">
                            {activities.map((activity) => {
                                const taskId = activity.task_id;
                                const translationKey =
                                    activity.properties?.translation_key;
                                const translationReplacements =
                                    activity.properties
                                        ?.translation_replacements;
                                const description =
                                    typeof translationKey === 'string'
                                        ? t(
                                              translationKey,
                                              (translationReplacements ??
                                                  {}) as Record<
                                                  string,
                                                  string | number
                                              >,
                                          )
                                        : activity.description;

                                return (
                                    <li key={activity.id} className="py-4">
                                        <p className="break-words text-sm leading-5 text-ink-body">
                                            <span className="block font-semibold text-ink">
                                                {activity.user?.name ??
                                                    t('common.former_member')}
                                            </span>
                                            {description}
                                        </p>
                                        <div className="mt-1.5 flex items-center justify-between gap-3 text-xs">
                                            <time
                                                dateTime={activity.created_at}
                                                className="tabular-nums text-ink-muted"
                                            >
                                                {formatDateTime(
                                                    activity.created_at,
                                                )}
                                            </time>
                                            {taskId !== null && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onSelectTask(taskId)
                                                    }
                                                    className="font-semibold text-ink underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                                >
                                                    {t('common.open_task')}
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </div>
            </aside>
        </div>
    );
}
