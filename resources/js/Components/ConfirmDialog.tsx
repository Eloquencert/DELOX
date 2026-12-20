import DangerButton from '@/Components/DangerButton';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import { useTranslation } from '@/lib/i18n';
import { useConfirmStore } from '@/stores/useConfirmStore';

export default function ConfirmDialog() {
    const { t } = useTranslation();
    const request = useConfirmStore((state) => state.request);
    const answer = useConfirmStore((state) => state.answer);

    if (!request) {
        return null;
    }

    return (
        <Modal show onClose={() => answer(false)} maxWidth="md">
            <div className="p-6">
                <h2 className="text-lg font-bold text-ink">{request.title}</h2>
                <p className="mt-2 break-words text-sm leading-6 text-ink-muted">
                    {request.message}
                </p>
                <footer className="mt-6 flex flex-wrap justify-end gap-2">
                    <SecondaryButton autoFocus onClick={() => answer(false)}>
                        {t('common.cancel')}
                    </SecondaryButton>
                    <DangerButton type="button" onClick={() => answer(true)}>
                        {request.confirmLabel}
                    </DangerButton>
                </footer>
            </div>
        </Modal>
    );
}
