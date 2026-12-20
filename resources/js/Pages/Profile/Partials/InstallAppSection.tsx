import PrimaryButton from '@/Components/PrimaryButton';
import { useTranslation } from '@/lib/i18n';
import { useInstallApp } from '@/lib/pwa';
import { Download } from 'lucide-react';

export default function InstallAppSection() {
    const { t } = useTranslation();
    const { status, install } = useInstallApp();

    return (
        <section>
            <h2 className="text-lg font-bold text-ink">
                {t('pwa.heading')}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-muted">
                {t(`pwa.${status}`)}
            </p>
            {status === 'available' && (
                <PrimaryButton
                    type="button"
                    onClick={() => void install()}
                    className="mt-6"
                >
                    <Download size={16} aria-hidden="true" />
                    {t('pwa.install')}
                </PrimaryButton>
            )}
        </section>
    );
}
