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

export default function Welcome() {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('welcome.title')} />
            <div className="delox-grid-texture relative min-h-screen overflow-hidden bg-canvas text-ink">

                <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
                    <header className="flex h-20 items-center justify-between border-b border-border/80">
                        <Link
                            href="/"
                            aria-label="delox"
                            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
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
                                className="hidden rounded-xl px-2 py-2 text-sm font-semibold text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:inline-flex"
                            >
                                {t('welcome.sign_in')}
                            </Link>
                            <Link
                                href={route('register')}
                                className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-semibold text-ink-body transition hover:bg-sand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
                            >
                                {t('welcome.get_started')}
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        </nav>
                    </header>

                    <main>
                        <section className="grid items-center gap-14 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:py-28">
                            <div className="max-w-xl">
                                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sage/40 bg-surface/70 px-3.5 py-2 text-xs font-semibold tracking-wide text-ink-body shadow-sm">
                                    <span className="size-2 rounded-full bg-sage" />
                                    {t('welcome.badge')}
                                </div>
                                <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-5xl lg:text-6xl">
                                    {t('welcome.hero_title_prefix')}{' '}
                                    <span className="relative inline-block max-w-full whitespace-normal">
                                        {t('welcome.hero_title_accent')}
                                        <span
                                            aria-hidden="true"
                                            className="absolute -bottom-1 left-0 -z-10 h-3 w-full rounded-full bg-sand/50"
                                        />
                                    </span>
                                </h1>
                                <p className="mt-6 max-w-lg text-base leading-7 text-ink-muted sm:text-lg">
                                    {t('welcome.hero_description')}
                                </p>
                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    <Link
                                        href={route('register')}
                                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-accent-text shadow-[0_8px_24px_rgba(143,168,155,0.28)] transition hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2"
                                    >
                                        {t('welcome.create_workspace')}
                                        <ArrowRight
                                            size={16}
                                            aria-hidden="true"
                                        />
                                    </Link>
                                    <span className="inline-flex items-center gap-2 px-2 text-sm text-ink-muted">
                                        <Check
                                            size={15}
                                            className="text-[#557c70]"
                                            aria-hidden="true"
                                        />
                                        {t('welcome.simple_start')}
                                    </span>
                                </div>
                                <div className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-border/80 pt-6 text-sm text-ink-muted">
                                    <span className="inline-flex items-center gap-2">
                                        <Users
                                            size={16}
                                            className="text-ink-body"
                                            aria-hidden="true"
                                        />
                                        {t('welcome.made_for_teams')}
                                    </span>
                                    <span className="inline-flex items-center gap-2">
                                        <Zap
                                            size={16}
                                            className="text-ink-body"
                                            aria-hidden="true"
                                        />
                                        {t('welcome.real_time')}
                                    </span>
                                    <span className="inline-flex items-center gap-2">
                                        <Clock3
                                            size={16}
                                            className="text-ink-body"
                                            aria-hidden="true"
                                        />
                                        {t('welcome.less_busywork')}
                                    </span>
                                </div>
                            </div>

                            <div className="relative mx-auto w-full max-w-2xl">
                                <HeroMotionScene />
                            </div>
                        </section>

                        <footer className="border-t border-border/80 py-8">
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
                                        className="transition hover:text-ink"
                                    >
                                        {t('welcome.privacy')}
                                    </a>
                                    <a
                                        href="#terms"
                                        className="transition hover:text-ink"
                                    >
                                        {t('welcome.terms')}
                                    </a>
                                    <a
                                        href="mailto:hello@delox.app"
                                        className="transition hover:text-ink"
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
