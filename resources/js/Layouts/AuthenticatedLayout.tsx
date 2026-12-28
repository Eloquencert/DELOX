import ApplicationLogo from '@/Components/ApplicationLogo';
import CommandPalette from '@/Components/CommandPalette';
import ConfirmDialog from '@/Components/ConfirmDialog';
import CreateProjectModal from '@/Components/CreateProjectModal';
import Dropdown from '@/Components/Dropdown';
import LocaleSwitcher from '@/Components/LocaleSwitcher';
import NotificationBell from '@/Components/NotificationBell';
import ShortcutsModal from '@/Components/ShortcutsModal';
import ThemeToggle from '@/Components/ThemeToggle';
import Toaster from '@/Components/Toaster';
import Kbd from '@/Components/ui/Kbd';
import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { useInstallApp } from '@/lib/pwa';
import { usePushStore } from '@/lib/push';
import { isDialogOpen, isMac, isTyping } from '@/lib/shortcuts';
import { useNotificationActions } from '@/lib/useNotificationActions';
import { useChatStore } from '@/stores/useChatStore';
import { useToastStore } from '@/stores/useToastStore';
import { PageProps } from '@/types';
import {
    AppNotification,
    ProjectBoard,
    Workspace,
    WorkspaceOption,
} from '@/types/delox';
import { Link, router, usePage, usePoll } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronRight,
    Keyboard,
    ListTodo,
    Menu,
    Plus,
    Search,
    X,
} from 'lucide-react';
import {
    PropsWithChildren,
    ReactNode,
    useEffect,
    useRef,
    useState,
} from 'react';

type ShellPageProps = PageProps<{
    workspaces?: Workspace[];
    currentWorkspace?: Workspace | null;
    workspace?: Pick<Workspace, 'id' | 'name' | 'slug'>;
    project?: ProjectBoard;
    canManageProjects?: boolean;
    notifications: AppNotification[];
    unreadNotificationsCount: number;
}>;

const iconButtonClasses =
    'inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary';

const mobileItemClasses =
    'rounded-xl px-3 py-3 text-start text-sm font-medium text-ink-body hover:bg-surface-subtle';

export default function AuthenticatedLayout({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const page = usePage<ShellPageProps>();
    const { t } = useTranslation();
    const { notificationMessage, openNotification } = useNotificationActions();
    const { status: installStatus, install } = useInstallApp();
    const pushEndpoint = usePushStore((state) => state.endpoint);
    const isProfilePage = page.component === 'Profile/Edit';
    usePoll(30_000, {
        only: ['notifications', 'unreadNotificationsCount'],
    });
    const { auth, flash } = page.props;
    const user = auth.user;
    const [showingNavigationDropdown, setShowingNavigationDropdown] =
        useState(false);
    const [createProjectOpen, setCreateProjectOpen] = useState(false);
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);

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

    const receiveNotification = (notification: AppNotification) => {
        const { data } = notification;
        const chat = useChatStore.getState();
        const isReadingThisChat =
            data.event === 'chat_message' &&
            chat.projectId === data.project_id &&
            chat.taskId === data.task_id &&
            document.visibilityState === 'visible';

        if (isReadingThisChat) {
            return;
        }

        useToastStore.getState().show({
            id:
                data.event === 'chat_message'
                    ? `chat-${data.project_id}-${data.task_id}`
                    : notification.id,
            kind: 'notification',
            message: notificationMessage(notification),
            onOpen: () => openNotification(notification),
        });
        router.reload({ only: ['notifications', 'unreadNotificationsCount'] });
    };
    const receiveNotificationRef = useRef(receiveNotification);
    receiveNotificationRef.current = receiveNotification;

    useEffect(() => {
        const echo = window.Echo;

        if (!echo) {
            return;
        }

        const channelName = `App.Models.User.${user.id}`;
        echo.private(channelName).listen(
            '.NotificationCreated',
            (event: { notification: AppNotification }) =>
                receiveNotificationRef.current(event.notification),
        );

        return () => echo.leave(channelName);
    }, [user.id]);

    useEffect(
        () =>
            router.on('exception', () => {
                if (!navigator.onLine) {
                    useToastStore.getState().show({
                        id: 'offline',
                        kind: 'offline',
                        message: t('pwa.offline'),
                    });

                    return false;
                }
            }),
        [page.props.locale],
    );

    useEffect(() => {
        if (flash.success) {
            useToastStore
                .getState()
                .show({ kind: 'success', message: flash.success });
        }
    }, [flash]);

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.code === 'KeyK') {
                event.preventDefault();
                setShortcutsOpen(false);
                setCommandPaletteOpen((open) => !open);
            } else if (
                (event.key === '?' ||
                    (event.shiftKey && event.code === 'Slash')) &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                !isTyping(event) &&
                !isDialogOpen()
            ) {
                event.preventDefault();
                setShortcutsOpen(true);
            }
        };

        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, []);

    return (
        <div className="min-h-[100dvh] bg-canvas text-ink-body">
            <nav className="sticky top-0 z-30 border-b border-border bg-surface">
                <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6">
                    <div className="flex min-w-0 items-center gap-1 sm:gap-3">
                        <Link
                            href={route('dashboard')}
                            aria-label="delox workspace"
                            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                        >
                            <ApplicationLogo className="h-8 w-24 sm:h-10 sm:w-28" />
                        </Link>

                        {!isProfilePage && (
                            <>
                                <div className="hidden h-7 w-px bg-border sm:block" />
                                <Dropdown>
                                    <Dropdown.Trigger>
                                        <button
                                            type="button"
                                            className="inline-flex h-10 max-w-[38vw] items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:max-w-60"
                                            aria-label={t(
                                                'common.switch_workspace',
                                            )}
                                        >
                                            <span className="hidden size-6 shrink-0 items-center justify-center rounded-lg bg-highlight text-[11px] font-bold text-highlight-text sm:flex">
                                                {currentWorkspace?.name
                                                    .slice(0, 1)
                                                    .toUpperCase() ?? 'D'}
                                            </span>
                                            <span className="truncate">
                                                {currentWorkspace?.name ??
                                                    t('common.workspace')}
                                            </span>
                                            <ChevronDown
                                                size={15}
                                                className="shrink-0 text-ink-muted"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </Dropdown.Trigger>
                                    <Dropdown.Content
                                        align="left"
                                        width="48"
                                        contentClasses="bg-surface py-1"
                                    >
                                        <p className="px-4 pb-2 pt-3 text-xs font-semibold text-ink-muted">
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
                                                <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-[11px] font-bold text-ink">
                                                    {workspace.name
                                                        .slice(0, 1)
                                                        .toUpperCase()}
                                                </span>
                                                <span className="truncate">
                                                    {workspace.name}
                                                </span>
                                            </Dropdown.Link>
                                        ))}
                                        <div className="my-1 border-t border-border/30" />
                                        <Dropdown.Link
                                            href={route('dashboard')}
                                        >
                                            {t('common.manage_workspaces')}
                                        </Dropdown.Link>
                                    </Dropdown.Content>
                                </Dropdown>
                            </>
                        )}

                        {page.props.project && (
                            <div className="hidden min-w-0 items-center gap-2 text-sm xl:flex">
                                <ChevronRight
                                    size={14}
                                    className="shrink-0 text-ink-muted"
                                    aria-hidden="true"
                                />
                                <span className="max-w-48 truncate font-semibold text-ink">
                                    {page.props.project.name}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                        <Link
                            href={route('my-tasks')}
                            aria-label={t('common.my_tasks')}
                            title={t('common.my_tasks')}
                            aria-current={
                                page.component === 'MyTasks'
                                    ? 'page'
                                    : undefined
                            }
                            className={`mr-1 hidden h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:inline-flex ${
                                page.component === 'MyTasks'
                                    ? 'bg-surface-subtle text-ink'
                                    : 'text-ink-body'
                            }`}
                        >
                            <ListTodo size={18} aria-hidden="true" />
                            <span className="hidden lg:inline">
                                {t('common.my_tasks')}
                            </span>
                        </Link>
                        {!isProfilePage && canManageProjects && (
                            <button
                                type="button"
                                onClick={openCreateProjectModal}
                                aria-label={t('common.new_project')}
                                className="mr-2 hidden h-10 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-semibold text-accent-text hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 sm:inline-flex"
                            >
                                <Plus size={16} aria-hidden="true" />
                                <span className="hidden lg:inline">
                                    {t('common.new_project')}
                                </span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setCommandPaletteOpen(true)}
                            aria-label={t('shortcuts.palette')}
                            title={t('shortcuts.palette')}
                            className="mr-1 hidden h-10 items-center gap-2 rounded-xl border border-border px-3 text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary md:inline-flex"
                        >
                            <Search size={16} aria-hidden="true" />
                            <Kbd>{isMac ? '⌘ K' : 'Ctrl K'}</Kbd>
                        </button>
                        <div className="hidden md:block">
                            <button
                                type="button"
                                onClick={() => setShortcutsOpen(true)}
                                aria-label={t('shortcuts.title')}
                                title={`${t('shortcuts.title')} (?)`}
                                className={iconButtonClasses}
                            >
                                <Keyboard size={19} aria-hidden="true" />
                            </button>
                        </div>
                        <div className="hidden items-center gap-1 sm:flex">
                            <ThemeToggle />
                            <LocaleSwitcher />
                        </div>
                        <NotificationBell />
                        <div className="hidden sm:block">
                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="inline-flex h-10 items-center gap-2 rounded-xl px-1.5 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                        aria-label={t(
                                            'common.open_account_menu',
                                        )}
                                    >
                                        <UserAvatar user={user} size="sm" />
                                        <span className="hidden max-w-28 truncate text-sm font-medium text-ink-body xl:inline">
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
                                    <div className="border-b border-border/30 px-4 pb-3 pt-2">
                                        <p className="truncate text-sm font-semibold text-ink">
                                            {user.name}
                                        </p>
                                        <p className="truncate text-xs text-ink-muted">
                                            {user.email}
                                        </p>
                                    </div>
                                    <Dropdown.Link href={route('profile.edit')}>
                                        {t('common.profile_settings')}
                                    </Dropdown.Link>
                                    <Dropdown.Link
                                        href={route('logout')}
                                        method="post"
                                        data={{ push_endpoint: pushEndpoint }}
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
                                setShowingNavigationDropdown(
                                    (previous) => !previous,
                                )
                            }
                            className={`${iconButtonClasses} sm:hidden`}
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
                    </div>
                </div>

                {showingNavigationDropdown && (
                    <div className="grid gap-1 border-t border-border bg-surface px-4 py-4 sm:hidden">
                        <Link
                            href={route('dashboard')}
                            className={mobileItemClasses}
                        >
                            {t('common.overview')}
                        </Link>
                        <Link
                            href={route('my-tasks')}
                            className={mobileItemClasses}
                        >
                            {t('common.my_tasks')}
                        </Link>
                        {canManageProjects && (
                            <button
                                type="button"
                                onClick={openCreateProjectModal}
                                className={mobileItemClasses}
                            >
                                {t('common.new_project')}
                            </button>
                        )}
                        <Link
                            href={route('profile.edit')}
                            className={mobileItemClasses}
                        >
                            {t('common.profile_settings')}
                        </Link>
                        {installStatus === 'available' && (
                            <button
                                type="button"
                                onClick={() => void install()}
                                className={mobileItemClasses}
                            >
                                {t('pwa.install')}
                            </button>
                        )}
                        {installStatus === 'ios' && (
                            <Link
                                href={`${route('profile.edit')}#install`}
                                className={mobileItemClasses}
                            >
                                {t('pwa.install')}
                            </Link>
                        )}
                        <Link
                            href={route('logout')}
                            method="post"
                            data={{ push_endpoint: pushEndpoint }}
                            as="button"
                            className={mobileItemClasses}
                        >
                            {t('common.sign_out')}
                        </Link>
                        <div className="mt-2 flex items-center justify-between border-t border-border/30 pt-3">
                            <LocaleSwitcher />
                            <ThemeToggle />
                        </div>
                    </div>
                )}
            </nav>

            {header && (
                <header className="border-b border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8">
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
                canCreateProject={canManageProjects}
                canCreateTask={
                    page.props.project !== undefined && canManageProjects
                }
                onClose={() => setCommandPaletteOpen(false)}
                onCreateProject={openCreateProjectModal}
                onShowShortcuts={() => setShortcutsOpen(true)}
            />
            <ShortcutsModal
                open={shortcutsOpen}
                onClose={() => setShortcutsOpen(false)}
            />
            <ConfirmDialog />
            <Toaster />
        </div>
    );
}
