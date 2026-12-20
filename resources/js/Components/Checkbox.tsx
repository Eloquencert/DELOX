import { InputHTMLAttributes } from 'react';

export default function Checkbox({
    className = '',
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-border-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ' +
                className
            }
        />
    );
}
