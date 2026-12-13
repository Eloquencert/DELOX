import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CreateProjectModal from '@/Components/CreateProjectModal';
import CreateWorkspaceModal from '@/Components/CreateWorkspaceModal';
import { useTranslation } from '@/lib/i18n';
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
    const { t } = useTranslation();
    const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
    const [createProjectOpen, setCreateProjectOpen] = useState(false);

    const deleteWorkspace = () => {
        if (
            !currentWorkspace ||
            !window.confirm(
                t('dashboard.delete_workspace_confirm', {
                    name: currentWorkspace.name,
                }),
            )
        ) {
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
                <aside className="hidden space-y-5 md:block">
                    <section>
                        <div className="mb-2 flex items-center justify-between px-2">
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
                                {t('common.workspaces')}
                            </p>
                            <span className="rounded-full bg-sand/30 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#5a3626]">
                                {workspaces.length}
                            </span>
                        </div>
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
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${currentWorkspace?.id === workspace.id
                                            ? 'bg-sage/25 text-ink'
                                            : 'text-ink-muted hover:bg-sand/15 hover:text-ink-body'
                                        }`}
                                >
                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface text-[11px] font-bold text-ink shadow-sm">
                                        {workspace.name.slice(0, 1).toUpperCase()}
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
                        className="inline-flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-muted transition hover:bg-sage/10 hover:text-ink-body"
                    >
                        <Plus size={16} aria-hidden="true" />
                        {t('dashboard.new_workspace')}
                    </button>
                </aside>

                <section className="min-w-0">
                    {currentWorkspace ? (
                        <>
                            <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
                                <div>
                                    <p className="text-sm font-medium text-ink-muted">
                                        {t('dashboard.greeting', {
                                            name: auth.user.name.split(' ')[0],
                                        })}
                                    </p>
                                    <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
                                        {currentWorkspace.name}
                                    </h1>
                                    <p className="mt-2 text-sm text-ink-muted">
                                        {t('dashboard.workspace_description')}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {canManageMembers && <Link
                                        href={route('workspaces.members', {
                                            workspace: currentWorkspace.id,
                                        })}
                                        className="inline-flex items-center gap-2 rounded-xl border border-sand/60 bg-sand/20 px-3.5 py-2.5 text-sm font-semibold text-[#5a3626] transition hover:bg-sand/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand dark:border-sand/50 dark:text-[#f4e9e2]"
                                    >
                                        <Users size={16} aria-hidden="true" />
                                        <span>
                                            {currentWorkspace.users_count ?? 0}{' '}
                                            {t('common.members')}
                                        </span>
                                        <span className="hidden sm:inline">
                                            · {t('dashboard.invite')}
                                        </span>
                                    </Link>}
                                    {canDeleteWorkspace && (
                                        <button
                                            type="button"
                                            onClick={deleteWorkspace}
                                            className="inline-flex items-center gap-2 rounded-xl border border-[#c96a50]/30 px-3.5 py-2.5 text-sm font-semibold text-[#9f4633] transition hover:bg-[#c96a50]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c96a50]/30 dark:border-[#f87171]/50 dark:text-[#f87171] dark:hover:bg-[#f87171]/10"
                                        >
                                            <Trash2 size={16} aria-hidden="true" />
                                            {t('dashboard.delete_workspace')}
                                        </button>
                                    )}
                                </div>
                            </header>

                            <div className="mb-8 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-ink">
                                        {t('common.projects')}
                                    </h2>
                                    <p className="mt-1 text-sm text-ink-muted">
                                        {t('dashboard.projects_description')}
                                    </p>
                                </div>
                            </div>

                            {currentWorkspace.projects.length > 0 ? (
                                <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {currentWorkspace.projects.map((project) => (
                                        <Link
                                            key={project.id}
                                            href={route('projects.board', {
                                                project: project.id,
                                            })}
                                            className="group rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_12px_rgba(31,36,33,0.04)] transition-all hover:-translate-y-0.5 hover:border-sage hover:shadow-[0_10px_28px_rgba(31,36,33,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <span className="rounded-lg bg-sand/30 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#5a3626]">
                                                    {project.key}
                                                </span>
                                            </div>
                                            <h3 className="mt-4 text-base font-semibold text-ink">
                                                {project.name}
                                            </h3>
                                            <p className="mt-2 min-h-10 text-sm leading-5 text-ink-muted">
                                                {project.description ||
                                                    t(
                                                        'dashboard.project_fallback_description',
                                                    )}
                                            </p>
                                            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                                                <div className="min-w-0 flex-1 pr-3">
                                                    <span className="text-xs font-medium tabular-nums text-ink-muted">
                                                        {project.tasks_count ?? 0}{' '}
                                                        {t('common.tasks')}
                                                    </span>
                                                    <div
                                                        className="mt-2 h-1.5 w-full max-w-28 overflow-hidden rounded-full bg-sand/30"
                                                        role="progressbar"
                                                        aria-valuemin={0}
                                                        aria-valuemax={
                                                            project.tasks_count ?? 0
                                                        }
                                                        aria-valuenow={
                                                            project.completed_tasks_count ?? 0
                                                        }
                                                    >
                                                        <div
                                                            className="h-full rounded-full bg-sage transition-all"
                                                            style={{
                                                                width: `${
                                                                    (project.tasks_count ?? 0) > 0
                                                                        ? Math.round(
                                                                              ((project.completed_tasks_count ?? 0) /
                                                                                  (project.tasks_count ?? 1)) *
                                                                                  100,
                                                                          )
                                                                        : 0
                                                                }%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div
                                                    className="flex items-center"
                                                    aria-label={`${currentWorkspace.users_count ?? currentWorkspace.users?.length ?? 0} workspace members`}
                                                >
                                                    {currentWorkspace.users
                                                        ?.slice(0, 4)
                                                        .map((member, index) => (
                                                            <span
                                                                key={member.id}
                                                                title={
                                                                    member.name
                                                                }
                                                                className={`-ml-2 flex size-7 items-center justify-center rounded-full border-2 border-surface text-[10px] font-bold text-ink first:ml-0 ${index % 2 ===
                                                                        0
                                                                        ? 'bg-sage/60'
                                                                        : 'bg-sand/70'
                                                                    }`}
                                                            >
                                                                {member.name
                                                                    .slice(0, 1)
                                                                    .toUpperCase()}
                                                            </span>
                                                        ))}
                                                    {(currentWorkspace.users
                                                        ?.length ?? 0) > 4 && (
                                                            <span className="-ml-2 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-canvas text-[9px] font-semibold text-ink-muted">
                                                                +
                                                                {(currentWorkspace
                                                                    .users?.length ??
                                                                    0) - 4}
                                                            </span>
                                                        )}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="mb-8 rounded-2xl border border-dashed border-sage/70 bg-surface/70 px-5 py-6 text-center md:px-6 md:py-10">
                                    <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sage/25 text-[#41675d]">
                                        <FolderKanban
                                            size={22}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h3 className="mt-4 text-base font-semibold text-ink">
                                        {canManageProjects
                                            ? t('dashboard.first_project_title')
                                            : t('dashboard.no_projects')}
                                    </h3>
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
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCreateProjectOpen(true)
                                            }
                                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-[#0f1a15] transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                                        >
                                            <Plus size={16} aria-hidden="true" />
                                            {t('dashboard.create_project_button')}
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-sage/70 bg-surface/70 p-10 text-center">
                            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sage/25 text-[#41675d]">
                                <Users size={22} aria-hidden="true" />
                            </span>
                            <h1 className="mt-4 text-xl font-semibold text-ink">
                                {t('dashboard.first_workspace_title')}
                            </h1>
                            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-muted">
                                {t('dashboard.first_workspace_description')}
                            </p>
                            <button
                                type="button"
                                onClick={() => setCreateWorkspaceOpen(true)}
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-[#0f1a15] transition hover:bg-primary-hover"
                            >
                                <Plus size={16} aria-hidden="true" />
                                {t('dashboard.create_workspace')}
                            </button>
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
