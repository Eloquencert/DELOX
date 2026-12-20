import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { useTranslation } from '@/lib/i18n';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title={t('auth.login_title')} />

            <div className="mb-7">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                    {t('auth.welcome_back')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                    {t('auth.login_description')}
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-xl bg-highlight px-4 py-3 text-sm font-medium text-highlight-text">
                    {status}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="email" value={t('common.email')} />

                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        placeholder={t('common.email_placeholder')}
                        className="mt-1 block w-full"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel
                        htmlFor="password"
                        value={t('common.password')}
                    />

                    <div className="relative mt-1">
                        <TextInput
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            placeholder={t('common.password_placeholder')}
                            className="block w-full pr-11"
                            autoComplete="current-password"
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                        />
                        <button
                            type="button"
                            onClick={() =>
                                setShowPassword((visible) => !visible)
                            }
                            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink"
                            aria-label={t(
                                showPassword
                                    ? 'common.hide_password'
                                    : 'common.show_password',
                            )}
                        >
                            {showPassword ? (
                                <EyeOff size={17} aria-hidden="true" />
                            ) : (
                                <Eye size={17} aria-hidden="true" />
                            )}
                        </button>
                    </div>

                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-4 flex items-center justify-between">
                    <label className="flex items-center">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) =>
                                setData(
                                    'remember',
                                    (e.target.checked || false) as false,
                                )
                            }
                        />
                        <span className="ms-2 text-sm text-ink-body">
                            {t('auth.remember_me')}
                        </span>
                    </label>
                    {canResetPassword && (
                        <Link
                            href={route('password.request')}
                            className="rounded-md text-sm font-medium text-ink-muted underline decoration-sand decoration-2 underline-offset-4 transition hover:text-ink focus:outline-none focus:ring-2 focus:ring-accent-primary focus:ring-offset-2"
                        >
                            {t('auth.forgot_password')}
                        </Link>
                    )}
                </div>

                <div className="mt-5">
                    <PrimaryButton className="w-full" disabled={processing}>
                        {t('auth.login_title')}
                    </PrimaryButton>
                </div>
                <p className="mt-5 text-center text-sm text-ink-muted">
                    {t('auth.no_account')}{' '}
                    <Link
                        href={route('register')}
                        className="font-semibold text-ink underline underline-offset-4 hover:no-underline"
                    >
                        {t('auth.sign_up')}
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
