import { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';

type TranslationReplacements = Record<string, string | number>;

export function useTranslation() {
    const { locale, translations } = usePage<PageProps>().props;

    const t = (key: string, replacements: TranslationReplacements = {}) => {
        const translated = key.split('.').reduce<unknown>((value, segment) => {
            if (typeof value !== 'object' || value === null) {
                return undefined;
            }

            return (value as Record<string, unknown>)[segment];
        }, translations);

        return Object.entries(replacements).reduce(
            (message, [name, value]) =>
                message.replaceAll(`:${name}`, String(value)),
            typeof translated === 'string' ? translated : key,
        );
    };

    /** Picks the plural form (_one, _few, _many, _other) for the current language. */
    const tCount = (key: string, count: number) =>
        t(`${key}_${new Intl.PluralRules(locale).select(count)}`, { count });

    const formatDate = (value: string) => {
        const date = value.includes('T')
            ? new Date(value)
            : new Date(`${value}T00:00:00`);

        return new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }).format(date);
    };

    const formatDateTime = (value: string) =>
        new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        }).format(new Date(value));

    return { locale, t, tCount, formatDate, formatDateTime };
}
