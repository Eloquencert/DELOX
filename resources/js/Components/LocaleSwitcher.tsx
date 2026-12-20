import { useTranslation } from '@/lib/i18n';
import { router } from '@inertiajs/react';

export default function LocaleSwitcher() {
    const { locale, t } = useTranslation();

    const changeLocale = (nextLocale: 'en' | 'uk') => {
        if (nextLocale === locale) {
            return;
        }

        router.patch(
            route('locale.update'),
            { locale: nextLocale },
            {
                preserveScroll: true,
                onSuccess: () => {
                    document.documentElement.lang =
                        nextLocale === 'uk' ? 'uk' : 'en';
                },
            },
        );
    };

    return (
        <div
            role="group"
            className="inline-flex h-10 items-center rounded-xl border border-border bg-surface p-1"
            aria-label={t('preferences.language')}
        >
            {(['en', 'uk'] as const).map((option) => (
                <button
                    key={option}
                    type="button"
                    onClick={() => changeLocale(option)}
                    aria-pressed={locale === option}
                    className={`h-full w-8 rounded-lg text-xs font-bold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                        locale === option
                            ? 'bg-accent-primary text-accent-text'
                            : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                    }`}
                >
                    {option}
                </button>
            ))}
        </div>
    );
}
