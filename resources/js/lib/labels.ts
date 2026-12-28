import { LabelColor } from '@/types/delox';

/** Mirrors Label::COLORS on the server. */
export const labelColors: LabelColor[] = [
    'zinc',
    'red',
    'amber',
    'green',
    'sky',
    'violet',
    'pink',
];

export const labelDotClasses: Record<LabelColor, string> = {
    zinc: 'bg-zinc-500',
    red: 'bg-red-500',
    amber: 'bg-amber-500',
    green: 'bg-green-500',
    sky: 'bg-sky-500',
    violet: 'bg-violet-500',
    pink: 'bg-pink-500',
};
