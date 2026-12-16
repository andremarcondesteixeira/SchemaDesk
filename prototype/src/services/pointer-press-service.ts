/**
 * The pointer press service: knows whether a mouse button is being held down right now,
 * and can run something as soon as it is released.
 *
 * WHY IT IS NEEDED
 *
 * A click is made of two moments: the button goes down, then it comes up. The browser moves the keyboard
 * focus when the button goes DOWN, and sends the "click" event when it comes UP, to the element that is
 * under the pointer at that moment.
 *
 * The name input of a tree gives up the naming when it loses the focus. If it did so at once, the input's
 * row would disappear between the two moments of the click, the rows below would move up, and the click
 * would land on another row than the one the user pressed. So the input waits until the press is over,
 * and this service is what tells it when.
 *
 * The browser has no way to ask "is a button down?", so the service listens to every press and release
 * on the page and keeps track.
 *
 * This is the one service that a view calls directly (`runAfterCurrentPointerPressEnds`), instead of
 * the service following the state. The reason is in the paragraph above: the waiting has to happen
 * between two browser events, before any action is dispatched.
 */

/**
 * The events that end a press. Normally it is "mouseup", but not always:
 *
 *   - "dragend" and "drop": when the press turns into a drag (of a tree row), the browser sends no "mouseup"
 *     at all. The drag ends with "dragend", which is sent to the element that was dragged. Both are needed,
 *     because "dragend" does not always get here: after a drop the tree is drawn again with the moved item
 *     in its new folder, the row that was dragged is no longer in the page, and an event sent to an element
 *     that is out of the page reaches nothing else. "drop" comes first, and is sent to where the item landed.
 *   - "contextmenu": on some systems, a press of the secondary button opens the context menu when the button
 *     goes down, and the menu takes the "mouseup" for itself.
 *
 * Ending a press that had already ended does no harm, so an event too many in this list costs nothing,
 * while an event missing leaves the service believing that a button is down until the next click.
 *
 * Mouse events are enough for a finger or a pen too: for those, browsers send the mouse events of a tap
 * (mousedown, mouseup, click) as well.
 */
const EVENT_TYPES_THAT_END_A_PRESS = ['mouseup', 'dragend', 'drop', 'contextmenu'];

/** Whether a button is held down right now. Kept up to date by the listeners that the service installs. */
let isPointerPressed = false;

/** Whether the service is running. Starting it a second time must not install the listeners a second time. */
let hasServiceStarted = false;

/** Starts keeping track of presses, on the whole page. */
export function startPointerPressService(): void {
    if (hasServiceStarted) {
        return;
    }
    hasServiceStarted = true;

    // The last argument, `true`, makes these listeners run in the "capture" phase: before the listeners
    // of the element that was pressed. So the service already knows about a press when anything else
    // reacts to it, and no element can hide an event from it by stopping the event.
    const listenInCapturePhase = true;
    addEventListener('mousedown', () => isPointerPressed = true, listenInCapturePhase);
    for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
        addEventListener(eventType, () => isPointerPressed = false, listenInCapturePhase);
    }
}

/**
 * Runs a function once the press that is in progress is over AND its click has been delivered.
 * If no button is down, the function runs right away.
 *
 * @param functionToRun what to do when the press is over. It is called exactly once.
 */
export function runAfterCurrentPointerPressEnds(functionToRun: () => void): void {
    if (!isPointerPressed) {
        functionToRun();
        return;
    }

    const listenInCapturePhase = true;
    const handleEndOfPress = () => {
        for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
            removeEventListener(eventType, handleEndOfPress, listenInCapturePhase);
        }
        // The browser sends "click" right after "mouseup". A timer with no delay runs after the browser
        // is done with the events it is sending now, so the click is delivered first, with the page still
        // as it was when the button went down.
        setTimeout(functionToRun);
    };
    for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
        addEventListener(eventType, handleEndOfPress, listenInCapturePhase);
    }
}
