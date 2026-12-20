import { useState } from 'react';

interface UserAvatarProps {
    user: {
        name: string;
        avatar_url?: string | null;
    };
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const sizes = {
    sm: 'h-7 w-7',
    md: 'h-10 w-10',
    lg: 'h-16 w-16',
};

export default function UserAvatar({
    user,
    size = 'md',
    className = '',
}: UserAvatarProps) {
    const [imageFailed, setImageFailed] = useState(false);
    const initials = user.name.trim().charAt(0).toUpperCase();

    return (
        <span
            className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-[var(--border-color)] bg-[var(--bg-elevated)] font-mono font-bold leading-none text-[var(--text-primary)] ${sizes[size]} ${className}`}
        >
            {user.avatar_url && !imageFailed ? (
                <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="h-full w-full object-cover"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                initials
            )}
        </span>
    );
}
