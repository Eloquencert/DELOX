import Modal from '@/Components/Modal';
import Kbd from '@/Components/ui/Kbd';
import { useTranslation } from '@/lib/i18n';
import { isMac } from '@/lib/shortcuts';
import { X } from 'lucide-react';
import { Fragment } from 'react';

interface ShortcutsModalProps {
    open: boolean;
    onClose: () => void;
}

export default function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
    const { t } = useTranslation();

    const groups = [
        {
            title: t('shortcuts.group_everywhere'),
            shortcuts: [
                {
                    keys: [isMac ? '⌘' : 'Ctrl', 'K'],
                    label: t('shortcuts.palette'),
                },
                { keys: ['?'], label: t('shortcuts.show') },
                { keys: ['Esc'], label: t('shortcuts.close') },
            ],
        },
        {
            title: t('shortcuts.group_board'),
            shortcuts: [
                { keys: ['C'], label: t('shortcuts.create_task') },
                { keys: ['/'], label: t('shortcuts.search_tasks') },
                { keys: ['Enter'], label: t('shortcuts.open_task') },
                {
                    keys: [t('shortcuts.space')],
                    label: t('shortcuts.grab_card'),
                },
                {
                    keys: ['←', '↑', '↓', '→'],
                    label: t('shortcuts.move_card'),
                    separate: true,
                },
            ],
        },
        {
            title: t('shortcuts.group_chat'),
            shortcuts: [
                { keys: ['Enter'], label: t('shortcuts.send') },
                { keys: ['Shift', 'Enter'], label: t('shortcuts.new_line') },
            ],
        },
    ];

    return (
        <Modal show={open} onClose={onClose} maxWidth="lg">
            <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
                <div>
                    <h2 className="text-lg font-bold text-ink">
                        {t('shortcuts.title')}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                        {t('shortcuts.description')}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('common.close')}
                    className="flex size-9 shrink-0 items-center justify-center text-ink-muted hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                    <X size={18} aria-hidden="true" />
                </button>
            </header>
            <div className="grid max-h-[70dvh] gap-6 overflow-y-auto px-6 py-5">
                {groups.map((group) => (
                    <section key={group.title}>
                        <h3 className="text-xs font-bold tracking-wide text-ink-muted">
                            {group.title}
                        </h3>
                        <dl className="mt-2 divide-y divide-border/30">
                            {group.shortcuts.map((shortcut) => (
                                <div
                                    key={shortcut.label}
                                    className="flex items-center justify-between gap-4 py-2"
                                >
                                    <dt className="text-sm text-ink-body">
                                        {shortcut.label}
                                    </dt>
                                    <dd className="flex shrink-0 items-center gap-1">
                                        {shortcut.keys.map((key, index) => (
                                            <Fragment key={key}>
                                                {index > 0 &&
                                                    !shortcut.separate && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="text-xs text-ink-muted"
                                                        >
                                                            +
                                                        </span>
                                                    )}
                                                <Kbd>{key}</Kbd>
                                            </Fragment>
                                        ))}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))}
            </div>
        </Modal>
    );
}
