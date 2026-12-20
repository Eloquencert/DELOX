import { create } from 'zustand';

export interface Toast {
    id: string;
    message: string;
    kind: 'success' | 'notification' | 'offline';
    onOpen?: () => void;
}

interface ToastState {
    toasts: Toast[];
    show: (toast: Omit<Toast, 'id'> & { id?: string }) => void;
    dismiss: (id: string) => void;
}

const visibleToasts = 3;

export const useToastStore = create<ToastState>((set) => ({
    toasts: [],

    show: ({ id = crypto.randomUUID?.() ?? String(Date.now()), ...toast }) =>
        set((state) => ({
            toasts: [
                ...state.toasts.filter((existing) => existing.id !== id),
                { id, ...toast },
            ].slice(-visibleToasts),
        })),

    dismiss: (id) =>
        set((state) => ({
            toasts: state.toasts.filter((toast) => toast.id !== id),
        })),
}));
