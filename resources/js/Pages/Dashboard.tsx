import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import UserAvatar from '@/Components/ui/UserAvatar';
import CreateProjectModal from '@/Components/CreateProjectModal';
import CreateWorkspaceModal from '@/Components/CreateWorkspaceModal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { useTranslation } from '@/lib/i18n';
import { confirmAction } from '@/stores/useConfirmStore';
import { PageProps } from '@/types';
import { Workspace } from '@/types/delox';
import { Head, Link, router } from '@inertiajs/react';
import { FolderKanban, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';

interface DashboardProps extends PageProps {
    workspaces: Workspace[];
    currentWorkspace: Workspace | null;
    canDeleteWorkspace: boolean;
    canManageMembers: boolean;
    canManageProjects: boolean;
}

export default function Dashboard({
    auth,
    workspaces,
    currentWorkspace,
    canDeleteWorkspace,
    canManageMembers,
    canManageProjects,
}: DashboardProps) {
    const { t, tCount } = useTranslation();
    const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
    const [createProjectOpen, setCreateProjectOpen] = useState(false);

    const deleteWorkspace = async () => {
        if (!currentWorkspace) {
            return;
        }

        const confirmed = await confirmAction({
            title: t('dashboard.delete_workspace'),
            message: t('dashboard.delete_workspace_confirm', {
                name: currentWorkspace.name,
            }),
            confirmLabel: t('common.delete'),
        });

        if (!confirmed) {
            return;
        }

        router.delete(
            route('workspaces.destroy', { workspace: currentWorkspace.id }),
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title={t('dashboard.title')} />

            <main className="mx-auto grid max-w-7xl gap-8 px-4 py-6 sm:px-6 md:py-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:px-8">
                <aside className="hidden space-y-4 lg:block">
                    <section>
                        <h2 className="mb-2 px-3 font-sans text-xs font-semibold normal-case tracking-normal text-ink-muted">
                            {t('common.workspaces')}
                        </h2>
                        <nav
                            aria-label={t('common.workspaces')}
                            className="grid gap-1"
                        >
                            {workspaces.map((workspace) => (
                                <Link
                                    key={workspace.id}
                                    href={route('workspaces.show', {
                                        workspace: workspace.id,
                                    })}
                                    aria-current={
                                        currentWorkspace?.id === workspace.id
                                            ? 'page'
                                            : undefined
                                    }
                                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                                        currentWorkspace?.id === workspace.id
                                            ? 'border-border bg-surface text-ink'
                                            : 'border-transparent text-ink-muted hover:bg-surface hover:text-ink'
                                    }`}
                                >
                                    <span
                                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                            currentWorkspace?.id ===
                                            workspace.id
                                                ? 'bg-highlight text-highlight-text'
                                                : 'bg-ink/10 text-ink'
                                        }`}
                                    >
                                        {workspace.name
                                            .slice(0, 1)
                                            .toUpperCase()}
                                    </span>
                                    <span className="truncate">
                                        {workspace.name}
                                    </span>
                                </Link>
                            ))}
                        </nav>
                    </section>

                    <button
                        type="button"
                        onClick={() => setCreateWorkspaceOpen(true)}
                        className="inline-flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                    >
                        <span className="flex size-7 items-center justify-center">
                            <Plus size={16} aria-hidden="true" />
                        </span>
                        {t('dashboard.new_workspace')}
                    </button>
                </aside>

                <section className="min-w-0">
                    {currentWorkspace ? (
                        <>
                            <header className="mb-10 flex flex-wrap items-end justify-between gap-5">
                                <div className="min-w-0">
                                    <p className="text-sm text-ink-muted">
                                        {t('dashboard.greeting', {
                                            name: auth.user.name.split(' ')[0],
                                        })}
                                    </p>
                                    <h1 className="mt-1 break-words text-3xl font-bold normal-case text-ink">
                                        {currentWorkspace.name}
                                    </h1>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <SecondaryButton
                                        onClick={() =>
                                            setCreateWorkspaceOpen(true)
                                        }
                                        className="gap-2 px-3! lg:hidden"
                                    >
                                        <Plus size={16} aria-hidden="true" />
                                        {t('dashboard.new_workspace')}
                                    </SecondaryButton>
                                    {canManageMembers && (
                                        <Link
                                            href={route('workspaces.members', {
                                                workspace: currentWorkspace.id,
                                            })}
                                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:px-4"
                                        >
                                            <Users
                                                size={16}
                                                aria-hidden="true"
                                            />
                                            {tCount(
                                                'common.members',
                                                currentWorkspace.users_count ??
                                                    0,
                                            )}
                                        </Link>
                                    )}
                                    {canDeleteWorkspace && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void deleteWorkspace()
                                            }
                                            aria-label={t(
                                                'dashboard.delete_workspace',
                                            )}
                                            title={t(
                                                'dashboard.delete_workspace',
                                            )}
                                            className="inline-flex size-[42px] items-center justify-center rounded-xl border border-border bg-surface text-danger hover:border-danger hover:bg-danger hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                                        >
                                            <Trash2
                                                size={16}
                                                aria-hidden="true"
                                            />
                                        </button>
                                    )}
                                </div>
                            </header>

                            {currentWorkspace.projects.length > 0 ? (
                                <>
                                    <div className="mb-4 flex items-center justify-between gap-4">
                                        <div>
                                            <h2 className="text-lg font-bold text-ink">
                                                {t('common.projects')}
                                            </h2>
                                            <p className="mt-1 text-sm text-ink-muted">
                                                {t(
                                                    'dashboard.projects_description',
                                                )}
                                            </p>
                                        </div>
                                        {canManageProjects && (
                                            <PrimaryButton
                                                type="button"
                                                onClick={() =>
                                                    setCreateProjectOpen(true)
                                                }
                                                aria-label={t(
                                                    'dashboard.create_project_button',
                                                )}
                                                className="size-10 shrink-0 px-0! sm:hidden"
                                            >
                                                <Plus
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                            </PrimaryButton>
                                        )}
                                    </div>
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                        {currentWorkspace.projects.map(
                                            (project) => {
                                                const total =
                                                    project.tasks_count ?? 0;
                                                const completed =
                                                    project.completed_tasks_count ??
                                                    0;

                                                return (
                                                    <Link
                                                        key={project.id}
                                                        href={route(
                                                            'projects.board',
                                                            {
                                                                project:
                                                                    project.id,
                                                            },
                                                        )}
                                                        className="flex flex-col rounded-2xl border border-border bg-surface p-5 hover:border-ink hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                                    >
                                                        <span className="w-fit rounded-lg bg-surface-subtle px-2 py-1 font-mono text-xs font-semibold tabular-nums text-ink-body">
                                                            {project.key}
                                                        </span>
                                                        <h3 className="mt-4 break-words text-base font-bold normal-case text-ink">
                                                            {project.name}
                                                        </h3>
                                                        <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-ink-muted">
                                                            {project.description ||
                                                                t(
                                                                    'dashboard.project_fallback_description',
                                                                )}
                                                        </p>
                                                        <div className="mt-auto pt-5">
                                                            <div className="flex items-center justify-between gap-3 text-xs font-medium tabular-nums text-ink-muted">
                                                                <span>
                                                                    {tCount(
                                                                        'common.tasks',
                                                                        total,
                                                                    )}
                                                                </span>
                                                                {total > 0 && (
                                                                    <span>
                                                                        {Math.round(
                                                                            (completed /
                                                                                total) *
                                                                                100,
                                                                        )}
                                                                        %
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div
                                                                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink/10"
                                                                role="progressbar"
                                                                aria-label={
                                                                    project.name
                                                                }
                                                                aria-valuemin={
                                                                    0
                                                                }
                                                                aria-valuemax={Math.max(
                                                                    total,
                                                                    1,
                                                                )}
                                                                aria-valuenow={
                                                                    completed
                                                                }
                                                            >
                                                                <div
                                                                    className="h-full bg-accent-primary"
                                                                    style={{
                                                                        width: `${total > 0 ? (completed / total) * 100 : 0}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                            <div className="mt-4 flex items-center gap-1">
                                                                {currentWorkspace.users
                                                                    ?.slice(
                                                                        0,
                                                                        4,
                                                                    )
                                                                    .map(
                                                                        (
                                                                            member,
                                                                        ) => (
                                                                            <span
                                                                                key={
                                                                                    member.id
                                                                                }
                                                                                title={
                                                                                    member.name
                                                                                }
                                                                            >
                                                                                <UserAvatar
                                                                                    user={
                                                                                        member
                                                                                    }
                                                                                    size="sm"
                                                                                />
                                                                            </span>
                                                                        ),
                                                                    )}
                                                                {(currentWorkspace
                                                                    .users
                                                                    ?.length ??
                                                                    0) > 4 && (
                                                                    <span className="px-1 text-xs font-semibold tabular-nums text-ink-muted">
                                                                        +
                                                                        {(currentWorkspace
                                                                            .users
                                                                            ?.length ??
                                                                            0) -
                                                                            4}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </Link>
                                                );
                                            },
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-12 text-center">
                                    <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-highlight text-highlight-text">
                                        <FolderKanban
                                            size={22}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h2 className="mt-4 text-base font-bold text-ink">
                                        {canManageProjects
                                            ? t('dashboard.first_project_title')
                                            : t('dashboard.no_projects')}
                                    </h2>
                                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-muted">
                                        {canManageProjects
                                            ? t(
                                                  'dashboard.first_project_description',
                                              )
                                            : t(
                                                  'dashboard.no_projects_description',
                                              )}
                                    </p>
                                    {canManageProjects && (
                                        <PrimaryButton
                                            type="button"
                                            onClick={() =>
                                                setCreateProjectOpen(true)
                                            }
                                            className="mt-5"
                                        >
                                            <Plus
                                                size={16}
                                                aria-hidden="true"
                                            />
                                            {t(
                                                'dashboard.create_project_button',
                                            )}
                                        </PrimaryButton>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-12 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-highlight text-highlight-text">
                                <Users size={22} aria-hidden="true" />
                            </span>
                            <h1 className="mt-4 text-xl font-bold text-ink">
                                {t('dashboard.first_workspace_title')}
                            </h1>
                            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-muted">
                                {t('dashboard.first_workspace_description')}
                            </p>
                            <PrimaryButton
                                type="button"
                                onClick={() => setCreateWorkspaceOpen(true)}
                                className="mt-5"
                            >
                                <Plus size={16} aria-hidden="true" />
                                {t('dashboard.create_workspace')}
                            </PrimaryButton>
                        </div>
                    )}
                </section>
            </main>

            <CreateWorkspaceModal
                show={createWorkspaceOpen}
                onClose={() => setCreateWorkspaceOpen(false)}
            />
            <CreateProjectModal
                workspace={currentWorkspace}
                show={createProjectOpen}
                onClose={() => setCreateProjectOpen(false)}
            />
        </AuthenticatedLayout>
    );
}
