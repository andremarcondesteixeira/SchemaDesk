/**
 * Helpers for reading keyboard events.
 */

/**
 * The key that was pressed ('ArrowDown', 'Enter', 'a', ...), or `undefined` if it was pressed together with
 * Ctrl, Alt or the Meta key (the Windows key, or Command on a Mac).
 *
 * Those combinations belong to the browser and to the operating system: Alt+ArrowLeft goes back a page,
 * Ctrl+Home scrolls to the top. The application's own keys must not take them over, so the listeners for
 * the keys that move around (in a tree, in a row of tabs, on the resize handle) read the key through this
 * function, and do nothing when they get `undefined`.
 *
 * Shift is not checked: no key of the application has a different meaning with Shift.
 */
export function getKeyPressedWithoutModifiers(event: KeyboardEvent): string | undefined {
    const isModifierKeyHeld = event.ctrlKey || event.altKey || event.metaKey;
    return isModifierKeyHeld ? undefined : event.key;
}
