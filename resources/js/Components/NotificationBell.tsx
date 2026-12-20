import Dropdown from '@/Components/Dropdown';
import { useTranslation } from '@/lib/i18n';
import { useNotificationActions } from '@/lib/useNotificationActions';
import { PageProps } from '@/types';
import { AppNotification } from '@/types/delox';
import { router, usePage } from '@inertiajs/react';
import { Bell, BellRing, X } from 'lucide';
import { CheckCheck as CheckCheckIcon } from 'lucide-react';
import { MorphIcon } from 'morphicons/react';
import { useState } from 'react';

type NotificationPageProps = PageProps<{
    notifications: AppNotification[];
    unreadNotificationsCount: number;
}>;

export default function NotificationBell() {
    const { t, tCount, formatDateTime } = useTranslation();
    const { notificationMessage, openNotification } = useNotificationActions();
    const [open, setOpen] = useState(false);
    const { notifications, unreadNotificationsCount } =
        usePage<NotificationPageProps>().props;
    const unreadLabel = tCount('common.unread', unreadNotificationsCount);

    return (
        <Dropdown onOpenChange={setOpen}>
            <Dropdown.Trigger>
                <button
                    type="button"
                    aria-label={`${t('common.notifications')}, ${unreadLabel}`}
                    aria-haspopup="true"
                    aria-expanded={open}
                    className="relative inline-flex size-10 items-center justify-center rounded-xl text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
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
                        <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-danger-text">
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
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-ink">
                            {t('common.notifications')}
                        </h2>
                        {unreadNotificationsCount > 0 && (
                            <p className="mt-0.5 text-xs text-ink-muted">
                                {unreadLabel}
                            </p>
                        )}
                    </div>
                    {unreadNotificationsCount > 0 && (
                        <button
                            type="button"
                            onClick={() =>
                                router.patch(
                                    route('notifications.read-all'),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-start text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink"
                        >
                            <CheckCheckIcon
                                size={14}
                                className="shrink-0"
                                aria-hidden="true"
                            />
                            {t('common.mark_all_read')}
                        </button>
                    )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                        <p className="px-4 py-10 text-center text-sm text-ink-muted">
                            {t('common.caught_up')}
                        </p>
                    ) : (
                        notifications.map((notification) => (
                            <button
                                key={notification.id}
                                type="button"
                                onClick={() => openNotification(notification)}
                                className="flex w-full items-start gap-3 border-b border-border/30 px-4 py-3 text-left last:border-b-0 hover:bg-surface-subtle focus-visible:bg-surface-subtle focus-visible:outline-none"
                            >
                                <span
                                    className={`mt-1.5 size-2 shrink-0 rounded-full border ${
                                        notification.read_at
                                            ? 'border-transparent'
                                            : 'border-ink bg-highlight'
                                    }`}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                    <span
                                        className={`line-clamp-3 break-words text-sm leading-5 ${
                                            notification.read_at
                                                ? 'text-ink-muted'
                                                : 'font-medium text-ink-body'
                                        }`}
                                    >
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
                                {!notification.read_at &&
                                    (notification.data.unread_count ?? 1) >
                                        1 && (
                                        <span className="mt-0.5 shrink-0 bg-highlight px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-highlight-text">
                                            {notification.data.unread_count}
                                        </span>
                                    )}
                            </button>
                        ))
                    )}
                </div>
            </Dropdown.Content>
        </Dropdown>
    );
}
