import { labelDotClasses } from '@/lib/labels';
import { TaskLabel } from '@/types/delox';

export default function LabelBadge({ label }: { label: TaskLabel }) {
    return (
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-border-subtle px-2 py-0.5 text-xs font-medium text-ink-body">
            <span
                className={`size-2 shrink-0 rounded-full ${labelDotClasses[label.color]}`}
                aria-hidden="true"
            />
            <span className="truncate">{label.name}</span>
        </span>
    );
}
