import Modal from '@/Components/Modal';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import { router, usePage } from '@inertiajs/react';
import {
    FolderKanban,
    Languages,
    Moon,
    Plus,
    Search,
    Settings,
    Sun,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface CommandPaletteProps {
    open: boolean;
    onClose: () => void;
    onCreateProject: () => void;
}

export default function CommandPalette({
    open,
    onClose,
    onCreateProject,
}: CommandPaletteProps) {
    const { t, locale } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);

    useEffect(() => {
        if (!open) {
            setQuery('');
            setSelectedIndex(0);
        }
    }, [open]);

    const actions = useMemo(
        () => [
            {
                id: 'new-task',
                label: t('board.create_task'),
                icon: Plus,
                run: () => {
                    onClose();
                    window.dispatchEvent(new CustomEvent('delox:create-task'));
                },
            },
            {
                id: 'new-project',
                label: t('common.new_project'),
                icon: Plus,
                run: () => {
                    onClose();
                    onCreateProject();
                },
            },
            ...auth.workspaces.map((workspace) => ({
                id: `workspace-${workspace.id}`,
                label: workspace.name,
                icon: FolderKanban,
                run: () => {
                    onClose();
                    router.visit(
                        route('workspaces.show', { workspace: workspace.id }),
                    );
                },
            })),
            {
                id: 'profile',
                label: t('common.profile_settings'),
                icon: Settings,
                run: () => {
                    onClose();
                    router.visit(route('profile.edit'));
                },
            },
            {
                id: 'theme',
                label:
                    document.documentElement.classList.contains('dark')
                        ? t('preferences.light_theme')
                        : t('preferences.dark_theme'),
                icon: document.documentElement.classList.contains('dark')
                    ? Sun
                    : Moon,
                run: () => {
                    onClose();
                    const toggle = document.querySelector<HTMLButtonElement>(
                        '[data-theme-toggle]',
                    );

                    if (toggle) {
                        const rect = toggle.getBoundingClientRect();
                        toggle.dispatchEvent(
                            new MouseEvent('click', {
                                bubbles: true,
                                clientX: rect.left + rect.width / 2,
                                clientY: rect.top + rect.height / 2,
                            }),
                        );
                    }
                },
            },
            {
                id: 'language',
                label: locale === 'en' ? 'Українська / UK' : 'English / EN',
                icon: Languages,
                run: () => {
                    onClose();
                    router.patch(
                        route('locale.update'),
                        { locale: locale === 'en' ? 'uk' : 'en' },
                        { preserveScroll: true },
                    );
                },
            },
        ],
        [auth.workspaces, locale, onClose, onCreateProject, t],
    );

    const filteredActions = actions.filter((action) =>
        action.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
    );

    const moveSelection = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setSelectedIndex((index) =>
                Math.min(index + 1, filteredActions.length - 1),
            );
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setSelectedIndex((index) => Math.max(index - 1, 0));
        } else if (event.key === 'Enter' && filteredActions[selectedIndex]) {
            event.preventDefault();
            filteredActions[selectedIndex].run();
        }
    };

    if (!open) {
        return null;
    }

    return (
        <Modal show={open} onClose={onClose} maxWidth="lg">
            <div className="p-3">
                <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-subtle px-3">
                    <Search size={18} className="text-ink-muted" aria-hidden="true" />
                    <input
                        autoFocus
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setSelectedIndex(0);
                        }}
                        onKeyDown={moveSelection}
                        placeholder={t('common.search_actions')}
                        className="w-full border-0 bg-transparent py-3 text-sm text-ink-body focus:ring-0"
                    />
                </div>
                <div className="mt-2 max-h-80 overflow-y-auto">
                    {filteredActions.map((action, index) => {
                        const Icon = action.icon;

                        return (
                            <button
                                key={action.id}
                                type="button"
                                onClick={action.run}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-medium text-ink-body hover:bg-surface-subtle focus:outline-none ${index === selectedIndex ? 'bg-surface-subtle' : ''}`}
                            >
                                <Icon size={17} className="text-ink-muted" aria-hidden="true" />
                                <span>{action.label}</span>
                            </button>
                        );
                    })}
                    {filteredActions.length === 0 && (
                        <p className="px-3 py-8 text-center text-sm text-ink-muted">
                            {t('common.no_actions_found')}
                        </p>
                    )}
                </div>
            </div>
        </Modal>
    );
}
