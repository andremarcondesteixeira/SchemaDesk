/**
 * The store that the application uses: the general-purpose store of store.ts, holding an `ApplicationState`
 * and changed by `Action`s through `updateApplicationState`.
 */
import type { Action } from './actions';
import { INITIAL_APPLICATION_STATE, type ApplicationState } from './application-state';
import { createStore, type Store } from './store';
import { updateApplicationState } from './update-application-state';

/** The type of the application's store. The services receive it, to read the state and to dispatch actions. */
export type ApplicationStore = Store<ApplicationState, Action>;

/** Creates the application's store, holding the state the application starts with. */
export function createApplicationStore(): ApplicationStore {
    return createStore(INITIAL_APPLICATION_STATE, updateApplicationState);
}
