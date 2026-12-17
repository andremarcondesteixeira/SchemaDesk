/**
 * The page rendering service: keeps the page showing the current state.
 *
 * WHAT A SERVICE IS
 *
 * A service is something that is started once, when the application starts, and then keeps doing its job
 * for as long as the page is open. Each service has one job.
 *
 * Services are where the application meets the browser outside of drawing elements: putting elements in
 * the page, moving the keyboard focus, running timers, measuring the page, watching the mouse.
 * That is the difference with a view. A view is a function that describes the page and remembers nothing;
 * a service lives on, may remember things, and ACTS on the browser.
 *
 * WHAT A STATE-FOLLOWING SERVICE IS
 *
 * Every file of this folder is a state-following service: it asks the store to be told when the state
 * changes, looks at what changed, and does its job. Some also dispatch actions, to tell the state what
 * came of it (a timer ran out, the page was measured). The other kind of service, in
 * src/services/browser-listening/, is woken by the browser and never sees the state.
 * The two kinds are defined in src/services/kinds-of-service.ts.
 *
 * THIS SERVICE draws the page: once when it starts, and again after every action that changed the state.
 *
 * IT IS THE FIRST SERVICE TO BE STARTED, and the compiler sees to it. The other services work on the page
 * that this one draws: they focus an element of it, measure it, listen inside it. So each of them is
 * started with a `DrawnPage`, and this service is the only place to get one: it returns it when it starts.
 * (See src/services/drawn-page.ts.) Being started first also makes it the first that the store tells of
 * a change of the state, so the page is already drawn for the new state when the other services are told.
 */
import { updateElementInPage } from '../../dom/update-element-in-page';
import type { ApplicationState } from '../../state/application-state';
import { applicationView } from '../../views/application-view';
import { createDrawnPage } from '../drawn-page';
import type { PageRenderingServiceStarter } from '../kinds-of-service';

/**
 * Starts drawing the page.
 *
 * @param applicationElement the element of the page that the application is drawn into.
 *                           It must be the element that `applicationView` describes: a <div> with the same id.
 * @returns the page it has drawn. The other services are started with it.
 */
export const startPageRenderingService: PageRenderingServiceStarter = (store, applicationElement) => {
    const renderPage = (state: ApplicationState) => {
        // The views build a description of the whole page for this state...
        const wantedApplicationElement = applicationView(state, store.dispatch);
        // ...and the page is changed where it differs from that description, and nowhere else
        updateElementInPage(applicationElement, wantedApplicationElement);
    };

    renderPage(store.getCurrentState());
    store.subscribeToStateChanges(renderPage);

    // The page has been drawn, so its elements can be found and handed to the other services
    return createDrawnPage(applicationElement);
};
