import { isIos, isStandalone, serviceWorkerRegistration } from '@/lib/pwa';
import { create } from 'zustand';

type PushStatus = 'loading' | 'unsupported' | 'ios' | 'denied' | 'off' | 'on';

interface PushState {
    status: PushStatus;
    /** Sent along with the sign-out request, so the next person gets no one else's notifications. */
    endpoint: string | null;
}

/** Remembers whose notifications this browser receives, because several people may share it. */
const OWNER_KEY = 'push_owner';

export const usePushStore = create<PushState>(() => ({
    status: 'loading',
    endpoint: null,
}));

let syncedUserId: number | null = null;

async function readyRegistration(): Promise<ServiceWorkerRegistration | null> {
    const supported =
        'PushManager' in window &&
        'Notification' in window &&
        (await serviceWorkerRegistration()) !== null;

    return supported ? navigator.serviceWorker.ready : null;
}

async function saveSubscription(
    subscription: PushSubscription,
    userId: number,
): Promise<void> {
    const { endpoint, keys } = subscription.toJSON();

    await window.axios.post(route('push-subscriptions.store'), {
        endpoint,
        keys,
    });
    window.localStorage.setItem(OWNER_KEY, String(userId));
    usePushStore.setState({ status: 'on', endpoint });
}

const statusWithoutSubscription = (): PushStatus =>
    Notification.permission === 'denied' ? 'denied' : 'off';

/** Signing out removes the device from the server, so it is registered again after signing in. */
export async function syncPush(userId: number | null): Promise<void> {
    if (userId === syncedUserId) {
        return;
    }

    syncedUserId = userId;
    usePushStore.setState({ status: 'loading', endpoint: null });

    if (userId === null) {
        return;
    }

    const registration = await readyRegistration();

    if (!registration) {
        usePushStore.setState({
            status: isIos && !isStandalone ? 'ios' : 'unsupported',
        });

        return;
    }

    const subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
        usePushStore.setState({ status: statusWithoutSubscription() });

        return;
    }

    if (window.localStorage.getItem(OWNER_KEY) !== String(userId)) {
        await subscription.unsubscribe();
        usePushStore.setState({ status: statusWithoutSubscription() });

        return;
    }

    usePushStore.setState({ status: 'on', endpoint: subscription.endpoint });
    await saveSubscription(subscription, userId);
}

/** Safari only shows the permission prompt when it is requested first thing after a click. */
export async function enablePush(
    userId: number,
    publicKey: string,
): Promise<void> {
    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
        usePushStore.setState({ status: statusWithoutSubscription() });

        return;
    }

    const { pushManager } = await navigator.serviceWorker.ready;
    await (await pushManager.getSubscription())?.unsubscribe();

    await saveSubscription(
        await pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: publicKey,
        }),
        userId,
    );
}

export async function disablePush(): Promise<void> {
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription = await pushManager.getSubscription();

    if (subscription) {
        await window.axios.delete(route('push-subscriptions.destroy'), {
            data: { endpoint: subscription.endpoint },
        });
        await subscription.unsubscribe();
    }

    window.localStorage.removeItem(OWNER_KEY);
    usePushStore.setState({ status: 'off', endpoint: null });
}
