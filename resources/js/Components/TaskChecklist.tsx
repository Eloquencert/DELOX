import SecondaryButton from '@/Components/SecondaryButton';
import { useTranslation } from '@/lib/i18n';
import { BoardTask, ChecklistItem } from '@/types/delox';
import axios, { AxiosResponse } from 'axios';
import { X } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface TaskChecklistProps {
    task: BoardTask;
    canManage: boolean;
    canComplete: boolean;
    onTaskUpdated: (task: BoardTask) => void;
}

export default function TaskChecklist({
    task,
    canManage,
    canComplete,
    onTaskUpdated,
}: TaskChecklistProps) {
    const { t } = useTranslation();
    const [title, setTitle] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const items = task.checklist_items;
    const completedCount = items.filter((item) => item.is_completed).length;

    const save = async (
        request: () => Promise<AxiosResponse<{ task: BoardTask }>>,
    ): Promise<boolean> => {
        setSaving(true);
        setError(null);

        try {
            onTaskUpdated((await request()).data.task);

            return true;
        } catch (requestError: unknown) {
            setError(
                axios.isAxiosError<{ message?: string }>(requestError)
                    ? (requestError.response?.data?.message ??
                          t('task.checklist_error'))
                    : t('task.checklist_error'),
            );

            return false;
        } finally {
            setSaving(false);
        }
    };

    const addItem = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!title.trim() || saving) {
            return;
        }

        const added = await save(() =>
            window.axios.post(
                route('checklist-items.store', { task: task.id }),
                { title: title.trim() },
            ),
        );

        if (added) {
            setTitle('');
        }
    };

    const toggleItem = (item: ChecklistItem) =>
        save(() =>
            window.axios.patch(
                route('checklist-items.update', { checklistItem: item.id }),
                { is_completed: !item.is_completed },
            ),
        );

    const removeItem = (item: ChecklistItem) =>
        save(() =>
            window.axios.delete(
                route('checklist-items.destroy', { checklistItem: item.id }),
            ),
        );

    return (
        <section aria-labelledby="checklist-heading">
            <div className="mb-1.5 flex items-center justify-between gap-3 text-xs font-semibold text-ink-muted">
                <h2
                    id="checklist-heading"
                    className="font-sans normal-case tracking-normal"
                >
                    {t('task.checklist')}
                </h2>
                {items.length > 0 && (
                    <span className="tabular-nums">
                        {t('task.checklist_progress', {
                            done: completedCount,
                            total: items.length,
                        })}
                    </span>
                )}
            </div>

            {items.length > 0 && (
                <>
                    <div className="mb-2 h-1.5 overflow-hidden border border-border bg-surface-subtle">
                        <div
                            className="h-full bg-highlight"
                            style={{
                                width: `${(completedCount / items.length) * 100}%`,
                            }}
                        />
                    </div>
                    <ul>
                        {items.map((item) => (
                            <li
                                key={item.id}
                                className="flex items-start gap-2 hover:bg-surface-subtle"
                            >
                                <label className="flex min-w-0 flex-1 items-start gap-3 px-1 py-2 text-sm leading-5 text-ink-body">
                                    <input
                                        type="checkbox"
                                        checked={item.is_completed}
                                        disabled={!canComplete || saving}
                                        onChange={() => void toggleItem(item)}
                                        className="mt-0.5 size-4 shrink-0 border-border bg-surface text-accent-primary focus:ring-accent-primary"
                                    />
                                    <span
                                        className={`min-w-0 break-words ${item.is_completed ? 'text-ink-muted line-through' : ''}`}
                                    >
                                        {item.title}
                                    </span>
                                </label>
                                {canManage && (
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => void removeItem(item)}
                                        aria-label={t('task.checklist_remove', {
                                            title: item.title,
                                        })}
                                        className="flex size-9 shrink-0 items-center justify-center text-ink-muted hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                    >
                                        <X size={15} aria-hidden="true" />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {items.length === 0 && !canManage && (
                <p className="text-sm text-ink-muted">
                    {t('task.checklist_empty')}
                </p>
            )}

            {canManage && (
                <form
                    onSubmit={(event) => void addItem(event)}
                    className="mt-2 flex gap-2"
                >
                    <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        aria-label={t('task.checklist_placeholder')}
                        placeholder={t('task.checklist_placeholder')}
                        maxLength={255}
                        className="h-10 min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                    />
                    <SecondaryButton
                        type="submit"
                        disabled={saving || !title.trim()}
                        className="h-10"
                    >
                        {t('task.checklist_add')}
                    </SecondaryButton>
                </form>
            )}
            {error && (
                <p role="alert" className="mt-2 text-sm text-danger">
                    {error}
                </p>
            )}
        </section>
    );
}
