/**
 * `startApplication`: puts the parts of the application together and starts them.
 *
 * HOW THE APPLICATION WORKS
 *
 * Everything the page shows is in one object, the state. Data goes one way only, around a loop:
 *
 *        ┌──────────────────────────────────────────────────────────────────────────────┐
 *        ▼                                                                              │
 *      state ──► the views describe the page ──► the user does something ──► an action ─┘
 *                                                                            (the state is updated)
 *
 *   1. The STORE holds the state (src/state/).
 *   2. The page rendering service draws the page from the state, using the VIEWS (src/views/).
 *   3. When the user does something, a view dispatches an ACTION: a small object saying what happened.
 *   4. The store computes the next state from the current one and the action (`updateApplicationState`),
 *      and tells the SERVICES (src/services/), which bring the browser up to date: the page is drawn again,
 *      the keyboard focus is moved, a timer is started.
 *
 * Nothing skips a step. A view never changes the page or the state by itself; the state is never changed
 * except by an action. That is what makes it possible to know why the page shows what it shows:
 * it shows the state, and the state only changes in `updateApplicationState`.
 */
import { startFolderAutoOpeningService } from './services/folder-auto-opening-service';
import { startKeyboardFocusService } from './services/keyboard-focus-service';
import { startNameInputLeavingService } from './services/name-input-leaving-service';
import { startPageRenderingService } from './services/page-rendering-service';
import { startPanelWidthMeasuringAfterSizeChangeService } from './services/panel-width-measuring-after-size-change-service';
import { startPanelWidthMeasuringAfterWidthRequestService } from './services/panel-width-measuring-after-width-request-service';
import { createApplicationStore, type ApplicationStore } from './state/application-store';

/**
 * Starts the application in an element of the page.
 *
 * @param applicationElement the element that the application is drawn into: the <div id="app"> of prototype.html.
 * @returns the store. The page itself has no use for it; the tests use it to look at the state.
 */
export function startApplication(applicationElement: Element): ApplicationStore {
    const store = createApplicationStore();

    // THE ORDER MATTERS. After each action, the store tells the services in the order they were started.
    // The page rendering service must be first: the services after it work on the page it has just drawn
    // (they focus an element of it, or measure it).
    startPageRenderingService(store, applicationElement);
    startKeyboardFocusService(store);
    startFolderAutoOpeningService(store);
    startPanelWidthMeasuringAfterWidthRequestService(store);

    // These two do not follow the state: they listen to the browser, and dispatch an action to report what
    // happened there (a panel has another size, the user left a name input). They are not among the store's
    // listeners, so their place in the order makes no difference, as long as the page has been drawn:
    // the first one measures panels that must be in the page.
    startPanelWidthMeasuringAfterSizeChangeService(store.dispatch);
    startNameInputLeavingService(store, applicationElement);

    return store;
}
