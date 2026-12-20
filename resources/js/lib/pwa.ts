import { create } from 'zustand';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type InstallStatus = 'installed' | 'available' | 'ios' | 'manual';

interface InstallState {
    installed: boolean;
    promptEvent: BeforeInstallPromptEvent | null;
}

export const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPadOS introduces itself as a Mac, but no Mac has a touch screen. */
export const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

const useInstallStore = create<InstallState>(() => ({
    installed: isStandalone,
    promptEvent: null,
}));

let registration: Promise<ServiceWorkerRegistration | null> =
    Promise.resolve(null);

export const serviceWorkerRegistration = () => registration;

/** Must run before the first render: the browser offers installation only once. */
export function setUpPwa(): void {
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        useInstallStore.setState({
            promptEvent: event as BeforeInstallPromptEvent,
        });
    });
    window.addEventListener('appinstalled', () =>
        useInstallStore.setState({ installed: true, promptEvent: null }),
    );

    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
        registration = navigator.serviceWorker
            .register('/sw.js')
            .catch(() => null);
    }
}

export function useInstallApp(): {
    status: InstallStatus;
    install: () => Promise<void>;
} {
    const { installed, promptEvent } = useInstallStore();

    const install = async () => {
        if (!promptEvent) {
            return;
        }

        await promptEvent.prompt();
        await promptEvent.userChoice;
        useInstallStore.setState({ promptEvent: null });
    };

    if (installed) {
        return { status: 'installed', install };
    }

    if (promptEvent) {
        return { status: 'available', install };
    }

    return { status: isIos ? 'ios' : 'manual', install };
}
