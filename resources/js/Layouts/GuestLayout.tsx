import ApplicationLogo from '@/Components/ApplicationLogo';
import LocaleSwitcher from '@/Components/LocaleSwitcher';
import ThemeToggle from '@/Components/ThemeToggle';
import { useTranslation } from '@/lib/i18n';
import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

export default function Guest({ children }: PropsWithChildren) {
    const { t } = useTranslation();

    return (
        <div className="delox-grid-texture relative flex min-h-[100dvh] items-center justify-center bg-canvas px-4 py-20 sm:py-8">
            <div className="absolute right-4 top-4 z-50 flex items-center gap-2 sm:right-6 sm:top-5">
                <LocaleSwitcher />
                <ThemeToggle />
            </div>
            <main className="relative w-full max-w-md">
                <Link href="/" className="mx-auto block w-fit">
                    <ApplicationLogo className="mx-auto h-16 w-40" />
                </Link>

                <div className="mt-6 w-full overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-8">
                    {children}
                </div>
                <p className="mt-6 text-center text-xs text-ink-muted">
                    {t('welcome.footer')}
                </p>
            </main>
        </div>
    );
}
