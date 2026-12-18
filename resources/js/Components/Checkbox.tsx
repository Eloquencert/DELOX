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
                'rounded border-border-subtle text-sage shadow-sm focus:ring-accent-primary/40 ' +
                className
            }
        />
    );
}
