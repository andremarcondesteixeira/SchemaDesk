/**
 * Asking for the keyboard focus, which several update files in this folder do after a change that would
 * otherwise leave the focus on an element that is gone, or far from what the user is doing.
 *
 * It is in a file of its own because it changes for one reason only: the way the state asks for the focus
 * (`ApplicationState.focusRequest`) changing.
 *
 * Like every function in src/state/, this one is pure: it returns a new state and leaves the state
 * it was given as it was.
 */
import type { ApplicationState } from '../application-state';
import type { FocusableElementId } from '../focus-request-element-ids';

/**
 * The state, asking for the keyboard focus to be moved to the element with this id.
 * Nothing moves here: the keyboard focus service does it after the page is drawn (see `FocusRequest`).
 *
 * @param elementId built with one of the functions of focus-request-element-ids.ts; or, for a tree item,
 *                  the item's own id, which is also the id of its element.
 */
export function requestFocusOnElement(state: ApplicationState, elementId: FocusableElementId): ApplicationState {
    return { ...state, focusRequest: { elementId } };
}
