import { useTranslation } from '@/lib/i18n';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
    const savedTheme = window.localStorage.getItem('theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
}

export default function ThemeToggle() {
    const { t } = useTranslation();
    const [theme, setTheme] = useState<Theme>(getInitialTheme);

    useEffect(() => {
        const isDark = theme === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.dataset.theme = theme;
        window.localStorage.setItem('theme', theme);
    }, [theme]);

    return (
        <button
            type="button"
            onClick={() =>
                setTheme((currentTheme) =>
                    currentTheme === 'dark' ? 'light' : 'dark',
                )
            }
            aria-label={
                theme === 'dark'
                    ? t('preferences.light_theme')
                    : t('preferences.dark_theme')
            }
            title={
                theme === 'dark'
                    ? t('preferences.light_theme')
                    : t('preferences.dark_theme')
            }
            className="inline-flex size-10 items-center justify-center rounded-xl text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
            {theme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
            ) : (
                <Moon size={18} aria-hidden="true" />
            )}
        </button>
    );
}
