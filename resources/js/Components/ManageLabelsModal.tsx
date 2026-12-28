import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { useTranslation } from '@/lib/i18n';
import { labelColors, labelDotClasses } from '@/lib/labels';
import { confirmAction } from '@/stores/useConfirmStore';
import { LabelColor, TaskLabel } from '@/types/delox';
import axios, { AxiosResponse } from 'axios';
import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface ManageLabelsModalProps {
    show: boolean;
    projectId: number;
    labels: TaskLabel[];
    onLabelsChanged: (labels: TaskLabel[]) => void;
    onClose: () => void;
}

const inputClasses =
    'h-10 w-full min-w-0 rounded-xl border border-border bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary';

function ColorSelect({
    value,
    disabled,
    onChange,
}: {
    value: LabelColor;
    disabled: boolean;
    onChange: (color: LabelColor) => void;
}) {
    const { t } = useTranslation();

    return (
        <div className="relative w-40 shrink-0">
            <span
                className={`pointer-events-none absolute left-3 top-1/2 size-3 -translate-y-1/2 rounded-full ${labelDotClasses[value]}`}
                aria-hidden="true"
            />
            <select
                value={value}
                disabled={disabled}
                aria-label={t('labels.color')}
                onChange={(event) => onChange(event.target.value as LabelColor)}
                className={`${inputClasses} pl-8`}
            >
                {labelColors.map((color) => (
                    <option key={color} value={color}>
                        {t(`labels.colors.${color}`)}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default function ManageLabelsModal({
    show,
    projectId,
    labels,
    onLabelsChanged,
    onClose,
}: ManageLabelsModalProps) {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [color, setColor] = useState<LabelColor>('sky');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const save = async (
        request: () => Promise<AxiosResponse<{ labels: TaskLabel[] }>>,
    ): Promise<boolean> => {
        setSaving(true);
        setError(null);

        try {
            onLabelsChanged((await request()).data.labels);

            return true;
        } catch (requestError: unknown) {
            setError(
                axios.isAxiosError<{ message?: string }>(requestError)
                    ? (requestError.response?.data?.message ??
                          t('labels.error'))
                    : t('labels.error'),
            );

            return false;
        } finally {
            setSaving(false);
        }
    };

    const addLabel = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const added = await save(() =>
            window.axios.post(route('labels.store', { project: projectId }), {
                name: name.trim(),
                color,
            }),
        );

        if (added) {
            setName('');
        }
    };

    const updateLabel = (
        label: TaskLabel,
        changes: Partial<Pick<TaskLabel, 'name' | 'color'>>,
    ) =>
        save(() =>
            window.axios.patch(
                route('labels.update', { label: label.id }),
                changes,
            ),
        );

    const renameLabel = async (label: TaskLabel, input: HTMLInputElement) => {
        const newName = input.value.trim();

        if (newName === label.name) {
            return;
        }

        if (!newName || !(await updateLabel(label, { name: newName }))) {
            input.value = label.name;
        }
    };

    const deleteLabel = async (label: TaskLabel) => {
        const confirmed = await confirmAction({
            title: t('labels.delete'),
            message: t('labels.delete_confirm', { name: label.name }),
            confirmLabel: t('common.delete'),
        });

        if (confirmed) {
            await save(() =>
                window.axios.delete(
                    route('labels.destroy', { label: label.id }),
                ),
            );
        }
    };

    return (
        <Modal show={show} onClose={onClose} maxWidth="lg">
            <div className="p-6 sm:p-7">
                <h2 className="text-lg font-bold text-ink">
                    {t('labels.title')}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                    {t('labels.description')}
                </p>

                {labels.length === 0 ? (
                    <p className="mt-6 border border-dashed border-border px-4 py-5 text-center text-sm text-ink-muted">
                        {t('labels.empty')}
                    </p>
                ) : (
                    <ul className="mt-6 grid max-h-72 gap-2 overflow-y-auto p-0.5">
                        {labels.map((label) => (
                            <li
                                key={label.id}
                                className="flex items-center gap-2"
                            >
                                <input
                                    key={label.name}
                                    defaultValue={label.name}
                                    aria-label={t('labels.name')}
                                    maxLength={50}
                                    onBlur={(event) =>
                                        void renameLabel(
                                            label,
                                            event.currentTarget,
                                        )
                                    }
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            event.currentTarget.blur();
                                        }
                                    }}
                                    className={inputClasses}
                                />
                                <ColorSelect
                                    value={label.color}
                                    disabled={saving}
                                    onChange={(newColor) =>
                                        void updateLabel(label, {
                                            color: newColor,
                                        })
                                    }
                                />
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => void deleteLabel(label)}
                                    aria-label={`${t('labels.delete')}: ${label.name}`}
                                    title={t('labels.delete')}
                                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                >
                                    <Trash2 size={16} aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                <form
                    onSubmit={(event) => void addLabel(event)}
                    className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/30 pt-4 sm:flex-nowrap"
                >
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        aria-label={t('labels.name')}
                        placeholder={t('labels.name_placeholder')}
                        maxLength={50}
                        className={inputClasses}
                    />
                    <ColorSelect
                        value={color}
                        disabled={saving}
                        onChange={setColor}
                    />
                    <PrimaryButton
                        disabled={saving || !name.trim()}
                        className="shrink-0"
                    >
                        {t('labels.add')}
                    </PrimaryButton>
                </form>
                {error && (
                    <p role="alert" className="mt-3 text-sm text-danger">
                        {error}
                    </p>
                )}

                <footer className="mt-6 flex justify-end">
                    <SecondaryButton onClick={onClose}>
                        {t('common.close')}
                    </SecondaryButton>
                </footer>
            </div>
        </Modal>
    );
}
