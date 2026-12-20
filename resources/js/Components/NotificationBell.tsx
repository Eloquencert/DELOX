import Dropdown from '@/Components/Dropdown';
import { AppNotification } from '@/types/delox';
import { PageProps } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { router, usePage } from '@inertiajs/react';
import { MorphIcon } from 'morphicons/react';
import { Bell, BellRing, X } from 'lucide';
import { CheckCheck as CheckCheckIcon } from 'lucide-react';
import { useState } from 'react';

type NotificationPageProps = PageProps<{
    notifications: AppNotification[];
    unreadNotificationsCount: number;
}>;

const legacyTranslationKeys: Record<string, string> = {
    assignment: 'notifications.assigned',
    comment: 'notifications.commented_unknown',
    due_soon: 'notifications.due_tomorrow',
};

export default function NotificationBell() {
    const { t, formatDateTime } = useTranslation();
    const [open, setOpen] = useState(false);
    const { notifications, unreadNotificationsCount } =
        usePage<NotificationPageProps>().props;

    const notificationMessage = ({ data }: AppNotification) => {
        if (data.translation_key) {
            return t(data.translation_key, data.translation_replacements);
        }

        const legacyKey = legacyTranslationKeys[data.event];

        return legacyKey
            ? t(legacyKey, {
                  task: `${data.project_key}-${data.task_number}`,
                  title: data.task_title,
              })
            : data.message;
    };

    const openNotification = (notification: AppNotification) => {
        const boardUrl = `${route('projects.board', {
            project: notification.data.project_id,
        })}?task_id=${encodeURIComponent(String(notification.data.task_id))}`;
        const visitBoard = () => router.visit(boardUrl);

        if (notification.read_at) {
            visitBoard();

            return;
        }

        router.patch(
            route('notifications.read', { notification: notification.id }),
            {},
            { onSuccess: visitBoard },
        );
    };

    return (
        <Dropdown>
            <Dropdown.Trigger>
                <button
                    type="button"
                    onClick={() => setOpen((current) => !current)}
                    aria-label={`${t('common.notifications')}, ${t('common.unread', { count: unreadNotificationsCount })}`}
                    aria-haspopup="true"
                    className="relative inline-flex size-10 items-center justify-center rounded-xl text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                    <MorphIcon
                        icon={
                            open
                                ? X
                                : unreadNotificationsCount > 0
                                  ? BellRing
                                  : Bell
                        }
                        size={19}
                        color="currentColor"
                        strokeWidth={2}
                        absoluteStrokeWidth
                        reducedMotion="user"
                    />
                    {unreadNotificationsCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-[#c96a50] px-1 text-[10px] font-bold leading-5 text-white">
                            {unreadNotificationsCount > 9
                                ? '9+'
                                : unreadNotificationsCount}
                        </span>
                    )}
                </button>
            </Dropdown.Trigger>
            <Dropdown.Content
                width="notification"
                contentClasses="overflow-hidden bg-surface"
            >
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                    <div>
                        <h2 className="text-sm font-semibold text-ink">
                            {t('common.notifications')}
                        </h2>
                        <p className="text-xs text-ink-muted">
                            {t('common.unread', {
                                count: unreadNotificationsCount,
                            })}
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={unreadNotificationsCount === 0}
                        onClick={() =>
                            router.patch(route('notifications.read-all'), {})
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-ink-muted transition hover:bg-sage/15 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <CheckCheckIcon size={14} aria-hidden="true" />
                        {t('common.mark_all_read')}
                    </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-ink-muted">
                            {t('common.caught_up')}
                        </p>
                    ) : (
                        notifications.map((notification) => (
                            <button
                                key={notification.id}
                                type="button"
                                onClick={() => openNotification(notification)}
                                className={`flex w-full items-start gap-3 border-b border-border/70 px-4 py-3 text-left transition last:border-b-0 hover:bg-sand/15 focus-visible:bg-sage/10 focus-visible:outline-none ${
                                    notification.read_at
                                        ? 'bg-surface'
                                        : 'bg-sage/5'
                                }`}
                            >
                                <span
                                    className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                        notification.read_at
                                            ? 'bg-border'
                                            : 'bg-sage'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm leading-5 text-ink-body">
                                        {notificationMessage(notification)}
                                    </span>
                                    <time
                                        dateTime={notification.created_at}
                                        className="mt-1 block text-xs text-ink-muted"
                                    >
                                        {formatDateTime(
                                            notification.created_at,
                                        )}
                                    </time>
                                </span>
                            </button>
                        ))
                    )}
                </div>
            </Dropdown.Content>
        </Dropdown>
    );
}
