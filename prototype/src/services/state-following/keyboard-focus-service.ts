/**
 * The keyboard focus service: moves the keyboard focus where the state asks.
 *
 * Some actions need the focus to go somewhere: into the name input when a "+" button is pressed, to the next
 * item when ArrowDown is pressed in a tree, to the neighboring tab when a tab is closed. The update functions
 * can't move the focus (they never touch the page), so they leave a request in the state
 * (`ApplicationState.focusRequest`), and this service carries it out.
 *
 * It must be started AFTER the page rendering service. The store calls its listeners in the order they
 * subscribed, and the element to focus often does not exist until the page has been drawn for the new state.
 */
import type { StateFollowingServiceStarter } from '../kinds-of-service';

/** Starts moving the keyboard focus to where the state asks for it. */
export const startKeyboardFocusService: StateFollowingServiceStarter = store => {
    store.subscribeToStateChanges((newState, previousState) => {
        const focusRequest = newState.focusRequest;
        // A request is a new object every time one is made. If the object is the same as before,
        // the action that just happened asked for nothing, and the focus stays where the user has it.
        const isNewFocusRequest = focusRequest !== null && focusRequest !== previousState.focusRequest;
        if (isNewFocusRequest) {
            document.getElementById(focusRequest.elementId)?.focus();
        }
    });
};
