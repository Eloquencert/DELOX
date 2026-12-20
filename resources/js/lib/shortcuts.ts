/** Compares the physical key, so shortcuts also work in a Cyrillic layout. */
export function isPlainKey(event: KeyboardEvent, code: string): boolean {
    return (
        event.code === code &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey
    );
}

export function isTyping(event: KeyboardEvent): boolean {
    return (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
            event.target.matches('input, textarea, select'))
    );
}

export function isDialogOpen(): boolean {
    return document.querySelector('[role="dialog"]') !== null;
}

/** True while a modal sits above a drawer, so Escape closes only the modal. */
export function isModalOpen(): boolean {
    return document.querySelector('[data-modal]') !== null;
}

export const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
