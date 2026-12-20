import ApplicationLogo from '@/Components/ApplicationLogo';
import HeroMotionScene from '@/Components/Landing/HeroMotionScene';
import LocaleSwitcher from '@/Components/LocaleSwitcher';
import ThemeToggle from '@/Components/ThemeToggle';
import { useTranslation } from '@/lib/i18n';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    Clock3,
    Users,
    Zap,
} from 'lucide-react';

const features = [
    { icon: Users, label: 'welcome.made_for_teams' },
    { icon: Zap, label: 'welcome.real_time' },
    { icon: Clock3, label: 'welcome.less_busywork' },
];

export default function Welcome() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('welcome.title')} />
            <div className="delox-grid-texture relative min-h-screen overflow-hidden bg-canvas text-ink">
                <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
                    <header className="flex h-20 items-center justify-between border-b border-border">
                        <Link
                            href="/"
                            aria-label="delox"
                            className="-ml-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:-ml-4"
                        >
                            <ApplicationLogo className="h-8 w-24 sm:h-10 sm:w-32" />
                        </Link>
                        <nav
                            aria-label={t('common.actions')}
                            className="flex items-center gap-2 sm:gap-3"
                        >
                            <LocaleSwitcher />
                            <ThemeToggle />
                            <Link
                                href={route('login')}
                                className="hidden h-10 min-w-20 items-center justify-center rounded-xl px-2 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:inline-flex"
                            >
                                {t('welcome.sign_in')}
                            </Link>
                            <Link
                                href={route('register')}
                                className="hidden h-10 min-w-36 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink-body hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:inline-flex"
                            >
                                {t('welcome.get_started')}
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        </nav>
                    </header>

                    <main>
                        <section className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
                            <div className="@container w-full min-w-0 max-w-xl">
                                <div className="mb-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-body">
                                    <span className="size-2 bg-highlight ring-1 ring-border" />
                                    {t('welcome.badge')}
                                </div>
                                <h1 className="text-[min(8.6cqi,3.25rem)] font-extrabold leading-[1.12] text-ink">
                                    <span className="block whitespace-nowrap">
                                        {t('welcome.hero_line_one')}
                                    </span>
                                    <span className="block whitespace-nowrap">
                                        {t('welcome.hero_line_two')}
                                    </span>
                                    <span className="mt-1 block w-fit whitespace-nowrap bg-highlight px-[0.2em] text-highlight-text">
                                        {t('welcome.hero_line_three')}
                                    </span>
                                </h1>
                                <p className="mt-6 min-h-28 max-w-lg text-base leading-7 text-ink-muted sm:min-h-21 sm:text-lg">
                                    {t('welcome.hero_description')}
                                </p>
                                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                                    <Link
                                        href={route('register')}
                                        className="inline-flex h-12 min-w-60 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-accent-text hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                                    >
                                        {t('welcome.create_workspace')}
                                        <ArrowRight
                                            size={16}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                    <Link
                                        href={route('login')}
                                        className="py-2 text-sm font-semibold text-ink underline underline-offset-4 hover:no-underline sm:hidden"
                                    >
                                        {t('welcome.sign_in')}
                                    </Link>
                                    <span className="hidden items-center gap-2 text-sm text-ink-muted sm:inline-flex">
                                        <Check size={16} aria-hidden="true" />
                                        {t('welcome.simple_start')}
                                    </span>
                                </div>
                                <ul className="mt-10 grid gap-3 border-t border-border pt-6 text-sm text-ink-muted sm:grid-cols-3 sm:gap-4">
                                    {features.map(({ icon: Icon, label }) => (
                                        <li
                                            key={label}
                                            className="flex min-h-5 items-start gap-2 leading-5 sm:min-h-10"
                                        >
                                            <Icon
                                                size={16}
                                                className="mt-0.5 shrink-0 text-ink"
                                                aria-hidden="true"
                                            />
                                            {t(label)}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="relative mx-auto w-full max-w-2xl">
                                <HeroMotionScene />
                            </div>
                        </section>

                        <footer className="border-t border-border py-8">
                            <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
                                <p className="text-sm font-medium text-ink-muted">
                                    {t('welcome.footer')}
                                </p>
                                <nav
                                    aria-label={t('common.footer')}
                                    className="flex items-center gap-5 text-xs font-medium text-ink-muted"
                                >
                                    <a
                                        href="#privacy"
                                        className="hover:text-ink"
                                    >
                                        {t('welcome.privacy')}
                                    </a>
                                    <a
                                        href="#terms"
                                        className="hover:text-ink"
                                    >
                                        {t('welcome.terms')}
                                    </a>
                                    <a
                                        href="mailto:hello@delox.app"
                                        className="hover:text-ink"
                                    >
                                        {t('welcome.contact')}
                                    </a>
                                    <span className="tabular-nums">
                                        © {new Date().getFullYear()} Delox
                                    </span>
                                </nav>
                            </div>
                        </footer>
                    </main>
                </div>
            </div>
        </>
    );
}
