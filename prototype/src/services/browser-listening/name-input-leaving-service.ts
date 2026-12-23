/**
 * The name input leaving service: gives up the naming of a new tree item when the user leaves the name input
 * of a tree, by clicking or by tabbing somewhere else.
 *
 * (Enter and Escape are not its business: those are key presses in the input, and the input's view
 * dispatches an action for each. See `newTreeItemNameInputView`, in src/views/folder-tree-view.ts.)
 *
 * WHY THIS IS A SERVICE, AND NOT A LISTENER IN THE INPUT'S VIEW
 *
 * For a view's listener, an event means one thing, and the listener says so at once with an action.
 * The input losing the keyboard focus is not like that. Whether it means "the user gave up" is only known
 * later, after other events of the browser, and by looking at the page:
 *
 *   - it has to WAIT for the click that took the focus away to be over (see below);
 *   - it has to REMEMBER, meanwhile, whether a mouse button is down;
 *   - it has to LOOK AT THE PAGE afterwards, to see whether the user is back in the input.
 *
 * A view waits for nothing, remembers nothing, and reads no more of the page than the event it was sent.
 * Those three things are what services are for.
 *
 * WHY IT WAITS FOR THE END OF THE CLICK
 *
 * A click is made of two moments: the button goes down, then it comes up. The browser moves the keyboard
 * focus when the button goes DOWN, and sends the "click" event when it comes UP, to the element that is
 * under the pointer at that moment.
 *
 * If the naming were given up as soon as the input loses the focus, the input's row would disappear between
 * the two moments of the click, the rows below would move up, and the click would land on another row than
 * the one the user pressed, or on none. So the naming is given up once the press is over, and its click
 * has been delivered with the page still as it was when the button went down.
 *
 * The browser has no way to ask "is a button down?", so the service listens to every press and release
 * on the page and keeps track.
 *
 * WHAT KIND OF SERVICE THIS IS
 *
 * A browser-listening service: it does not follow the state, it listens to events of the browser, and
 * dispatches the action that they call for. So it is given `dispatchAction` and not the store.
 * (The two kinds of service are defined in src/services/kinds-of-service.ts.)
 */
import { LAYERS, type Layer } from '../../domain/layers';
import { getNewTreeItemNameInputId } from '../../state/focus-request-element-ids';
import type { BrowserListeningServiceStarter } from '../kinds-of-service';

/**
 * The events that end a press. Normally it is "mouseup", but not always:
 *
 *   - "dragend" and "drop": when the press turns into a drag (of a tree row), the browser sends no "mouseup"
 *     at all. The drag ends with "dragend", which is sent to the element that was dragged. Both are needed,
 *     because "dragend" does not always get here: after a drop the tree is drawn again with the moved tree item
 *     in its new folder, the row that was dragged is no longer in the page, and an event sent to an element
 *     that is out of the page reaches nothing else. "drop" comes first, and is sent to where the tree item landed.
 *   - "contextmenu": on some systems, a press of the secondary button opens the context menu when the button
 *     goes down, and the menu takes the "mouseup" for itself.
 *
 * Ending a press that had already ended does no harm, so an event too many in this list costs nothing,
 * while an event missing leaves the service believing that a button is down until the next click.
 *
 * Mouse events are enough for a finger or a pen too: for those, browsers send the mouse events of a tap
 * (mousedown, mouseup, click) as well.
 */
const EVENT_TYPES_THAT_END_A_PRESS = ['mouseup', 'dragend', 'drop', 'contextmenu'] as const;

/**
 * The last argument of `addEventListener` that makes a listener run in the "capture" phase: before the
 * listeners of the element that the event is sent to. The service then already knows about a press or
 * a release when anything else reacts to it, and no element can hide an event from it by stopping the event.
 */
const LISTEN_IN_CAPTURE_PHASE = true;

/**
 * Starts watching for the user leaving a name input.
 *
 * @param drawnPage the page. The service uses its `applicationElement`, the element that the application
 *                  is drawn into: the name inputs come and go inside it, so the service listens on this
 *                  element, which stays, and is told about every input that loses the focus inside it.
 */
export const startNameInputLeavingService: BrowserListeningServiceStarter = (dispatchAction, drawnPage) => {
    const runAfterCurrentPointerPressEnds = startKeepingTrackOfPointerPresses();

    // "focusout" is sent to an element when it loses the keyboard focus, like "blur". Unlike "blur",
    // it is then sent to every element around it too, which is what lets this one listener, on the
    // element around the whole application, hear about an input that was not in the page when the service started.
    drawnPage.applicationElement.addEventListener('focusout', event => {
        const layer = getLayerOfNameInput(event.target);
        if (layer === undefined) {
            return; // what lost the focus is not a name input
        }

        // The input also "loses the focus" when the user goes to another window or another browser tab.
        // That is not giving up: the name is still there when they come back.
        if (!document.hasFocus()) {
            return;
        }

        runAfterCurrentPointerPressEnds(() => {
            // Meanwhile the click may have been on a "+" button, and then the naming goes on: on the same
            // button, the input has the focus again; on another one, a new input took its place and
            // has the focus. In every other case the naming is given up.
            //
            // The input is looked up in the page as it is NOW, by its id, rather than remembered from
            // the moment it lost the focus. That input may be out of the page by now without the naming
            // being over: when the click collapsed the folder that the input was in, for example.
            const nameInputNowInPage = document.getElementById(getNewTreeItemNameInputId(layer));
            const isUserBackInNameInput = nameInputNowInPage !== null && nameInputNowInPage === document.activeElement;
            if (!isUserBackInNameInput) {
                // (If the naming is over already, because the name was accepted, this action changes nothing.)
                dispatchAction({ type: 'cancelNamingNewTreeItem', layer, keyboardFocus: 'stays-where-the-user-put-it' });
            }
        });
    });
};

/**
 * The layer whose name input this is, or `undefined` when it is something else than a name input.
 * A name input is recognized by its id: each layer's tree has at most one, and its id says the layer.
 *
 * @param eventTarget what an event was sent to.
 */
function getLayerOfNameInput(eventTarget: EventTarget | null): Layer | undefined {
    if (!(eventTarget instanceof Element)) {
        return undefined;
    }
    return LAYERS.find(layer => getNewTreeItemNameInputId(layer) === eventTarget.id);
}

/**
 * Starts keeping track, on the whole page, of whether a mouse button is being held down.
 *
 * @returns `runAfterCurrentPointerPressEnds(functionToRun)`: runs a function once the press that is in progress
 *          is over AND its click has been delivered. If no button is down, the function runs right away.
 *          Either way it is called exactly once.
 */
function startKeepingTrackOfPointerPresses(): (functionToRun: () => void) => void {
    /** Whether a button is held down right now. Kept up to date by the listeners below. */
    let isPointerPressed = false;

    addEventListener('mousedown', () => isPointerPressed = true, LISTEN_IN_CAPTURE_PHASE);
    for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
        addEventListener(eventType, () => isPointerPressed = false, LISTEN_IN_CAPTURE_PHASE);
    }

    return function runAfterCurrentPointerPressEnds(functionToRun) {
        if (!isPointerPressed) {
            functionToRun();
            return;
        }

        const handleEndOfPress = () => {
            for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
                removeEventListener(eventType, handleEndOfPress, LISTEN_IN_CAPTURE_PHASE);
            }
            // The browser sends "click" right after "mouseup". A timer with no delay runs after the browser
            // is done with the events it is sending now, so the click is delivered first, with the page still
            // as it was when the button went down.
            setTimeout(functionToRun);
        };
        for (const eventType of EVENT_TYPES_THAT_END_A_PRESS) {
            addEventListener(eventType, handleEndOfPress, LISTEN_IN_CAPTURE_PHASE);
        }
    };
}
