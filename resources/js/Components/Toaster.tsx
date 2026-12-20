import { useTranslation } from '@/lib/i18n';
import { Toast, useToastStore } from '@/stores/useToastStore';
import { BellRing, Check, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const visibleForMs = 6000;

const icons = {
    success: Check,
    notification: BellRing,
    offline: WifiOff,
} as const;

function ToastItem({ toast }: { toast: Toast }) {
    const { t } = useTranslation();
    const dismiss = useToastStore((state) => state.dismiss);
    const [paused, setPaused] = useState(false);
    const Icon = icons[toast.kind];

    useEffect(() => {
        if (paused) {
            return;
        }

        const timer = window.setTimeout(() => dismiss(toast.id), visibleForMs);

        return () => window.clearTimeout(timer);
    }, [dismiss, paused, toast.id]);

    const content = (
        <>
            <span className="flex size-8 shrink-0 items-center justify-center bg-highlight text-highlight-text">
                <Icon size={16} aria-hidden="true" />
            </span>
            <span className="line-clamp-3 min-w-0 break-words text-sm leading-5 text-ink-body">
                {toast.message}
            </span>
        </>
    );

    return (
        <li
            className="pointer-events-auto flex animate-[toast-in_180ms_ease-out] items-start gap-1 border border-border bg-surface p-2 shadow-xl"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            {toast.onOpen ? (
                <button
                    type="button"
                    onClick={() => {
                        dismiss(toast.id);
                        toast.onOpen?.();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 p-1 text-start hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                    {content}
                </button>
            ) : (
                <div className="flex min-w-0 flex-1 items-center gap-3 p-1">
                    {content}
                </div>
            )}
            <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label={t('common.dismiss')}
                className="flex size-8 shrink-0 items-center justify-center text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
                <X size={15} aria-hidden="true" />
            </button>
        </li>
    );
}

export default function Toaster() {
    const toasts = useToastStore((state) => state.toasts);

    return (
        <ul
            aria-live="polite"
            className="pointer-events-none fixed inset-x-4 top-20 z-[90] flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:top-auto sm:w-96"
        >
            {toasts.map((toast) => (
                <ToastItem key={toast.id} toast={toast} />
            ))}
        </ul>
    );
}
