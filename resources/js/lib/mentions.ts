import { User } from '@/types/delox';

export type MentionableUser = Pick<User, 'id' | 'name' | 'avatar_url'>;

/** The unfinished mention right before the caret, or null when there is none. */
export function findMentionQuery(
    text: string,
    caret: number,
): { start: number; query: string } | null {
    const match = /(?:^|[^\p{L}\p{N}_])@([^\n@]{0,60})$/u.exec(
        text.slice(0, caret),
    );

    return match
        ? { start: caret - match[1].length - 1, query: match[1] }
        : null;
}

export function matchMembers(
    members: MentionableUser[],
    query: string,
): MentionableUser[] {
    const normalized = query.toLocaleLowerCase();

    return members
        .filter(({ name }) => {
            const lowerName = name.toLocaleLowerCase();

            return (
                lowerName.startsWith(normalized) ||
                lowerName.includes(` ${normalized}`)
            );
        })
        .slice(0, 6);
}

/** Splits text the way MentionFinder reads it on the server: odd parts are mentions. */
export function splitMentions(
    text: string,
    members: Pick<User, 'name'>[],
): string[] {
    if (!text.includes('@') || members.length === 0) {
        return [text];
    }

    const names = members
        .map(({ name }) => name)
        .sort((first, second) => second.length - first.length)
        .map((name) => name.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'))
        .join('|');

    return text.split(
        new RegExp(
            `(?<![\\p{L}\\p{N}_])(@(?:${names}))(?![\\p{L}\\p{N}_])`,
            'giu',
        ),
    );
}
