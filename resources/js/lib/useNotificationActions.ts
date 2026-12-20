import { useTranslation } from '@/lib/i18n';
import { useChatStore } from '@/stores/useChatStore';
import { PageProps } from '@/types';
import { AppNotification, ProjectBoard } from '@/types/delox';
import { router, usePage } from '@inertiajs/react';

const legacyTranslationKeys: Record<string, string> = {
    assignment: 'notifications.assigned',
    comment: 'notifications.commented_unknown',
    due_soon: 'notifications.due_tomorrow',
};

/** Text and navigation shared by the notification bell and the live toasts. */
export function useNotificationActions() {
    const { t } = useTranslation();
    const { project } = usePage<PageProps<{ project?: ProjectBoard }>>().props;

    const notificationMessage = ({ data }: Pick<AppNotification, 'data'>) => {
        if (data.translation_key) {
            return t(data.translation_key, data.translation_replacements);
        }

        const legacyKey = legacyTranslationKeys[data.event];

        return legacyKey
            ? t(legacyKey, {
                  task: `${data.project_key}-${data.task_number}`,
                  title: data.task_title ?? '',
              })
            : data.message;
    };

    const openNotification = ({ id, data, read_at }: AppNotification) => {
        if (data.event === 'chat_message') {
            useChatStore.getState().openChat(data.project_id, data.task_id);

            if (project?.id !== data.project_id) {
                router.visit(
                    route('projects.board', { project: data.project_id }),
                );
            }

            return;
        }

        const visitBoard = () =>
            router.visit(
                route('projects.board', {
                    project: data.project_id,
                    _query: { task_id: data.task_id },
                }),
            );

        if (read_at) {
            visitBoard();

            return;
        }

        router.patch(
            route('notifications.read', { notification: id }),
            {},
            { onSuccess: visitBoard },
        );
    };

    return { notificationMessage, openNotification };
}
