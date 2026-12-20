import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import UserAvatar from '@/Components/ui/UserAvatar';
import { useTranslation } from '@/lib/i18n';
import { confirmAction } from '@/stores/useConfirmStore';
import { PageProps } from '@/types';
import { WorkspaceMember, WorkspaceRole } from '@/types/delox';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface MemberPageProps extends PageProps {
    workspace: {
        id: number;
        name: string;
    };
    members: WorkspaceMember[];
    canManageMembers: boolean;
}

function MemberRow({
    workspaceId,
    member,
    canManageMembers,
}: {
    workspaceId: number;
    member: WorkspaceMember;
    canManageMembers: boolean;
}) {
    const { t } = useTranslation();
    const [role, setRole] = useState<WorkspaceRole>(member.pivot.role);
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        setRole(member.pivot.role);
    }, [member.pivot.role]);

    const updateRole = (role: WorkspaceRole) => {
        setRole(role);
        router.patch(
            route('workspaces.members.update', {
                workspace: workspaceId,
                user: member.id,
            }),
            { role },
            {
                preserveScroll: true,
                onStart: () => setUpdating(true),
                onFinish: () => setUpdating(false),
            },
        );
    };

    const removeMember = async () => {
        const confirmed = await confirmAction({
            title: t('members.remove'),
            message: t('members.remove_confirm', { name: member.name }),
            confirmLabel: t('members.remove'),
        });

        if (!confirmed) {
            return;
        }

        router.delete(
            route('workspaces.members.destroy', {
                workspace: workspaceId,
                user: member.id,
            }),
            { preserveScroll: true },
        );
    };

    return (
        <li className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
                <UserAvatar user={member} size="md" />
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                        {member.name}
                    </p>
                    <p className="truncate text-sm text-ink-muted">
                        {member.email}
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                {canManageMembers && member.pivot.role !== 'owner' ? (
                    <label className="sr-only" htmlFor={`role-${member.id}`}>
                        {t('members.role_for', { name: member.name })}
                    </label>
                ) : null}
                {canManageMembers && member.pivot.role !== 'owner' ? (
                    <select
                        id={`role-${member.id}`}
                        value={role}
                        onChange={(event) =>
                            updateRole(event.target.value as WorkspaceRole)
                        }
                        disabled={updating}
                        className="rounded-xl border border-border-subtle bg-surface text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                    >
                        <option value="admin">{t('common.admin')}</option>
                        <option value="member">{t('common.member')}</option>
                    </select>
                ) : (
                    <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-body">
                        {t(`common.${member.pivot.role}`)}
                    </span>
                )}
                {canManageMembers && member.pivot.role !== 'owner' && (
                    <button
                        type="button"
                        onClick={() => void removeMember()}
                        className="h-10 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                    >
                        {t('members.remove')}
                    </button>
                )}
            </div>
        </li>
    );
}

export default function Members({
    workspace,
    members,
    canManageMembers,
}: MemberPageProps) {
    const { t } = useTranslation();
    const form = useForm({ email: '', role: 'member' as WorkspaceRole });

    const addMember = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(
            route('workspaces.members.store', { workspace: workspace.id }),
            { preserveScroll: true, onSuccess: () => form.reset('email') },
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${t('members.title')} · ${workspace.name}`} />

            <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                <div>
                    <Link
                        href={route('workspaces.show', {
                            workspace: workspace.id,
                        })}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline hover:underline-offset-4"
                    >
                        <ArrowLeft size={16} aria-hidden="true" />
                        {workspace.name}
                    </Link>
                    <h1 className="mt-3 text-2xl font-bold text-ink">
                        {t('members.heading')}
                    </h1>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('members.description')}
                    </p>
                </div>

                {canManageMembers && (
                    <form
                        onSubmit={addMember}
                        className="grid gap-3 rounded-2xl border border-border bg-surface p-5 items-start sm:grid-cols-[minmax(0,1fr)_160px_auto]"
                    >
                        <div>
                            <label
                                htmlFor="member-email"
                                className="sr-only"
                            >
                                {t('members.registered_email')}
                            </label>
                            <input
                                id="member-email"
                                type="email"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                placeholder={t(
                                    'members.add_email_placeholder',
                                )}
                                required
                                className="w-full rounded-xl border border-border-subtle bg-surface text-sm text-ink-body placeholder:text-ink-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                            />
                            {form.errors.email && (
                                <p role="alert" className="mt-1 text-xs text-danger">
                                    {form.errors.email}
                                </p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="member-role" className="sr-only">
                                {t('members.new_role')}
                            </label>
                            <select
                                id="member-role"
                                value={form.data.role}
                                onChange={(event) =>
                                    form.setData(
                                        'role',
                                        event.target.value as WorkspaceRole,
                                    )
                                }
                                className="w-full rounded-xl border border-border-subtle bg-surface text-sm text-ink-body focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                            >
                                <option value="member">
                                    {t('common.member')}
                                </option>
                                <option value="admin">
                                    {t('common.admin')}
                                </option>
                            </select>
                            {form.errors.role && (
                                <p role="alert" className="mt-1 text-xs text-danger">
                                    {form.errors.role}
                                </p>
                            )}
                        </div>
                        <PrimaryButton disabled={form.processing}>
                            {t('members.add_member')}
                        </PrimaryButton>
                    </form>
                )}

                <section className="overflow-hidden rounded-2xl border border-border bg-surface">
                    <ul className="divide-y divide-border/30">
                        {members.map((member) => (
                            <MemberRow
                                key={member.id}
                                workspaceId={workspace.id}
                                member={member}
                                canManageMembers={canManageMembers}
                            />
                        ))}
                    </ul>
                </section>
            </main>
        </AuthenticatedLayout>
    );
}
