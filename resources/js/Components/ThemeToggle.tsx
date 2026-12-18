import { useTranslation } from '@/lib/i18n';
import { toggleThemeWithWipe } from '@/utils/themeTransition';
import { MorphIcon } from 'morphicons/react';
import { Moon, Sun } from 'lucide';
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

    const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
        const targetTheme = theme === 'dark' ? 'light' : 'dark';
        void toggleThemeWithWipe(event, () => {
            setTheme(targetTheme);
        });
    };

    return (
        <>
            <button
                type="button"
                data-theme-toggle
                onClick={toggleTheme}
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
                className="inline-flex size-10 items-center justify-center rounded-xl text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
                <MorphIcon
                    icon={theme === 'dark' ? Sun : Moon}
                    size={18}
                    color="currentColor"
                    strokeWidth={2}
                    absoluteStrokeWidth
                    reducedMotion="user"
                />
            </button>
        </>
    );
}
