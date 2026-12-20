import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { useTranslation } from '@/lib/i18n';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useTranslation();
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title={t('auth.forgot_title')} />

            <div className="mb-6">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                    {t('auth.forgot_heading')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                    {t('auth.forgot_description')}
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-xl bg-highlight px-4 py-3 text-sm font-medium text-highlight-text">
                    {status}
                </div>
            )}

            <form onSubmit={submit}>
                <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-semibold text-ink-body"
                >
                    {t('auth.email_address')}
                </label>
                <TextInput
                    id="email"
                    type="email"
                    name="email"
                    value={data.email}
                    placeholder={t('common.email_placeholder')}
                    className="mt-1 block w-full"
                    isFocused={true}
                    onChange={(e) => setData('email', e.target.value)}
                />

                <InputError message={errors.email} className="mt-2" />

                <div className="mt-5">
                    <PrimaryButton className="w-full" disabled={processing}>
                        {t('auth.send_reset_link')}
                    </PrimaryButton>
                </div>
            </form>

            <div className="mt-6 border-t border-border pt-5 text-center">
                <Link
                    href={route('login')}
                    className="text-sm font-semibold text-ink-body underline decoration-sand decoration-2 underline-offset-4 hover:text-ink"
                >
                    {t('auth.back_to_sign_in')}
                </Link>
            </div>
        </GuestLayout>
    );
}
