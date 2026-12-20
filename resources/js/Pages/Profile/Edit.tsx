import SecondaryButton from '@/Components/SecondaryButton';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { useTranslation } from '@/lib/i18n';
import { PageProps } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import DeleteUserForm from './Partials/DeleteUserForm';
import InstallAppSection from './Partials/InstallAppSection';
import PushNotificationsSection from './Partials/PushNotificationsSection';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({
    mustVerifyEmail,
    status,
    pushPublicKey,
}: PageProps<{
    mustVerifyEmail: boolean;
    status?: string;
    pushPublicKey: string | null;
}>) {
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
        { id: 'profile', label: t('profile.tab_profile') },
        { id: 'security', label: t('profile.tab_security') },
        { id: 'workspaces', label: t('profile.tab_workspaces') },
        ...(pushPublicKey
            ? [{ id: 'notifications', label: t('common.notifications') }]
            : []),
        { id: 'install', label: t('pwa.heading') },
        { id: 'danger', label: t('profile.danger_zone') },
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
                workspace ? (
                    <Link
                        href={route('workspaces.show', {
                            workspace: workspace.id,
                        })}
                        className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-ink hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                    >
                        <ArrowLeft size={16} aria-hidden="true" />
                        {t('profile.back_to_workspace')}
                    </Link>
                ) : undefined
            }
        >
            <Head title={t('profile.title')} />

            <main className="delox-grid-texture min-h-[calc(100dvh-8rem)] bg-canvas">
                <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
                    <aside className="hidden h-fit border border-border bg-surface lg:sticky lg:top-24 lg:block">
                        <p className="border-b border-border px-4 py-3 text-xs font-semibold text-ink-muted">
                            {t('profile.account_settings')}
                        </p>
                        <nav aria-label={t('profile.account_settings')}>
                            {sections.map((section) => (
                                <button
                                    key={section.id}
                                    type="button"
                                    onClick={() => scrollToSection(section.id)}
                                    className={`flex w-full px-4 py-3 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary ${
                                        section.id === 'danger'
                                            ? 'text-danger hover:bg-danger hover:text-danger-text'
                                            : 'text-ink hover:bg-surface-subtle'
                                    }`}
                                >
                                    {section.label}
                                </button>
                            ))}
                        </nav>
                    </aside>

                    <div className="min-w-0 space-y-6">
                        <section
                            id="profile"
                            className="grid scroll-mt-24 gap-6 border border-border bg-surface p-5 sm:p-7 md:grid-cols-[168px_minmax(0,1fr)] md:gap-8"
                        >
                            <div className="flex items-center gap-4 md:block">
                                <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden border border-border bg-surface-subtle text-3xl font-bold text-ink md:size-42">
                                    {avatarPreview || auth.user.avatar_url ? (
                                        <img
                                            src={
                                                avatarPreview ??
                                                auth.user.avatar_url ??
                                                undefined
                                            }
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
                                <div className="grid gap-2 md:mt-3">
                                    <SecondaryButton
                                        onClick={() =>
                                            avatarInput.current?.click()
                                        }
                                        className="whitespace-nowrap px-2"
                                    >
                                        {t('profile.upload_avatar')}
                                    </SecondaryButton>
                                    {auth.user.avatar_url && (
                                        <button
                                            type="button"
                                            onClick={removeAvatar}
                                            className="py-2 text-sm font-semibold text-danger hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                                        >
                                            {t('profile.remove_avatar')}
                                        </button>
                                    )}
                                </div>
                            </div>
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                            />
                        </section>

                        <section
                            id="security"
                            className="scroll-mt-24 border border-border bg-surface p-5 sm:p-7"
                        >
                            <UpdatePasswordForm />
                        </section>

                        <section
                            id="workspaces"
                            className="scroll-mt-24 border border-border bg-surface p-5 sm:p-7"
                        >
                            <h2 className="text-lg font-bold text-ink">
                                {t('profile.tab_workspaces')}
                            </h2>
                            <div className="mt-4 grid gap-2">
                                {auth.workspaces.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={route('workspaces.show', {
                                            workspace: item.id,
                                        })}
                                        className="flex items-center justify-between gap-3 border border-border px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                                    >
                                        <span className="truncate">
                                            {item.name}
                                        </span>
                                        <ChevronRight
                                            size={16}
                                            className="shrink-0 text-ink-muted"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                ))}
                            </div>
                        </section>

                        {pushPublicKey && (
                            <section
                                id="notifications"
                                className="scroll-mt-24 border border-border bg-surface p-5 sm:p-7"
                            >
                                <PushNotificationsSection
                                    publicKey={pushPublicKey}
                                />
                            </section>
                        )}

                        <section
                            id="install"
                            className="scroll-mt-24 border border-border bg-surface p-5 sm:p-7"
                        >
                            <InstallAppSection />
                        </section>

                        <section
                            id="danger"
                            className="scroll-mt-24 border border-danger bg-surface p-5 sm:p-7"
                        >
                            <DeleteUserForm />
                        </section>
                    </div>
                </div>
            </main>
        </AuthenticatedLayout>
    );
}
