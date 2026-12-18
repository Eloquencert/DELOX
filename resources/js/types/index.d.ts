import type { User } from './delox';

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User & { avatar_url?: string | null };
        workspaces: WorkspaceOption[];
    };
    locale: 'en' | 'uk';
    translations: Record<string, unknown>;
    flash: {
        success?: string;
    };
};
