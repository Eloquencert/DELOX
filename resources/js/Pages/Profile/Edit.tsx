import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    const { t } = useTranslation();
    const { auth } = usePage<PageProps>().props;
    const workspace = auth.workspaces[0];
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const avatarInput = useRef<HTMLInputElement>(null);
    const initials = auth.user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.slice(0, 1))
        .join('')
        .toUpperCase();

    const selectAvatar = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }

        setAvatarPreview(URL.createObjectURL(file));
        const data = new FormData();
        data.set('avatar', file);
        router.post(route('profile.avatar'), data, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setAvatarPreview(null),
        });
    };

    const removeAvatar = () => {
        setAvatarPreview(null);
        router.delete(route('profile.avatar.destroy'), {
            preserveScroll: true,
        });
    };

    const sections = [
        { id: 'profile', index: '01', label: t('profile.tab_profile') },
        { id: 'security', index: '02', label: t('profile.tab_security') },
        { id: 'workspaces', index: '03', label: t('profile.tab_workspaces') },
        {
            id: 'notifications',
            index: '04',
            label: t('profile.tab_notifications'),
        },
        { id: 'danger', index: '05', label: t('profile.danger_zone') },
    ];

    const scrollToSection = (id: string) => {
        document.getElementById(id)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex w-full items-center justify-between gap-4">
                    {workspace ? (
                        <Link
                            href={route('workspaces.show', {
                                workspace: workspace.id,
                            })}
                            className="font-mono text-xs font-semibold uppercase tracking-wide text-ink underline decoration-2 underline-offset-4"
                        >
                            <ArrowLeft size={14} className="inline" aria-hidden="true" />{' '}
                            {t('profile.back_to_workspace')}
                        </Link>
                    ) : (
                        <span />
                    )}
                </div>
            }
        >
            <Head title={t('profile.title')} />

            <main className="delox-grid-texture min-h-[calc(100dvh-8rem)] bg-canvas">
                <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
                    <aside className="h-fit border-2 border-[var(--border-color)] bg-[var(--bg-surface)] lg:sticky lg:top-24">
                        <p className="border-b-2 border-[var(--border-color)] px-4 py-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                            {t('profile.account_settings')}
                        </p>
                        <nav aria-label={t('profile.account_settings')}>
                            {sections.map((section) => (
                                <button
                                    key={section.id}
                                    type="button"
                                    onClick={() => scrollToSection(section.id)}
                                    className={`flex w-full items-center gap-3 border-b-2 border-[var(--border-color)] px-4 py-3 text-left font-mono text-xs font-semibold last:border-b-0 ${
                                        section.id === 'danger'
                                            ? 'text-[var(--accent-danger)]'
                                            : 'text-[var(--text-primary)] hover:bg-[var(--accent-highlight)] hover:text-[#09090B]'
                                    }`}
                                >
                                    <span>[{section.index}]</span>
                                    <span>{section.label}</span>
                                </button>
                            ))}
                        </nav>
                    </aside>

                    <div className="space-y-6">
                        <section
                            id="profile"
                            className="scroll-mt-24 border-2 border-[var(--border-color)] bg-[var(--bg-surface)]"
                        >
                            <header className="border-b-2 border-[var(--border-color)] px-5 py-4">

                                <h1 className="mt-1 text-2xl font-bold">
                                    {t('profile.information_heading')}
                                </h1>
                            </header>
                            <div className="grid gap-6 p-5 md:grid-cols-[140px_minmax(0,1fr)] md:p-7">
                                <div>
                                    <div className="flex size-32 items-center justify-center overflow-hidden border-2 border-[var(--border-color)] bg-[var(--bg-elevated)] font-mono text-3xl font-bold text-[var(--text-primary)]">
                                        {avatarPreview ? (
                                            <img
                                                src={avatarPreview}
                                                alt=""
                                                className="size-full object-cover"
                                            />
                                        ) : auth.user.avatar_url ? (
                                            <img
                                                src={auth.user.avatar_url}
                                                alt=""
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            initials
                                        )}
                                    </div>
                                    <input
                                        ref={avatarInput}
                                        type="file"
                                        accept="image/*"
                                        onChange={selectAvatar}
                                        className="hidden"
                                    />
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => avatarInput.current?.click()}
                                            className="flex items-center justify-center border-2 border-[var(--border-color)] p-2"
                                            aria-label={t('profile.upload_avatar')}
                                        >
                                            <Upload size={15} aria-hidden="true" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={removeAvatar}
                                            className="flex items-center justify-center border-2 border-[var(--border-color)] p-2"
                                            aria-label={t('profile.remove_avatar')}
                                        >
                                            <X size={15} aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>
                                <UpdateProfileInformationForm
                                    mustVerifyEmail={mustVerifyEmail}
                                    status={status}
                                />
                            </div>
                        </section>

                        <section
                            id="security"
                            className="scroll-mt-24 border-2 border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-7"
                        >
                            <UpdatePasswordForm />
                        </section>

                        <section
                            id="workspaces"
                            className="scroll-mt-24 border-2 border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-7"
                        >
                            <h2 className="text-xl font-bold">[03] {t('profile.tab_workspaces')}</h2>
                            <div className="mt-4 grid gap-2">
                                {auth.workspaces.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={route('workspaces.show', {
                                            workspace: item.id,
                                        })}
                                        className="border-2 border-[var(--border-color)] px-4 py-3 font-mono text-xs font-semibold uppercase"
                                    >
                                        {item.name}
                                    </Link>
                                ))}
                            </div>
                        </section>

                        <section
                            id="notifications"
                            className="scroll-mt-24 border-2 border-[var(--border-color)] bg-[var(--bg-surface)] p-5 sm:p-7"
                        >
                            <h2 className="text-xl font-bold">[04] {t('profile.tab_notifications')}</h2>
                            <p className="mt-2 text-sm text-[var(--text-secondary)]">
                                {t('profile.notifications_description')}
                            </p>
                        </section>

                        <section
                            id="danger"
                            className="scroll-mt-24 border-2 border-[var(--accent-danger)] bg-[var(--bg-surface)] p-5 sm:p-7"
                        >
                            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-danger)]">
                                [05] {t('profile.danger_zone')}
                            </p>
                            <DeleteUserForm />
                        </section>
                    </div>
                </div>
            </main>
        </AuthenticatedLayout>
    );
}
