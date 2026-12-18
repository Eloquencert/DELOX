import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { useTranslation } from '@/lib/i18n';
import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

export default function ConfirmPassword() {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title={t('auth.confirm_title')} />

            <div className="mb-6">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">
                    {t('auth.confirm_heading')}
                </h1>
                <p className="mt-2 text-sm leading-6 text-ink-muted">
                    {t('auth.confirm_description')}
                </p>
            </div>

            <form onSubmit={submit}>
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
                            isFocused={true}
                            onChange={(e) => setData('password', e.target.value)}
                        />
                        <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink" aria-label={t(showPassword ? 'common.hide_password' : 'common.show_password')}>
                            {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                        </button>
                    </div>

                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-5">
                    <PrimaryButton className="w-full" disabled={processing}>
                        {t('auth.confirm')}
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
