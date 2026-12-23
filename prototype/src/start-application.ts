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
 *   3. When the user does something, a view dispatches an ACTION: a small object that asks for something
 *      to be done to the state ("close this entry's tab").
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
import { findPanelElements } from './services/drawn-page';
import { drawEmptyPanels } from './services/empty-panels-drawing';
import type { BrowserListeningServiceStarter, StateFollowingServiceStarter } from './services/kinds-of-service';
import { measurePanelWidths } from './services/panel-width-measurement';
import { startEntryTabScrollingService } from './services/state-following/entry-tab-scrolling-service';
import { startFolderAutoExpandingService } from './services/state-following/folder-auto-expanding-service';
import { startKeyboardFocusService } from './services/state-following/keyboard-focus-service';
import { startPageRenderingService } from './services/state-following/page-rendering-service';
import { startPanelWidthMeasuringAfterWidthRequestService } from './services/state-following/panel-width-measuring-after-width-request-service';
import { createApplicationStore, type ApplicationStore } from './state/application-store';

/**
 * The state-following services: the ones that are told of every change of the state, and are given the store.
 *
 * The page rendering service is one of them, and is not in this list: it is started before all the others,
 * by itself, because the others are started with the page that it returns (see `startApplication` below).
 *
 * After each action, the store tells the services in the order they were started: the page rendering
 * service first, then these, in the order of this list. None of these four depends on another of them.
 *
 * The type of the list is what keeps a browser-listening service out of it: see src/services/kinds-of-service.ts.
 */
const STATE_FOLLOWING_SERVICE_STARTERS_AFTER_PAGE_RENDERING: readonly StateFollowingServiceStarter[] = [
    startKeyboardFocusService,
    startEntryTabScrollingService,
    startFolderAutoExpandingService,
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
export function startApplication(applicationElement: HTMLElement): ApplicationStore {
    // THE PANELS ARE MEASURED BEFORE THERE IS A STATE. The state holds the widths that the panels have on
    // screen, and it has no way to say "not known yet": so the panels are drawn empty, measured, and
    // the first state is made with what was measured.
    drawEmptyPanels(applicationElement);
    const widthsOfEmptyPanels = measurePanelWidths(findPanelElements(applicationElement));
    const store = createApplicationStore(widthsOfEmptyPanels);

    // THE PAGE RENDERING SERVICE IS STARTED FIRST, and these lines can't be written in another order.
    // Every other service works on the page that this one draws, so every other service is started with
    // a `DrawnPage`, and this call is the only place to get one (see src/services/drawn-page.ts).
    const drawnPage = startPageRenderingService(store, applicationElement);

    for (const startStateFollowingService of STATE_FOLLOWING_SERVICE_STARTERS_AFTER_PAGE_RENDERING) {
        startStateFollowingService(store, drawnPage);
    }

    for (const startBrowserListeningService of BROWSER_LISTENING_SERVICE_STARTERS) {
        startBrowserListeningService(store.dispatch, drawnPage);
    }

    return store;
}
