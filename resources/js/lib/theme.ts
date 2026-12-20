export type Theme = 'light' | 'dark';

/** Matches --bg-surface, so the phone's status bar continues the app header. */
const statusBarColors: Record<Theme, string> = {
    light: '#fcfcfd',
    dark: '#131316',
};

export function getInitialTheme(): Theme {
    const savedTheme = window.localStorage.getItem('theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
}

export function applyTheme(theme: Theme): void {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', statusBarColors[theme]);
}
