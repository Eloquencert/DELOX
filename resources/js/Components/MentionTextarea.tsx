import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import {
    findMentionQuery,
    MentionableUser,
    matchMembers,
} from '@/lib/mentions';
import { PageProps } from '@/types';
import { usePage } from '@inertiajs/react';
import {
    forwardRef,
    KeyboardEvent,
    TextareaHTMLAttributes,
    useId,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';

interface MentionTextareaProps
    extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
    value: string;
    members: MentionableUser[];
    onValueChange: (value: string) => void;
    wrapperClassName?: string;
}

/** A textarea that suggests workspace members after an @. */
export default forwardRef<HTMLTextAreaElement, MentionTextareaProps>(
    function MentionTextarea(
        {
            value,
            members,
            onValueChange,
            onKeyDown,
            wrapperClassName = '',
            ...props
        },
        ref,
    ) {
        const { t } = useTranslation();
        const { auth } = usePage<PageProps>().props;
        const listId = useId();
        const textareaRef = useRef<HTMLTextAreaElement>(null);
        const [mention, setMention] = useState<{
            start: number;
            query: string;
        } | null>(null);
        const [selectedIndex, setSelectedIndex] = useState(0);

        useImperativeHandle(ref, () => textareaRef.current!);

        const suggestions = mention
            ? matchMembers(
                  members.filter((member) => member.id !== auth.user.id),
                  mention.query,
              )
            : [];
        const open = suggestions.length > 0;

        const updateMention = (textarea: HTMLTextAreaElement) => {
            const next =
                textarea.selectionStart === textarea.selectionEnd
                    ? findMentionQuery(textarea.value, textarea.selectionStart)
                    : null;

            if (
                next?.start !== mention?.start ||
                next?.query !== mention?.query
            ) {
                setMention(next);
                setSelectedIndex(0);
            }
        };

        const insertMention = (member: MentionableUser) => {
            const textarea = textareaRef.current;

            if (!mention || !textarea) {
                return;
            }

            const before = `${value.slice(0, mention.start)}@${member.name} `;
            const after = value
                .slice(mention.start + 1 + mention.query.length)
                .replace(/^ /, '');

            onValueChange(before + after);
            setMention(null);
            window.requestAnimationFrame(() => {
                textarea.focus();
                textarea.setSelectionRange(before.length, before.length);
            });
        };

        const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (!open || event.nativeEvent.isComposing) {
                onKeyDown?.(event);

                return;
            }

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setSelectedIndex(
                    (index) =>
                        (index + step + suggestions.length) %
                        suggestions.length,
                );
            } else if (event.key === 'Enter' || event.key === 'Tab') {
                event.preventDefault();
                insertMention(suggestions[selectedIndex] ?? suggestions[0]);
            } else if (event.key === 'Escape') {
                // Closes only the list, not the panel around the field.
                event.stopPropagation();
                setMention(null);
            } else {
                onKeyDown?.(event);
            }
        };

        return (
            <div className={`relative ${wrapperClassName}`}>
                {open && (
                    <ul
                        id={listId}
                        role="listbox"
                        aria-label={t('mentions.suggestions')}
                        className="absolute inset-x-0 bottom-full z-10 mb-1 max-h-56 overflow-y-auto border border-border bg-surface py-1 shadow-lg"
                    >
                        {suggestions.map((member, index) => (
                            <li
                                key={member.id}
                                id={`${listId}-${member.id}`}
                                role="option"
                                aria-selected={index === selectedIndex}
                                onMouseDown={(event) => {
                                    event.preventDefault();
                                    insertMention(member);
                                }}
                                onMouseMove={() => setSelectedIndex(index)}
                                className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm text-ink-body ${index === selectedIndex ? 'bg-surface-subtle' : ''}`}
                            >
                                <UserAvatar user={member} size="sm" />
                                <span className="truncate">{member.name}</span>
                            </li>
                        ))}
                    </ul>
                )}
                <textarea
                    {...props}
                    ref={textareaRef}
                    value={value}
                    aria-autocomplete="list"
                    aria-controls={open ? listId : undefined}
                    aria-activedescendant={
                        open
                            ? `${listId}-${suggestions[selectedIndex]?.id}`
                            : undefined
                    }
                    onChange={(event) => {
                        onValueChange(event.target.value);
                        updateMention(event.target);
                    }}
                    onClick={(event) => updateMention(event.currentTarget)}
                    onBlur={() => setMention(null)}
                    onKeyDown={handleKeyDown}
                />
            </div>
        );
    },
);
