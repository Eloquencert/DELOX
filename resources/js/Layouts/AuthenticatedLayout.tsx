import ApplicationLogo from '@/Components/ApplicationLogo';
import CreateProjectModal from '@/Components/CreateProjectModal';
import CommandPalette from '@/Components/CommandPalette';
import Dropdown from '@/Components/Dropdown';
import LocaleSwitcher from '@/Components/LocaleSwitcher';
import NotificationBell from '@/Components/NotificationBell';
import ThemeToggle from '@/Components/ThemeToggle';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import {
    AppNotification,
    ProjectBoard,
    Workspace,
    WorkspaceOption,
} from '@/types/delox';
import { Link, usePage, usePoll } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronRight,
    Menu,
    Plus,
    UserRound,
    X,
} from 'lucide-react';
import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';

type ShellPageProps = PageProps<{
    workspaces?: Workspace[];
    currentWorkspace?: Workspace | null;
    workspace?: Pick<Workspace, 'id' | 'name' | 'slug'>;
    project?: ProjectBoard;
    canManageProjects?: boolean;
    notifications: AppNotification[];
    unreadNotificationsCount: number;
}>;

export default function AuthenticatedLayout({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const page = usePage<ShellPageProps>();
    const { t } = useTranslation();
    const isProfilePage = page.component === 'Profile/Edit';
    usePoll(30_000, {
        only: ['notifications', 'unreadNotificationsCount'],
    });
    const { auth } = page.props;
    const user = auth.user;
    const [showingNavigationDropdown, setShowingNavigationDropdown] =
        useState(false);
    const [createProjectOpen, setCreateProjectOpen] = useState(false);
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [realtimeConnected, setRealtimeConnected] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<
        'connected' | 'reconnecting' | 'offline'
    >('offline');

    const currentWorkspace =
        page.props.currentWorkspace ??
        page.props.workspace ??
        auth.workspaces.find(
            (workspace: WorkspaceOption) =>
                workspace.id === page.props.project?.workspace_id,
        ) ??
        auth.workspaces[0] ??
        null;
    const currentWorkspaceOption = currentWorkspace
        ? auth.workspaces.find(
              (workspace: WorkspaceOption) =>
                  workspace.id === currentWorkspace.id,
          )
        : null;
    const canManageProjects =
        page.props.canManageProjects ??
        ['owner', 'admin'].includes(currentWorkspaceOption?.pivot?.role ?? '');

    const openCreateProjectModal = () => {
        setShowingNavigationDropdown(false);
        setCreateProjectOpen(true);
    };

    useEffect(() => {
        const connection = window.Echo?.connector.pusher.connection;

        if (!connection) {
            return;
        }

        const updateConnection = () => {
            const connected = connection.state === 'connected';
            setRealtimeConnected(connected);
            setConnectionStatus(
                connected
                    ? 'connected'
                    : connection.state === 'disconnected'
                      ? 'offline'
                      : 'reconnecting',
            );
        };

        connection.bind('state_change', updateConnection);
        updateConnection();

        return () => {
            connection.unbind('state_change', updateConnection);
        };
    }, []);

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setCommandPaletteOpen((open) => !open);
            }
        };

        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, []);

    const initials = user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.slice(0, 1))
        .join('')
        .toUpperCase();

    return (
        <div className="min-h-[100dvh] bg-canvas text-ink-body">
            <nav className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                        <Link
                            href={route('dashboard')}
                            aria-label="delox workspace"
                            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                        >
                            <ApplicationLogo className="h-8 w-24 sm:h-10 sm:w-32" />
                        </Link>

                        {!isProfilePage && (
                            <>
                                <div className="hidden h-7 w-px bg-border sm:block" />
                                <Dropdown>
                            <Dropdown.Trigger>
                                <button
                                    type="button"
                                    className="inline-flex max-w-[40vw] items-center gap-2 rounded-xl border border-transparent px-2 py-2 text-sm font-semibold text-ink-body transition hover:border-sand/50 hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:max-w-52 sm:px-3"
                                    aria-label={t('common.switch_workspace')}
                                >
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-sand/40 text-[10px] font-bold text-[#5a3626]">
                                        {currentWorkspace?.name
                                            .slice(0, 1)
                                            .toUpperCase() ?? 'D'}
                                    </span>
                                    <span className="truncate">
                                        {currentWorkspace?.name ?? 'Workspace'}
                                    </span>
                                    <ChevronDown
                                        size={15}
                                        className="shrink-0 text-ink-muted"
                                        aria-hidden="true"
                                    />
                                </button>
                            </Dropdown.Trigger>
                            <Dropdown.Content
                                width="48"
                                contentClasses="bg-surface py-1"
                            >
                                <p className="px-4 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                                    {t('common.your_workspaces')}
                                </p>
                                {auth.workspaces.map((workspace) => (
                                    <Dropdown.Link
                                        key={workspace.id}
                                        href={route('workspaces.show', {
                                            workspace: workspace.id,
                                        })}
                                        className="flex items-center gap-2.5"
                                    >
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-sand/30 text-[10px] font-bold text-[#5a3626]">
                                            {workspace.name
                                                .slice(0, 1)
                                                .toUpperCase()}
                                        </span>
                                        <span className="truncate">
                                            {workspace.name}
                                        </span>
                                    </Dropdown.Link>
                                ))}
                                <div className="my-1 border-t border-border" />
                                <Dropdown.Link href={route('dashboard')}>
                                    {t('common.manage_workspaces')}
                                </Dropdown.Link>
                            </Dropdown.Content>
                                </Dropdown>
                            </>
                        )}

                        {page.props.project && (
                            <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                                <ChevronRight
                                    size={14}
                                    className="shrink-0 text-ink-muted/60"
                                    aria-hidden="true"
                                />
                                <span className="max-w-48 truncate font-semibold text-ink">
                                    {page.props.project.name}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="hidden shrink-0 items-center gap-3 sm:flex">
                        {!isProfilePage && (
                            <>
                                <span
                                    className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted"
                                    aria-live="polite"
                                >
                                    <span
                                        className={`size-2 rounded-full ${
                                            realtimeConnected
                                                ? 'animate-pulse bg-sage'
                                                : 'bg-sand'
                                        }`}
                                    />
                                    {realtimeConnected
                                        ? 'Connected'
                                        : connectionStatus === 'reconnecting'
                                          ? 'Reconnecting'
                                          : 'Offline'}
                                </span>
                                {canManageProjects && (
                                    <button
                                        type="button"
                                        onClick={openCreateProjectModal}
                                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-accent-text transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2"
                                    >
                                        <Plus size={16} aria-hidden="true" />
                                        {t('common.new_project')}
                                    </button>
                                )}
                            </>
                        )}
                        <Dropdown>
                            <Dropdown.Trigger>
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-xl p-1.5 pr-2.5 transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                    aria-label={t('common.open_account_menu')}
                                >
                                    <span className="flex size-8 items-center justify-center rounded-full bg-sand/60 text-xs font-bold text-ink">
                                        {initials || <UserRound size={15} />}
                                    </span>
                                    <span className="max-w-28 truncate text-sm font-medium text-ink-body">
                                        {user.name}
                                    </span>
                                    <ChevronDown
                                        size={14}
                                        className="text-ink-muted"
                                        aria-hidden="true"
                                    />
                                </button>
                            </Dropdown.Trigger>
                            <Dropdown.Content contentClasses="bg-surface py-1">
                                <Dropdown.Link href={route('profile.edit')}>
                                    {t('common.profile_settings')}
                                </Dropdown.Link>
                                <Dropdown.Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                >
                                    {t('common.sign_out')}
                                </Dropdown.Link>
                            </Dropdown.Content>
                        </Dropdown>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setShowingNavigationDropdown((previous) => !previous)
                        }
                        className="inline-flex items-center justify-center rounded-xl p-2 text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:hidden"
                        aria-label={
                            showingNavigationDropdown
                                ? t('common.close_navigation')
                                : t('common.open_navigation')
                        }
                        aria-expanded={showingNavigationDropdown}
                    >
                        {showingNavigationDropdown ? (
                            <X size={20} aria-hidden="true" />
                        ) : (
                            <Menu size={20} aria-hidden="true" />
                        )}
                    </button>

                    <div className="hidden items-center gap-1 sm:flex">
                        <LocaleSwitcher />
                        <ThemeToggle />
                        <NotificationBell />
                    </div>
                </div>

                {showingNavigationDropdown && (
                    <div className="border-t border-border bg-surface px-4 py-4 sm:hidden">
                        <div className="grid gap-1">
                            {!isProfilePage && <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="flex w-full max-w-[calc(100vw-32px)] items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-sm font-semibold text-ink-body"
                                        aria-label={t(
                                            'common.switch_workspace',
                                        )}
                                    >
                                        <span className="truncate">
                                            {currentWorkspace?.name ??
                                                t('common.your_workspace')}
                                        </span>
                                        <ChevronDown
                                            size={15}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </Dropdown.Trigger>
                                <Dropdown.Content
                                    align="left"
                                    width="48"
                                    contentClasses="bg-surface py-1"
                                >
                                    {auth.workspaces.map((workspace) => (
                                        <Dropdown.Link
                                            key={workspace.id}
                                            href={route('workspaces.show', {
                                                workspace: workspace.id,
                                            })}
                                        >
                                            {workspace.name}
                                        </Dropdown.Link>
                                    ))}
                                </Dropdown.Content>
                            </Dropdown>}
                            <Link
                                href={route('dashboard')}
                                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-body hover:bg-sage/15"
                            >
                                {t('common.overview')}
                            </Link>
                            {canManageProjects && <button
                                type="button"
                                onClick={openCreateProjectModal}
                                className="rounded-xl px-3 py-2.5 text-start text-sm font-medium text-ink-body hover:bg-sage/15"
                            >
                                {t('common.new_project')}
                            </button>}
                            <Link
                                href={route('profile.edit')}
                                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-body hover:bg-sand/15"
                            >
                                {t('common.profile_settings')}
                            </Link>
                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="rounded-xl px-3 py-2.5 text-start text-sm font-medium text-ink-muted hover:bg-sand/15 hover:text-ink-body"
                            >
                                {t('common.sign_out')}
                            </Link>
                            <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
                                <LocaleSwitcher />
                                <ThemeToggle />
                                <NotificationBell />
                            </div>
                        </div>
                    </div>
                )}
            </nav>

            {header && (
                <header className="border-b border-border bg-surface/70">
                    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
                        {header}
                    </div>
                </header>
            )}

            {children}

            <CreateProjectModal
                workspace={currentWorkspace}
                show={createProjectOpen}
                onClose={() => setCreateProjectOpen(false)}
            />
            <CommandPalette
                open={commandPaletteOpen}
                onClose={() => setCommandPaletteOpen(false)}
                onCreateProject={openCreateProjectModal}
            />
        </div>
    );
}
