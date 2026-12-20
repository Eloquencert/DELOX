import Modal from '@/Components/Modal';
import { useTranslation } from '@/lib/i18n';
import { Workspace } from '@/types/delox';
import { useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { FormEvent } from 'react';

interface CreateProjectModalProps {
    workspace: Workspace | null;
    show: boolean;
    onClose: () => void;
}

export default function CreateProjectModal({
    workspace,
    show,
    onClose,
}: CreateProjectModalProps) {
    const { t } = useTranslation();
    const form = useForm({
        name: '',
        key: '',
        description: '',
    });

    const createProject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!workspace) {
            return;
        }

        form.transform((data) => ({
            ...data,
            key: data.key.trim().toUpperCase(),
        }));
        form.post(route('projects.store', { workspace: workspace.id }), {
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }

        form.clearErrors();
        form.reset();
        onClose();
    };

    return (
        <Modal show={show} onClose={closeModal} maxWidth="lg">
            <form onSubmit={createProject} className="p-6 sm:p-7">
                <header>
                    <h2 className="text-lg font-bold text-ink">
                        {t('dashboard.create_project')}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('dashboard.create_project_description')}
                    </p>
                </header>

                <div className="mt-6 grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                    <label className="block text-sm font-semibold text-ink-body">
                        {t('common.name')}
                        <input
                            value={form.data.name}
                            placeholder={t('common.project_name_placeholder')}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            maxLength={255}
                            required
                            autoFocus
                            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                        />
                        {form.errors.name && (
                            <span
                                role="alert"
                                className="mt-1 block text-xs font-normal text-danger"
                            >
                                {form.errors.name}
                            </span>
                        )}
                    </label>
                    <label className="block text-sm font-semibold text-ink-body">
                        {t('common.key')}
                        <input
                            value={form.data.key}
                            placeholder={t('common.key_placeholder')}
                            onChange={(event) =>
                                form.setData(
                                    'key',
                                    event.target.value
                                        .toUpperCase()
                                        .slice(0, 6),
                                )
                            }
                            maxLength={6}
                            required
                            className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface font-mono uppercase tabular-nums placeholder:normal-case text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                        />
                        {form.errors.key && (
                            <span
                                role="alert"
                                className="mt-1 block text-xs font-normal text-danger"
                            >
                                {form.errors.key}
                            </span>
                        )}
                    </label>
                </div>

                <label className="mt-4 block text-sm font-semibold text-ink-body">
                    {t('common.description')}
                    <textarea
                        value={form.data.description}
                        placeholder={t('common.description_placeholder')}
                        onChange={(event) =>
                            form.setData('description', event.target.value)
                        }
                        rows={3}
                        maxLength={10000}
                        className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                    />
                    {form.errors.description && (
                        <span
                            role="alert"
                            className="mt-1 block text-xs font-normal text-danger"
                        >
                            {form.errors.description}
                        </span>
                    )}
                </label>

                <footer className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={form.processing}
                        className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-ink-body hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-accent-text hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Plus size={16} aria-hidden="true" />
                        {form.processing
                            ? t('common.creating')
                            : t('dashboard.create_project_button')}
                    </button>
                </footer>
            </form>
        </Modal>
    );
}
