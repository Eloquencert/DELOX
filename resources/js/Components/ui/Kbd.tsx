import { PropsWithChildren } from 'react';

export default function Kbd({
    children,
    className = '',
}: PropsWithChildren<{ className?: string }>) {
    return (
        <kbd
            className={`inline-flex h-6 min-w-6 shrink-0 items-center justify-center border border-border bg-surface-subtle px-1.5 text-[11px] font-semibold leading-none text-ink-body ${className}`}
        >
            {children}
        </kbd>
    );
}
