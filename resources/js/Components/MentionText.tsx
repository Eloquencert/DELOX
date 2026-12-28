import { splitMentions } from '@/lib/mentions';
import { User } from '@/types/delox';

interface MentionTextProps {
    text: string;
    members: Pick<User, 'name'>[];
}

export default function MentionText({ text, members }: MentionTextProps) {
    return (
        <>
            {splitMentions(text, members).map((part, index) =>
                index % 2 === 1 ? (
                    <strong
                        key={index}
                        className="font-semibold underline decoration-2 underline-offset-2"
                    >
                        {part}
                    </strong>
                ) : (
                    part
                ),
            )}
        </>
    );
}
