import '../css/app.css';
import './bootstrap';

import { applyTheme, getInitialTheme } from '@/lib/theme';
import { syncPush } from '@/lib/push';
import { setUpPwa } from '@/lib/pwa';
import { PageProps } from '@/types';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const appName = import.meta.env.VITE_APP_NAME || 'delox';

applyTheme(getInitialTheme());
setUpPwa();

/** The offline page has no server behind it, so it reads the language from here. */
router.on('navigate', (event) => {
    const { auth, locale } = event.detail.page.props as Partial<PageProps>;

    if (locale) {
        window.localStorage.setItem('locale', locale);
    }

    syncPush(auth?.user?.id ?? null).catch(() => undefined);
});

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: 'var(--accent-highlight)',
    },
});
