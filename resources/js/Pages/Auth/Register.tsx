import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { useTranslation } from '@/lib/i18n';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

export default function Register() {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirmation, setShowPasswordConfirmation] =
        useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title={t('auth.register_title')} />

            <div className="mb-7">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                    {t('auth.create_account')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                    {t('auth.register_description')}
                </p>
            </div>

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="name" value={t('common.full_name')} />

                    <TextInput
                        id="name"
                        name="name"
                        value={data.name}
                        placeholder={t('common.name_placeholder')}
                        className="mt-1 block w-full"
                        autoComplete="name"
                        isFocused={true}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                    />

                    <InputError message={errors.name} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="email" value={t('common.email')} />

                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        placeholder={t('common.email_placeholder')}
                        className="mt-1 block w-full"
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                        required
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
                            autoComplete="new-password"
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                            required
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
                    <p className="mt-1.5 text-xs text-ink-muted">
                        {t('auth.password_hint')}
                    </p>

                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel
                        htmlFor="password_confirmation"
                        value={t('common.confirm_password')}
                    />

                    <div className="relative mt-1">
                        <TextInput
                            id="password_confirmation"
                            type={
                                showPasswordConfirmation
                                    ? 'text'
                                    : 'password'
                            }
                            name="password_confirmation"
                            value={data.password_confirmation}
                            placeholder={t('common.confirm_password_placeholder')}
                            className="block w-full pr-11"
                            autoComplete="new-password"
                            onChange={(e) =>
                                setData(
                                    'password_confirmation',
                                    e.target.value,
                                )
                            }
                            required
                        />
                        <button
                            type="button"
                            onClick={() =>
                                setShowPasswordConfirmation(
                                    (visible) => !visible,
                                )
                            }
                            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink"
                            aria-label={t(
                                showPasswordConfirmation
                                    ? 'common.hide_password'
                                    : 'common.show_password',
                            )}
                        >
                            {showPasswordConfirmation ? (
                                <EyeOff size={17} aria-hidden="true" />
                            ) : (
                                <Eye size={17} aria-hidden="true" />
                            )}
                        </button>
                    </div>

                    <InputError
                        message={errors.password_confirmation}
                        className="mt-2"
                    />
                </div>

                <div className="mt-5">
                    <PrimaryButton className="w-full" disabled={processing}>
                        {t('auth.register_title')}
                    </PrimaryButton>
                </div>
                <p className="mt-5 text-center text-sm text-ink-muted">
                    {t('auth.have_account')}{' '}
                    <Link
                        href={route('login')}
                        className="font-semibold text-ink underline underline-offset-4 hover:no-underline"
                    >
                        {t('auth.sign_in')}
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
