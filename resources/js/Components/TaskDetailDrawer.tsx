import DangerButton from '@/Components/DangerButton';
import MentionText from '@/Components/MentionText';
import MentionTextarea from '@/Components/MentionTextarea';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TaskChecklist from '@/Components/TaskChecklist';
import LabelBadge from '@/Components/ui/LabelBadge';
import { labelDotClasses } from '@/lib/labels';
import { useTranslation } from '@/lib/i18n';
import { isModalOpen } from '@/lib/shortcuts';
import { confirmAction } from '@/stores/useConfirmStore';
import {
    BoardColumn,
    BoardTask,
    TaskComment,
    TaskLabel,
    TaskPriority,
    User,
} from '@/types/delox';
import axios from 'axios';
import { MessageSquare, Trash2, X } from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useState } from 'react';

interface TaskDetailDrawerProps {
    task: BoardTask | null;
    columns: BoardColumn[];
    members: User[];
    labels: TaskLabel[];
    currentUserId: number;
    projectKey: string;
    canManage: boolean;
    unreadChatMessages: number;
    onClose: () => void;
    onTaskUpdated: (task: BoardTask) => void;
    onTaskMoved: (taskId: number, columnId: number) => void;
    onTaskDeleted: (taskId: number) => void;
    onCommentAdded: (comment: TaskComment) => void;
    onOpenChat: (task: BoardTask) => void;
}

const labelClasses = 'mb-1.5 block text-xs font-semibold text-ink-muted';

const controlClasses =
    'h-11 w-full min-w-0 rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary';

function ReadOnlyValue({ children }: { children: ReactNode }) {
    return (
        <p className="flex h-11 w-full items-center border border-border-subtle bg-surface-subtle px-3 text-sm text-ink-body">
            <span className="truncate first-letter:uppercase">{children}</span>
        </p>
    );
}

export default function TaskDetailDrawer({
    task,
    columns,
    members,
    labels,
    currentUserId,
    projectKey,
    canManage,
    unreadChatMessages,
    onClose,
    onTaskUpdated,
    onTaskMoved,
    onTaskDeleted,
    onCommentAdded,
    onOpenChat,
}: TaskDetailDrawerProps) {
    const { t, formatDate, formatDateTime } = useTranslation();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [columnId, setColumnId] = useState(0);
    const [priority, setPriority] = useState<TaskPriority>('medium');
    const [assigneeId, setAssigneeId] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [labelIds, setLabelIds] = useState<number[]>([]);
    const [commentBody, setCommentBody] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!task) {
            return;
        }

        setTitle(task.title);
        setDescription(task.description ?? '');
        setPriority(task.priority);
        setAssigneeId(task.assignee_id?.toString() ?? '');
        setDueDate(task.due_date ?? '');
        setLabelIds(task.labels.map((label) => label.id));
        setCommentBody('');
        setError(null);
    }, [task?.id]);

    useEffect(() => {
        if (task) {
            setColumnId(task.column_id);
        }
    }, [task?.id, task?.column_id]);

    useEffect(() => {
        if (!task) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isModalOpen()) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [task, onClose]);

    if (!task) {
        return null;
    }

    const requestErrorMessage = (requestError: unknown, fallback: string) =>
        axios.isAxiosError<{ message?: string }>(requestError)
            ? (requestError.response?.data?.message ?? fallback)
            : fallback;

    const saveTask = async () => {
        setSaving(true);
        setError(null);

        try {
            const response = await window.axios.patch<{ task: BoardTask }>(
                route('tasks.update', { task: task.id }),
                {
                    title,
                    description: description.trim() || null,
                    priority,
                    assignee_id: assigneeId ? Number(assigneeId) : null,
                    due_date: dueDate || null,
                    label_ids: labels
                        .filter((label) => labelIds.includes(label.id))
                        .map((label) => label.id),
                },
            );

            onTaskUpdated(response.data.task);

            if (columnId !== response.data.task.column_id) {
                onTaskMoved(task.id, columnId);
            }

            onClose();
        } catch (requestError: unknown) {
            setError(requestErrorMessage(requestError, t('task.save_error')));
        } finally {
            setSaving(false);
        }
    };

    const addComment = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const body = commentBody.trim();

        if (!body) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const response = await window.axios.post<{ comment: TaskComment }>(
                route('tasks.comments.store', { task: task.id }),
                { body },
            );

            onCommentAdded(response.data.comment);
            setCommentBody('');
        } catch (requestError: unknown) {
            setError(
                requestErrorMessage(requestError, t('task.comment_error')),
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteTask = async () => {
        const confirmed = await confirmAction({
            title: t('task.delete_task'),
            message: t('task.delete_confirm', {
                task: `${projectKey}-${task.number}`,
            }),
            confirmLabel: t('common.delete'),
        });

        if (!confirmed) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            await window.axios.delete(
                route('tasks.destroy', { task: task.id }),
            );
            onTaskDeleted(task.id);
            onClose();
        } catch (requestError: unknown) {
            setError(requestErrorMessage(requestError, t('task.delete_error')));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
            <button
                type="button"
                tabIndex={-1}
                aria-label={t('task.close_details')}
                className="absolute inset-0 cursor-default bg-black/50"
                onClick={onClose}
            />
            <aside
                role="dialog"
                aria-modal="true"
                aria-label={`${projectKey}-${task.number}: ${task.title}`}
                className="relative flex h-full w-full max-w-xl animate-[drawer-in_180ms_ease-out] flex-col border-l border-border bg-surface shadow-2xl"
            >
                <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink-muted">
                        {projectKey}-{task.number}
                    </span>
                    <div className="flex items-center gap-2">
                        <SecondaryButton
                            onClick={() => onOpenChat(task)}
                            className="h-10 gap-2"
                        >
                            <MessageSquare size={15} aria-hidden="true" />
                            {t('chat.task_button')}
                            {unreadChatMessages > 0 && (
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1 text-[11px] font-bold tabular-nums text-highlight-text">
                                    {unreadChatMessages}
                                </span>
                            )}
                        </SecondaryButton>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t('common.close')}
                            className="flex size-10 items-center justify-center text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    </div>
                </header>

                <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-6">
                    {canManage ? (
                        <input
                            value={title}
                            aria-label={t('task.title_label')}
                            placeholder={t('task.title_placeholder')}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={255}
                            required
                            className="w-full border-0 border-b border-transparent bg-transparent px-0 py-1 text-2xl font-semibold leading-8 tracking-tight text-ink placeholder:text-ink-muted hover:border-border focus:border-accent-primary focus:outline-none focus:ring-0"
                        />
                    ) : (
                        <h1 className="break-words font-sans text-2xl font-semibold normal-case tracking-tight text-ink">
                            {task.title}
                        </h1>
                    )}

                    <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
                        <label className="block min-w-0">
                            <span className={labelClasses}>
                                {t('common.status_column')}
                            </span>
                            {canManage ? (
                                <select
                                    value={columnId}
                                    onChange={(event) =>
                                        setColumnId(Number(event.target.value))
                                    }
                                    className={controlClasses}
                                >
                                    {columns.map((column) => (
                                        <option
                                            key={column.id}
                                            value={column.id}
                                        >
                                            {column.name}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <ReadOnlyValue>
                                    {columns.find(
                                        (column) =>
                                            column.id === task.column_id,
                                    )?.name ?? t('common.unknown')}
                                </ReadOnlyValue>
                            )}
                        </label>
                        <label className="block min-w-0">
                            <span className={labelClasses}>
                                {t('common.priority')}
                            </span>
                            {canManage ? (
                                <select
                                    value={priority}
                                    onChange={(event) =>
                                        setPriority(
                                            event.target.value as TaskPriority,
                                        )
                                    }
                                    className={`${controlClasses} capitalize`}
                                >
                                    {(
                                        [
                                            'low',
                                            'medium',
                                            'high',
                                            'urgent',
                                        ] as const
                                    ).map((option) => (
                                        <option key={option} value={option}>
                                            {t(`board.priority_${option}`)}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <ReadOnlyValue>
                                    {t(`board.priority_${task.priority}`)}
                                </ReadOnlyValue>
                            )}
                        </label>
                        <label className="block min-w-0">
                            <span className={labelClasses}>
                                {t('common.assignee')}
                            </span>
                            {canManage ? (
                                <select
                                    value={assigneeId}
                                    onChange={(event) =>
                                        setAssigneeId(event.target.value)
                                    }
                                    className={controlClasses}
                                >
                                    <option value="">
                                        {t('common.unassigned')}
                                    </option>
                                    {members.map((member) => (
                                        <option
                                            key={member.id}
                                            value={member.id}
                                        >
                                            {member.name}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <ReadOnlyValue>
                                    {task.assignee?.name ??
                                        t('common.unassigned')}
                                </ReadOnlyValue>
                            )}
                        </label>
                        <label className="block min-w-0">
                            <span className={labelClasses}>
                                {t('common.due_date')}
                            </span>
                            {canManage ? (
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(event) =>
                                        setDueDate(event.target.value)
                                    }
                                    className={`${controlClasses} tabular-nums`}
                                />
                            ) : (
                                <ReadOnlyValue>
                                    {task.due_date
                                        ? formatDate(task.due_date)
                                        : t('common.no_due_date')}
                                </ReadOnlyValue>
                            )}
                        </label>
                    </div>

                    {(labels.length > 0 || task.labels.length > 0) && (
                        <div role="group" aria-label={t('task.labels')}>
                            <span className={labelClasses}>
                                {t('task.labels')}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                                {canManage
                                    ? labels.map((label) => {
                                          const selected = labelIds.includes(
                                              label.id,
                                          );

                                          return (
                                              <button
                                                  key={label.id}
                                                  type="button"
                                                  aria-pressed={selected}
                                                  onClick={() =>
                                                      setLabelIds((ids) =>
                                                          selected
                                                              ? ids.filter(
                                                                    (id) =>
                                                                        id !==
                                                                        label.id,
                                                                )
                                                              : [
                                                                    ...ids,
                                                                    label.id,
                                                                ],
                                                      )
                                                  }
                                                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                                                      selected
                                                          ? 'border-ink bg-ink text-canvas'
                                                          : 'border-border-subtle text-ink-muted hover:border-ink hover:text-ink'
                                                  }`}
                                              >
                                                  <span
                                                      className={`size-2 shrink-0 rounded-full ${labelDotClasses[label.color]}`}
                                                      aria-hidden="true"
                                                  />
                                                  <span className="truncate">
                                                      {label.name}
                                                  </span>
                                              </button>
                                          );
                                      })
                                    : task.labels.map((label) => (
                                          <LabelBadge
                                              key={label.id}
                                              label={label}
                                          />
                                      ))}
                                {!canManage && task.labels.length === 0 && (
                                    <p className="text-sm text-ink-muted">
                                        {t('task.no_labels')}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    <div>
                        <span className={labelClasses}>
                            {t('task.description_label')}
                        </span>
                        {canManage ? (
                            <textarea
                                value={description}
                                aria-label={t('task.description_label')}
                                placeholder={t('task.description_placeholder')}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                rows={5}
                                maxLength={20000}
                                className="block w-full resize-y rounded-xl border border-border-subtle bg-surface text-sm leading-6 text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                            />
                        ) : (
                            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-body">
                                {task.description || t('common.no_description')}
                            </p>
                        )}
                    </div>

                    <TaskChecklist
                        key={task.id}
                        task={task}
                        canManage={canManage}
                        canComplete={
                            canManage || task.assignee_id === currentUserId
                        }
                        onTaskUpdated={onTaskUpdated}
                    />

                    <section
                        aria-labelledby="activity-heading"
                        className="space-y-3 border-t border-border/30 pt-6"
                    >
                        <h2
                            id="activity-heading"
                            className="text-sm font-bold text-ink"
                        >
                            {t('task.activity_heading')}
                        </h2>
                        {task.comments.map((comment) => (
                            <article
                                key={comment.id}
                                className="border border-border bg-surface-subtle p-3.5"
                            >
                                <div className="flex items-center justify-between gap-3 text-xs">
                                    <span className="truncate font-semibold text-ink-body">
                                        {comment.user?.name ??
                                            t('common.former_member')}
                                    </span>
                                    <time
                                        dateTime={comment.created_at}
                                        className="shrink-0 tabular-nums text-ink-muted"
                                    >
                                        {formatDateTime(comment.created_at)}
                                    </time>
                                </div>
                                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-body">
                                    <MentionText
                                        text={comment.body}
                                        members={members}
                                    />
                                </p>
                            </article>
                        ))}
                        {task.comments.length === 0 && (
                            <p className="border border-dashed border-border px-4 py-5 text-center text-sm text-ink-muted">
                                {t('task.no_comments_manage')}
                            </p>
                        )}
                        <form onSubmit={addComment} className="grid gap-2">
                            <MentionTextarea
                                value={commentBody}
                                members={members}
                                onValueChange={setCommentBody}
                                rows={3}
                                maxLength={10000}
                                aria-label={t('task.comment_placeholder')}
                                placeholder={t('task.comment_placeholder')}
                                className="w-full resize-y rounded-xl border border-border-subtle bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                            />
                            <SecondaryButton
                                type="submit"
                                disabled={saving || !commentBody.trim()}
                                className="justify-self-end"
                            >
                                {t('task.post_comment')}
                            </SecondaryButton>
                        </form>
                    </section>
                </div>

                {(canManage || error) && (
                    <footer className="shrink-0 border-t border-border px-4 pb-safe pt-4 sm:px-6">
                        {error && (
                            <p
                                role="alert"
                                className="mb-3 border border-danger px-3 py-2 text-sm text-danger"
                            >
                                {error}
                            </p>
                        )}
                        {canManage && (
                            <div className="flex items-center justify-between gap-3">
                                <DangerButton
                                    type="button"
                                    subtle
                                    disabled={saving}
                                    onClick={() => void deleteTask()}
                                >
                                    <Trash2 size={15} aria-hidden="true" />
                                    {t('common.delete')}
                                </DangerButton>
                                <PrimaryButton
                                    type="button"
                                    onClick={() => void saveTask()}
                                    disabled={saving || !title.trim()}
                                >
                                    {saving
                                        ? t('common.saving')
                                        : t('board.save_changes')}
                                </PrimaryButton>
                            </div>
                        )}
                    </footer>
                )}
            </aside>
        </div>
    );
}
