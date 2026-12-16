/**
 * The key that was pressed, or nothing if it came with Ctrl, Alt or the Meta key:
 * those combinations belong to the browser (Alt+ArrowLeft goes back a page).
 */
export function plainKey(event: KeyboardEvent): string | undefined {
    return event.ctrlKey || event.altKey || event.metaKey ? undefined : event.key;
}
