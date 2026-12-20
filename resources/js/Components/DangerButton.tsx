import { ButtonHTMLAttributes } from 'react';

export default function DangerButton({
    className = '',
    subtle = false,
    disabled,
    children,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { subtle?: boolean }) {
    return (
        <button
            {...props}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50 ${
                subtle
                    ? 'border-danger text-danger hover:bg-danger hover:text-danger-text'
                    : 'border-transparent bg-danger text-danger-text hover:opacity-90'
            } ${className}`}
            disabled={disabled}
        >
            {children}
        </button>
    );
}
