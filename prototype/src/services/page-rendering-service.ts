/**
 * The page rendering service: keeps the page showing the current state.
 *
 * WHAT A SERVICE IS
 *
 * A service is something that is started once, when the application starts, and then keeps doing its job
 * for as long as the page is open. Every file of this folder is a service, and each has one job.
 *
 * Services are where the application meets the browser outside of drawing elements: putting elements in
 * the page, moving the keyboard focus, running timers, measuring the page, watching the mouse.
 * That is the difference with a view. A view is a function that describes the page and remembers nothing;
 * a service lives on, may remember things, and ACTS on the browser.
 *
 * Most services work the same way: they ask the store to be told when the state changes, look at what
 * changed, and do their job. Some also dispatch actions, to tell the state what happened in the browser.
 *
 * THIS SERVICE draws the page: once when it starts, and again after every action that changed the state.
 */
import { updateElementInPage } from '../dom/update-element-in-page';
import type { ApplicationState } from '../state/application-state';
import type { ApplicationStore } from '../state/application-store';
import { applicationView } from '../views/application-view';

/**
 * Starts drawing the page.
 *
 * @param applicationElement the element of the page that the application is drawn into.
 *                           It must be the element that `applicationView` describes: a <div> with the same id.
 */
export function startPageRenderingService(store: ApplicationStore, applicationElement: Element): void {
    const renderPage = (state: ApplicationState) => {
        // The views build a description of the whole page for this state...
        const wantedApplicationElement = applicationView(state, store.dispatch);
        // ...and the page is changed where it differs from that description, and nowhere else
        updateElementInPage(applicationElement, wantedApplicationElement);
    };

    renderPage(store.getCurrentState());
    store.subscribeToStateChanges(renderPage);
}
