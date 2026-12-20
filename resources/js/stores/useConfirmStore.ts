import { create } from 'zustand';

interface ConfirmRequest {
    title: string;
    message: string;
    confirmLabel: string;
}

interface ConfirmState {
    request: ConfirmRequest | null;
    resolve: ((confirmed: boolean) => void) | null;
    answer: (confirmed: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
    request: null,
    resolve: null,
    answer: (confirmed) => {
        get().resolve?.(confirmed);
        set({ request: null, resolve: null });
    },
}));

/** Shows the in-app confirmation dialog and resolves with the user's choice. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
    useConfirmStore.getState().resolve?.(false);

    return new Promise((resolve) => {
        useConfirmStore.setState({ request, resolve });
    });
}
