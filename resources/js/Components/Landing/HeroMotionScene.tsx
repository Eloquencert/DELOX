export default function HeroMotionScene() {
    return (
        <div
            className="hero-motion-frame relative aspect-[4/3] w-full overflow-hidden border-2 border-[var(--border-color)] bg-[var(--bg-surface)]"
            aria-label="Neo-brutalist workspace architecture visualization"
        >
            <div className="absolute inset-x-0 top-0 flex h-9 items-center justify-between border-b-2 border-[var(--border-color)] px-3">
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                    DELOX / SYNC
                </span>
                <span className="flex items-center gap-2 font-mono text-[9px] uppercase text-[var(--text-secondary)]">
                    <span className="hero-status-dot size-2 bg-[#CCFF00]" />
                    LIVE
                </span>
            </div>

            <svg
                viewBox="0 0 640 480"
                className="absolute inset-x-0 bottom-0 h-[calc(100%-2.25rem)] w-full"
                role="img"
                aria-hidden="true"
            >
                <path d="M120 330H520" stroke="var(--border-color)" strokeWidth="2" />
                <path d="M320 78V330" stroke="var(--border-color)" strokeWidth="2" />
                <path d="M120 330L320 174L520 330" fill="none" stroke="var(--border-color)" strokeWidth="2" />
                <rect x="282" y="136" width="76" height="76" fill="var(--accent-highlight)" stroke="var(--border-color)" strokeWidth="2" />
                <rect x="92" y="292" width="96" height="76" fill="var(--bg-elevated)" stroke="var(--border-color)" strokeWidth="2" />
                <rect x="452" y="292" width="96" height="76" fill="var(--bg-elevated)" stroke="var(--border-color)" strokeWidth="2" />
            </svg>

            <div className="hero-block hero-block-one absolute left-[12%] top-[29%] size-16 border-2 border-[var(--border-color)] bg-[var(--accent-primary)]" />
            <div className="hero-block hero-block-two absolute right-[14%] top-[43%] size-20 border-2 border-[var(--border-color)] bg-[var(--accent-highlight)]" />
            <div className="hero-block hero-block-three absolute bottom-[10%] left-[43%] h-12 w-28 border-2 border-[var(--border-color)] bg-[var(--bg-elevated)]" />

            <span className="absolute bottom-3 left-3 font-mono text-[8px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                [01] ARCHITECTURE
            </span>
        </div>
    );
}
