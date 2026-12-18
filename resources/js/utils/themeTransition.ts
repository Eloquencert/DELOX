import { animateView } from 'motion-dom';

export async function toggleThemeWithWipe(
    event: React.MouseEvent<HTMLButtonElement>,
    onToggle: () => void,
) {
    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
    );

    if (!document.startViewTransition) {
        onToggle();
        return;
    }

    await animateView(
        () => {
            onToggle();
        },
        {
            duration: 0.4,
            ease: [0.28, 0.02, 0.1, 0.99],
        },
    ).new(
        {
            clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
        },
        { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    );
}
