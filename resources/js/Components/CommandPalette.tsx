import Modal from '@/Components/Modal';
import Kbd from '@/Components/ui/Kbd';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import { router, usePage } from '@inertiajs/react';
import {
    FolderKanban,
    Keyboard,
    Languages,
    ListTodo,
    LucideIcon,
    Moon,
    Plus,
    Search,
    Settings,
    Sun,
} from 'lucide-react';
import { KeyboardEvent, useEffect, useRef, useState } from 'react';

interface CommandPaletteProps {
    open: boolean;
    canCreateProject: boolean;
    canCreateTask: boolean;
    onClose: () => void;
    onCreateProject: () => void;
    onShowShortcuts: () => void;
}

interface PaletteAction {
    id: string;
    label: string;
    icon: LucideIcon;
    shortcut?: string;
    run: () => void;
}

export default function CommandPalette({
    open,
    canCreateProject,
    canCreateTask,
    onClose,
    onCreateProject,
    onShowShortcuts,
}: CommandPaletteProps) {
    const { t, locale } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) {
            setQuery('');
            setSelectedIndex(0);
        }
    }, [open]);

    useEffect(() => {
        selectedRef.current?.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex]);

    if (!open) {
        return null;
    }

    const isDark = document.documentElement.classList.contains('dark');

    const toggleTheme = () => {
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
    };

    const actions: PaletteAction[] = [
        ...(canCreateTask
            ? [
                  {
                      id: 'new-task',
                      label: t('board.create_task'),
                      icon: Plus,
                      shortcut: 'C',
                      run: () => {
                          window.dispatchEvent(
                              new CustomEvent('delox:create-task'),
                          );
                      },
                  },
              ]
            : []),
        ...(canCreateProject
            ? [
                  {
                      id: 'new-project',
                      label: t('common.new_project'),
                      icon: Plus,
                      run: onCreateProject,
                  },
              ]
            : []),
        {
            id: 'my-tasks',
            label: t('common.my_tasks'),
            icon: ListTodo,
            run: () => router.visit(route('my-tasks')),
        },
        ...auth.workspaces.map((workspace) => ({
            id: `workspace-${workspace.id}`,
            label: workspace.name,
            icon: FolderKanban,
            run: () =>
                router.visit(
                    route('workspaces.show', { workspace: workspace.id }),
                ),
        })),
        {
            id: 'profile',
            label: t('common.profile_settings'),
            icon: Settings,
            run: () => router.visit(route('profile.edit')),
        },
        {
            id: 'shortcuts',
            label: t('shortcuts.title'),
            icon: Keyboard,
            shortcut: '?',
            run: onShowShortcuts,
        },
        {
            id: 'theme',
            label: isDark
                ? t('preferences.light_theme')
                : t('preferences.dark_theme'),
            icon: isDark ? Sun : Moon,
            run: toggleTheme,
        },
        {
            id: 'language',
            label: locale === 'en' ? 'Українська / UK' : 'English / EN',
            icon: Languages,
            run: () =>
                router.patch(
                    route('locale.update'),
                    { locale: locale === 'en' ? 'uk' : 'en' },
                    { preserveScroll: true },
                ),
        },
    ];

    const filteredActions = actions.filter((action) =>
        action.label
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
    );

    const runAction = (action: PaletteAction) => {
        onClose();
        action.run();
    };

    const moveSelection = (event: KeyboardEvent<HTMLInputElement>) => {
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
            runAction(filteredActions[selectedIndex]);
        }
    };

    return (
        <Modal show onClose={onClose} maxWidth="lg">
            <div className="flex items-center gap-3 border-b border-border px-4">
                <Search
                    size={18}
                    className="shrink-0 text-ink-muted"
                    aria-hidden="true"
                />
                <input
                    autoFocus
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setSelectedIndex(0);
                    }}
                    onKeyDown={moveSelection}
                    placeholder={t('common.search_actions')}
                    aria-label={t('common.search_actions')}
                    className="h-14 w-full border-0 bg-transparent px-0 text-sm text-ink-body placeholder:text-ink-muted focus:outline-none focus:ring-0"
                />
                <Kbd>Esc</Kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
                {filteredActions.map((action, index) => {
                    const Icon = action.icon;
                    const selected = index === selectedIndex;

                    return (
                        <button
                            key={action.id}
                            ref={selected ? selectedRef : undefined}
                            type="button"
                            onClick={() => runAction(action)}
                            onMouseMove={() => setSelectedIndex(index)}
                            className={`flex w-full items-center gap-3 px-3 py-2.5 text-start text-sm font-medium text-ink-body focus:outline-none ${selected ? 'bg-surface-subtle' : ''}`}
                        >
                            <Icon
                                size={17}
                                className="shrink-0 text-ink-muted"
                                aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate">
                                {action.label}
                            </span>
                            {action.shortcut && <Kbd>{action.shortcut}</Kbd>}
                        </button>
                    );
                })}
                {filteredActions.length === 0 && (
                    <p className="px-3 py-8 text-center text-sm text-ink-muted">
                        {t('common.no_actions_found')}
                    </p>
                )}
            </div>
        </Modal>
    );
}
