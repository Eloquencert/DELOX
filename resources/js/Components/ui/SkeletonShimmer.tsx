import { motion } from 'motion/react';

export default function SkeletonShimmer({
    className = '',
}: {
    className?: string;
}) {
    return (
        <div
            className={`relative overflow-hidden rounded-xl bg-delox-stone/35 dark:bg-[#132F40] ${className}`}
            aria-hidden="true"
        >
            <motion.div
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-delox-cream/70 to-transparent dark:via-[#1A3B4F]/70"
                initial={{ x: '-120%' }}
                animate={{ x: '240%' }}
                transition={{
                    duration: 1.35,
                    repeat: Infinity,
                    ease: 'linear',
                }}
            />
        </div>
    );
}

export function BoardSkeleton() {
    return (
        <div className="grid min-w-max grid-cols-4 gap-4 px-6">
            {[0, 1, 2, 3].map((column) => (
                <div
                    key={column}
                    className="w-80 space-y-3 rounded-2xl border border-border bg-surface-subtle p-3"
                >
                    <SkeletonShimmer className="h-5 w-28" />
                    {[0, 1, 2, (column % 2)].map((card) => (
                        <SkeletonShimmer
                            key={card}
                            className="h-24 w-full"
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function WorkspaceHubSkeleton() {
    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((card) => (
                <div
                    key={card}
                    className="space-y-4 rounded-2xl border border-border bg-surface p-5"
                >
                    <SkeletonShimmer className="h-5 w-16" />
                    <SkeletonShimmer className="h-6 w-2/3" />
                    <SkeletonShimmer className="h-10 w-full" />
                </div>
            ))}
        </div>
    );
}

export function TaskDetailSkeleton() {
    return (
        <div className="space-y-5 p-6" aria-hidden="true">
            <SkeletonShimmer className="h-8 w-2/3" />
            <SkeletonShimmer className="h-28 w-full" />
            <div className="grid grid-cols-2 gap-3">
                <SkeletonShimmer className="h-12 w-full" />
                <SkeletonShimmer className="h-12 w-full" />
            </div>
            <SkeletonShimmer className="h-24 w-full" />
        </div>
    );
}
