import MentionText from '@/Components/MentionText';
import MentionTextarea from '@/Components/MentionTextarea';
import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { isModalOpen } from '@/lib/shortcuts';
import { useRealtimeReconnect } from '@/lib/useRealtimeReconnect';
import { PageProps } from '@/types';
import { User } from '@/types/delox';
import { router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { SendHorizontal, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';

export interface ChatMessage {
    id: number;
    project_id: number;
    task_id: number | null;
    body: string;
    created_at: string | null;
    user: {
        id: number;
        name: string;
        avatar_url?: string | null;
    } | null;
}

interface ProjectChatDrawerProps {
    projectId: number;
    projectName: string;
    projectKey: string;
    members: User[];
    taskId: number | null;
    taskNumber: number | null;
    onSelectChat: (taskId: number | null) => void;
    onClose: () => void;
}

/** Appends messages the list does not have yet, whichever request brought them first. */
function mergeMessages(
    current: ChatMessage[],
    incoming: ChatMessage[],
): ChatMessage[] {
    const incomingIds = new Set(incoming.map((message) => message.id));

    return [
        ...current.filter((message) => !incomingIds.has(message.id)),
        ...incoming,
    ].sort((first, second) => {
        if (first.id < 0 || second.id < 0) {
            return second.id - first.id;
        }

        return first.id - second.id;
    });
}

export default function ProjectChatDrawer({
    projectId,
    projectName,
    projectKey,
    members,
    taskId,
    taskNumber,
    onSelectChat,
    onClose,
}: ProjectChatDrawerProps) {
    const { t, formatDateTime } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const [taskTab, setTaskTab] = useState<{
        id: number;
        number: number | null;
    } | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [body, setBody] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (taskId !== null) {
            setTaskTab({ id: taskId, number: taskNumber });
        }
    }, [taskId, taskNumber]);

    const fetchMessages = useCallback(
        () =>
            axios
                .get<{ messages: ChatMessage[] }>(
                    route('projects.messages.index', { project: projectId }),
                    { params: { task_id: taskId } },
                )
                .then((response) => response.data.messages),
        [projectId, taskId],
    );

    const markRead = useCallback(() => {
        if (document.visibilityState !== 'visible') {
            return;
        }

        void axios
            .patch(route('projects.messages.read', { project: projectId }), {
                task_id: taskId,
            })
            .then(() =>
                router.reload({
                    only: ['notifications', 'unreadNotificationsCount'],
                }),
            )
            .catch(() => undefined);
    }, [projectId, taskId]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setMessages([]);
        fetchMessages()
            .then((loaded) => {
                if (!cancelled) {
                    setMessages((current) => mergeMessages(current, loaded));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError('chat.load_error');
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });
        markRead();
        inputRef.current?.focus();

        return () => {
            cancelled = true;
        };
    }, [fetchMessages, markRead]);

    useRealtimeReconnect(() => {
        void fetchMessages()
            .then((loaded) =>
                setMessages((current) =>
                    current.every((message) => message.task_id === taskId)
                        ? mergeMessages(current, loaded)
                        : current,
                ),
            )
            .catch(() => undefined);
    });

    useEffect(() => {
        const echo = window.Echo;

        if (!echo) {
            return;
        }

        const projectChannel = echo.private(`project.${projectId}`);
        const receiveMessage = (event: { message: ChatMessage }) => {
            if (event.message.task_id === taskId) {
                setMessages((current) =>
                    mergeMessages(current, [event.message]),
                );
            }
        };
        projectChannel.listen('.MessageSent', receiveMessage);

        const userChannel = echo.private(`App.Models.User.${auth.user.id}`);
        const readOwnNotification = (event: {
            notification: {
                data: {
                    event: string;
                    project_id: number;
                    task_id: number | null;
                };
            };
        }) => {
            const { data } = event.notification;

            if (
                data.event === 'chat_message' &&
                data.project_id === projectId &&
                data.task_id === taskId
            ) {
                markRead();
            }
        };
        userChannel.listen('.NotificationCreated', readOwnNotification);
        document.addEventListener('visibilitychange', markRead);

        return () => {
            projectChannel.stopListening('.MessageSent', receiveMessage);
            userChannel.stopListening(
                '.NotificationCreated',
                readOwnNotification,
            );
            document.removeEventListener('visibilitychange', markRead);
        };
    }, [auth.user.id, markRead, projectId, taskId]);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }, [messages]);

    useEffect(() => {
        const close = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isModalOpen()) {
                onClose();
            }
        };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, [onClose]);

    const send = (event?: FormEvent) => {
        event?.preventDefault();
        const trimmed = body.trim();

        if (!trimmed) {
            return;
        }

        const optimistic: ChatMessage = {
            id: -Date.now(),
            project_id: projectId,
            task_id: taskId,
            body: trimmed,
            created_at: new Date().toISOString(),
            user: {
                id: auth.user.id,
                name: auth.user.name,
                avatar_url: auth.user.avatar_url,
            },
        };
        setMessages((current) => [...current, optimistic]);
        setBody('');
        setError(null);

        void axios
            .post<{ message: ChatMessage }>(
                route('projects.messages.store', { project: projectId }),
                { body: trimmed, task_id: taskId },
            )
            .then((response) => {
                setMessages((current) =>
                    current.some((message) => message.id === optimistic.id)
                        ? mergeMessages(
                              current.filter(
                                  (message) => message.id !== optimistic.id,
                              ),
                              [response.data.message],
                          )
                        : current,
                );
            })
            .catch(() => {
                setMessages((current) =>
                    current.filter((message) => message.id !== optimistic.id),
                );
                setBody((current) =>
                    current ? `${trimmed}\n${current}` : trimmed,
                );
                setError('chat.send_error');
            });
    };

    const tabClasses = (active: boolean) =>
        `min-w-0 flex-1 truncate border-b-2 px-4 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary ${
            active
                ? 'border-accent-primary text-ink'
                : 'border-transparent text-ink-muted hover:bg-surface-subtle hover:text-ink'
        }`;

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
                aria-labelledby="chat-title"
                className="relative flex h-full w-full max-w-md animate-[drawer-in_180ms_ease-out] flex-col border-l border-border bg-surface shadow-2xl"
            >
                <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
                    <div className="min-w-0">
                        <h2
                            id="chat-title"
                            className="text-base font-bold text-ink"
                        >
                            {t('chat.title')}
                        </h2>
                        <p className="truncate text-xs text-ink-muted">
                            {projectName}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex size-10 shrink-0 items-center justify-center text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                        aria-label={t('common.close')}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>
                {taskTab && (
                    <div className="flex shrink-0 border-b border-border">
                        <button
                            type="button"
                            aria-pressed={taskId === null}
                            onClick={() => onSelectChat(null)}
                            className={tabClasses(taskId === null)}
                        >
                            {t('chat.project_tab')}
                        </button>
                        <button
                            type="button"
                            aria-pressed={taskId !== null}
                            onClick={() => onSelectChat(taskTab.id)}
                            className={tabClasses(taskId !== null)}
                        >
                            {projectKey}-{taskTab.number}
                        </button>
                    </div>
                )}
                <div
                    ref={scrollRef}
                    aria-live="polite"
                    className="flex flex-1 flex-col gap-4 overflow-y-auto p-4"
                >
                    {loading && messages.length === 0 && (
                        <p className="m-auto text-sm text-ink-muted">
                            {t('common.loading')}
                        </p>
                    )}
                    {!loading && messages.length === 0 && !error && (
                        <p className="m-auto max-w-56 text-center text-sm leading-6 text-ink-muted">
                            {t('chat.empty')}
                        </p>
                    )}
                    {messages.map((message) => {
                        const author = message.user ?? {
                            name: t('common.former_member'),
                        };
                        const isOwn = message.user?.id === auth.user.id;

                        return (
                            <article
                                key={message.id}
                                className={`flex items-end gap-2 ${isOwn ? 'justify-end' : ''} ${message.id < 0 ? 'opacity-60' : ''}`}
                            >
                                {!isOwn && (
                                    <UserAvatar user={author} size="sm" />
                                )}
                                <div
                                    className={`min-w-0 max-w-[80%] border border-border px-3 py-2 ${isOwn ? 'bg-highlight text-highlight-text' : 'bg-surface-subtle text-ink-body'}`}
                                >
                                    {!isOwn && (
                                        <p className="text-xs font-semibold">
                                            {author.name}
                                        </p>
                                    )}
                                    <p className="whitespace-pre-wrap break-words text-sm leading-5">
                                        <MentionText
                                            text={message.body}
                                            members={members}
                                        />
                                    </p>
                                    {message.created_at && (
                                        <time
                                            dateTime={message.created_at}
                                            className={`mt-1 block text-[11px] tabular-nums ${isOwn ? 'text-end opacity-70' : 'text-ink-muted'}`}
                                        >
                                            {formatDateTime(message.created_at)}
                                        </time>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
                <form
                    onSubmit={send}
                    className="shrink-0 border-t border-border px-4 pb-safe pt-4"
                >
                    {error && (
                        <p role="alert" className="mb-2 text-sm text-danger">
                            {t(error)}
                        </p>
                    )}
                    <div className="flex items-stretch gap-2">
                        <MentionTextarea
                            ref={inputRef}
                            value={body}
                            members={members}
                            onValueChange={setBody}
                            wrapperClassName="min-w-0 flex-1"
                            onKeyDown={(event) => {
                                if (
                                    event.key === 'Enter' &&
                                    !event.shiftKey &&
                                    !event.nativeEvent.isComposing
                                ) {
                                    event.preventDefault();
                                    send();
                                }
                            }}
                            rows={2}
                            maxLength={5000}
                            aria-label={t('chat.placeholder')}
                            placeholder={t('chat.placeholder')}
                            className="block h-full w-full resize-none border border-border bg-surface text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                        />
                        <button
                            type="submit"
                            disabled={!body.trim()}
                            aria-label={t('chat.send')}
                            title={t('chat.send')}
                            className="flex w-12 shrink-0 items-center justify-center bg-primary text-accent-text hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-transparent disabled:text-ink-muted"
                        >
                            <SendHorizontal size={18} aria-hidden="true" />
                        </button>
                    </div>
                    <p className="mt-2 hidden text-xs text-ink-muted sm:block">
                        {t('chat.hint')}
                    </p>
                </form>
            </aside>
        </div>
    );
}
