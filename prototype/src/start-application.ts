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
 *      and tells the STATE-FOLLOWING SERVICES (src/services/state-following/), which bring the browser
 *      up to date: the page is drawn again, the keyboard focus is moved, a timer is started.
 *
 * Not everything that happens in the browser arrives through a view. The BROWSER-LISTENING SERVICES
 * (src/services/browser-listening/) hear the rest (a panel got another size, the user left an input)
 * and dispatch an action for it, which enters the same loop at step 3.
 *
 * Nothing skips a step. A view never changes the page or the state by itself; the state is never changed
 * except by an action. That is what makes it possible to know why the page shows what it shows:
 * it shows the state, and the state only changes in `updateApplicationState`.
 */
import { startNameInputLeavingService } from './services/browser-listening/name-input-leaving-service';
import { startPanelWidthMeasuringAfterSizeChangeService } from './services/browser-listening/panel-width-measuring-after-size-change-service';
import type { BrowserListeningServiceStarter, StateFollowingServiceStarter } from './services/kinds-of-service';
import { startFolderAutoOpeningService } from './services/state-following/folder-auto-opening-service';
import { startKeyboardFocusService } from './services/state-following/keyboard-focus-service';
import { startPageRenderingService } from './services/state-following/page-rendering-service';
import { startPanelWidthMeasuringAfterWidthRequestService } from './services/state-following/panel-width-measuring-after-width-request-service';
import { createApplicationStore, type ApplicationStore } from './state/application-store';

/**
 * The state-following services: the ones that are told of every change of the state, and are given the store.
 *
 * THE ORDER OF THIS LIST MATTERS. The services are started in this order, and after each action the store
 * tells them in the order they were started. The page rendering service must be first: the services after
 * it work on the page it has just drawn (they focus an element of it, or measure it).
 *
 * The type of the list is what keeps a browser-listening service out of it: see src/services/kinds-of-service.ts.
 */
const STATE_FOLLOWING_SERVICE_STARTERS_IN_STARTING_ORDER: readonly StateFollowingServiceStarter[] = [
    startPageRenderingService,
    startKeyboardFocusService,
    startFolderAutoOpeningService,
    startPanelWidthMeasuringAfterWidthRequestService,
];

/**
 * The browser-listening services: the ones that hear about something from the browser and report it with
 * an action. They are given the function that dispatches, and not the store, so they can't read the state.
 *
 * The order of this list does not matter: these services are not among the store's listeners.
 */
const BROWSER_LISTENING_SERVICE_STARTERS: readonly BrowserListeningServiceStarter[] = [
    startPanelWidthMeasuringAfterSizeChangeService,
    startNameInputLeavingService,
];

/**
 * Starts the application in an element of the page.
 *
 * @param applicationElement the element that the application is drawn into: the <div id="app"> of prototype.html.
 * @returns the store. The page itself has no use for it; the tests use it to look at the state.
 */
export function startApplication(applicationElement: Element): ApplicationStore {
    const store = createApplicationStore();

    for (const startStateFollowingService of STATE_FOLLOWING_SERVICE_STARTERS_IN_STARTING_ORDER) {
        startStateFollowingService(store, applicationElement);
    }

    // These are started after the state-following services, so that the page has been drawn:
    // one of them measures panels that must be in the page.
    for (const startBrowserListeningService of BROWSER_LISTENING_SERVICE_STARTERS) {
        startBrowserListeningService(store.dispatch, applicationElement);
    }

    return store;
}
