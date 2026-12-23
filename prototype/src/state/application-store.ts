/**
 * The store that the application uses: the general-purpose store of store.ts, holding an `ApplicationState`
 * and changed by `Action`s through `updateApplicationState`.
 */
import type { Action } from './actions';
import { createInitialApplicationState, type ApplicationState, type MeasuredPanelWidths } from './application-state';
import { createStore, type Store } from './store';
import { updateApplicationState } from './update-application-state';

/**
 * The type of the application's store. The state-following services receive it, to read the state, follow
 * its changes and dispatch actions. (The browser-listening services receive only `dispatch`: see
 * src/services/kinds-of-service.ts.)
 */
export type ApplicationStore = Store<ApplicationState, Action>;

/**
 * Creates the application's store, holding the state the application starts with.
 *
 * @param measuredPanelWidths the widths of the two panels, measured in the page while they are still empty
 *                            (see `createInitialApplicationState`).
 */
export function createApplicationStore(measuredPanelWidths: MeasuredPanelWidths): ApplicationStore {
    return createStore(createInitialApplicationState(measuredPanelWidths), updateApplicationState);
}
