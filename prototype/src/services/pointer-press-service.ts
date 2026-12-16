/** What ends a press: letting go, or the end of the drag that the press turned into */
const RELEASES = ['mouseup', 'dragend'];

/**
 * Whether a mouse button is held down right now (a finger or a pen on the screen counts:
 * browsers report a tap as a mouse press too). The page doesn't say, so this keeps track.
 */
let pressed = false;
let started = false;

/** Starts keeping track of presses. Starting twice changes nothing. */
export function startPointerPressService(): void {
    if (started) {
        return;
    }
    started = true;
    addEventListener('mousedown', () => pressed = true, true);
    RELEASES.forEach(type => addEventListener(type, () => pressed = false, true));
}

/**
 * Runs the function once the press in progress is over and its click was delivered;
 * right away if nothing is pressed.
 */
export function afterPress(run: () => void): void {
    if (!pressed) {
        run();
        return;
    }
    const released = () => {
        RELEASES.forEach(type => removeEventListener(type, released, true));
        setTimeout(run); // the click comes right after the release: let it through first
    };
    RELEASES.forEach(type => addEventListener(type, released, true));
}
