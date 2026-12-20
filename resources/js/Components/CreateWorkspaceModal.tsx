import Modal from '@/Components/Modal';
import { useTranslation } from '@/lib/i18n';
import { useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { FormEvent } from 'react';

export default function CreateWorkspaceModal({
    show,
    onClose,
}: {
    show: boolean;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const form = useForm({ name: '' });

    const createWorkspace = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(route('workspaces.store'), {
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
        <Modal show={show} onClose={closeModal} maxWidth="md">
            <form onSubmit={createWorkspace} className="p-6 sm:p-7">
                <header>
                    <h2 className="text-lg font-bold text-ink">
                        {t('dashboard.new_workspace')}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('dashboard.new_workspace_description')}
                    </p>
                </header>

                <label className="mt-5 block text-sm font-semibold text-ink-body">
                    {t('dashboard.workspace_name')}
                    <input
                        value={form.data.name}
                        placeholder={t('dashboard.workspace_name')}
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
                            : t('dashboard.create_workspace')}
                    </button>
                </footer>
            </form>
        </Modal>
    );
}
