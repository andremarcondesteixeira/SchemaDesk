import type { AppState } from '../state/application-state';
import type { Store } from '../state/store';
import type { Action } from '../state/update-application-state';

/** Puts the keyboard focus on the element that the last action asked for (the state's `focus`). */
export function startKeyboardFocusService(store: Store<AppState, Action>): void {
    store.subscribe((state, previous) => {
        if (state.focus && state.focus !== previous.focus) {
            document.getElementById(state.focus.elementId)?.focus();
        }
    });
}
