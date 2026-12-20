import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { useTranslation } from '@/lib/i18n';
import { disablePush, enablePush, usePushStore } from '@/lib/push';
import { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';
import { BellOff, BellRing } from 'lucide-react';
import { useState } from 'react';

export default function PushNotificationsSection({
    publicKey,
}: {
    publicKey: string;
}) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const status = usePushStore((state) => state.status);
    const [processing, setProcessing] = useState(false);
    const [failed, setFailed] = useState(false);

    const change = async (action: () => Promise<void>) => {
        setProcessing(true);
        setFailed(false);

        try {
            await action();
        } catch {
            setFailed(true);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <section>
            <h2 className="text-lg font-bold text-ink">
                {t('common.notifications')}
            </h2>
            <p
                role="status"
                className="mt-1 text-sm leading-6 text-ink-muted"
            >
                {t(`push.${status === 'loading' ? 'off' : status}`)}
            </p>
            {(status === 'off' || status === 'loading') && (
                <PrimaryButton
                    type="button"
                    disabled={processing || status === 'loading'}
                    onClick={() =>
                        void change(() => enablePush(auth.user.id, publicKey))
                    }
                    className="mt-6"
                >
                    <BellRing size={16} aria-hidden="true" />
                    {t('push.enable')}
                </PrimaryButton>
            )}
            {status === 'on' && (
                <SecondaryButton
                    disabled={processing}
                    onClick={() => void change(disablePush)}
                    className="mt-6 gap-2"
                >
                    <BellOff size={16} aria-hidden="true" />
                    {t('push.disable')}
                </SecondaryButton>
            )}
            {failed && (
                <p role="alert" className="mt-3 text-sm text-danger">
                    {t('push.failed')}
                </p>
            )}
        </section>
    );
}
