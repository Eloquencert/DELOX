import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import { X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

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
    open: boolean;
    projectId: number;
    projectKey: string;
    taskId?: number | null;
    taskNumber?: number | null;
    onClose: () => void;
}

export default function ProjectChatDrawer({
    open,
    projectId,
    projectKey,
    taskId,
    taskNumber,
    onClose,
}: ProjectChatDrawerProps) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const [activeTaskId, setActiveTaskId] = useState<number | null>(taskId ?? null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [body, setBody] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setActiveTaskId(taskId ?? null);
    }, [taskId]);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);
        setMessages([]);
        void axios
            .get<{ messages: ChatMessage[] }>(
                route('projects.messages.index', { project: projectId }),
                { params: { task_id: activeTaskId } },
            )
            .then((response) => {
                if (!cancelled) {
                    setMessages(response.data.messages);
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

        return () => {
            cancelled = true;
        };
    }, [activeTaskId, open, projectId]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const echo = window.Echo;
        if (!echo) {
            return;
        }

        const channel = echo.private(`project.${projectId}`);
        const receiveMessage = (event: { message: ChatMessage }) => {
            const messageTaskId = event.message.task_id;
            if (
                (activeTaskId === null && messageTaskId === null) ||
                messageTaskId === activeTaskId
            ) {
                setMessages((current) =>
                    current.some((message) => message.id === event.message.id)
                        ? current
                        : [...current, event.message],
                );
            }
        };
        channel.listen('.MessageSent', receiveMessage);

        return () => {
            channel.stopListening('.MessageSent', receiveMessage);
        };
    }, [activeTaskId, open, projectId]);

    useEffect(() => {
        scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [messages]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const close = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, [onClose, open]);

    const send = (event?: FormEvent) => {
        event?.preventDefault();
        const trimmed = body.trim();
        if (!trimmed) {
            return;
        }

        const optimistic: ChatMessage = {
            id: -Date.now(),
            project_id: projectId,
            task_id: activeTaskId,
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
                { body: trimmed, task_id: activeTaskId },
            )
            .then((response) => {
                setMessages((current) =>
                    current.map((message) =>
                        message.id === optimistic.id ? response.data.message : message,
                    ),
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

    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-[70] flex justify-end">
            <button
                type="button"
                aria-label={t('common.close')}
                className="absolute inset-0 bg-ink/35"
                onClick={onClose}
            />
            <aside className="relative flex h-full w-full max-w-md flex-col border-l-2 border-[var(--border-color)] bg-[var(--bg-surface)]">
                <header className="flex items-center justify-between border-b-2 border-[var(--border-color)] p-4">
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                            {t('chat.title')}
                        </p>
                        <h2 className="font-bold">{projectKey}</h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="border-2 border-[var(--border-color)] p-2"
                        aria-label={t('common.close')}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>
                <div className="flex border-b-2 border-[var(--border-color)]">
                    <button
                        type="button"
                        onClick={() => setActiveTaskId(null)}
                        className={`flex-1 border-r-2 border-[var(--border-color)] px-3 py-3 font-mono text-xs font-bold ${activeTaskId === null ? 'bg-[var(--accent-highlight)] text-[#09090B]' : ''}`}
                    >
                        # {t('chat.project_tab')}
                    </button>
                    {taskId !== null && taskId !== undefined && (
                        <button
                            type="button"
                            onClick={() => setActiveTaskId(taskId)}
                            className={`flex-1 px-3 py-3 font-mono text-xs font-bold ${activeTaskId !== null ? 'bg-[var(--accent-highlight)] text-[#09090B]' : ''}`}
                        >
                            # {projectKey}-{taskNumber}
                        </button>
                    )}
                </div>
                <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
                    {loading ? (
                        <p className="font-mono text-xs text-[var(--text-secondary)]">
                            {t('common.loading')}
                        </p>
                    ) : (
                        messages.map((message) => {
                            const author = message.user ?? {
                                name: t('common.former_member'),
                            };

                            return (
                            <div key={message.id} className="flex items-start gap-3">
                                <UserAvatar
                                    user={author}
                                    size="sm"
                                />
                                <div className="min-w-0">
                                    <p className="font-mono text-[10px] font-bold uppercase">
                                        {author.name}
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                                        {message.body}
                                    </p>
                                </div>
                            </div>
                            );
                        })
                    )}
                </div>
                <form
                    onSubmit={send}
                    className="border-t-2 border-[var(--border-color)] p-3"
                >
                    {error && (
                        <p
                            role="alert"
                            className="mb-2 text-sm text-[var(--accent-danger)]"
                        >
                            {t(error)}
                        </p>
                    )}
                    <textarea
                        value={body}
                        onChange={(event) => setBody(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                send();
                            }
                        }}
                        rows={3}
                        className="w-full resize-none border-2 border-[var(--border-color)] bg-[var(--bg-elevated)]"
                        placeholder={t('chat.placeholder')}
                    />
                    <button
                        type="submit"
                        className="mt-2 w-full border-2 border-[var(--border-color)] bg-[var(--accent-primary)] px-4 py-2 font-mono text-xs font-bold text-[var(--accent-text)]"
                    >
                        {t('chat.send')}
                    </button>
                </form>
            </aside>
        </div>
    );
}
