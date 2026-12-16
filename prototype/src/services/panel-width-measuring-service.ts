/**
 * The panel width measuring service: tells the state how wide the two panels really are on screen.
 *
 * The stylesheet lays the panels out, from the width the user asked for and from the room there is in the
 * window. Only the browser knows the result. The state needs it for two things: resizing starts from the
 * width the navigation panel really has, and the resize handle tells assistive technology what share
 * of the width the navigation panel takes.
 *
 * So this service reads the two widths from the page and dispatches them:
 *
 *   - when the application starts;
 *   - right after the user asks for another width for the navigation panel, so that the next key press
 *     on the resize handle already starts from the new width;
 *   - whenever the browser gives one of the panels another size, WHATEVER THE REASON: the window was
 *     resized, or the user changed the size of the text. The browser offers a `ResizeObserver`
 *     for exactly this. Listening to the window's "resize" event would miss every reason but the first,
 *     and the resize handle would then work from widths that are no longer true.
 *
 * It must be started AFTER the page rendering service: it measures elements that the page must already have.
 */
import type { ApplicationStore } from '../state/application-store';
import { MAIN_PANEL_ID, NAVIGATION_PANEL_ID } from '../state/page-element-ids';

export function startPanelWidthMeasuringService(store: ApplicationStore): void {
    // These two elements stay in the page for as long as the application runs: each drawing of the page
    // keeps the elements that are already there (see src/dom/update-element-in-page.ts)
    const navigationPanelElement = document.getElementById(NAVIGATION_PANEL_ID);
    const mainPanelElement = document.getElementById(MAIN_PANEL_ID);
    if (!navigationPanelElement || !mainPanelElement) {
        throw new Error('The panels are not in the page yet. Start the page rendering service before this one.');
    }

    const measurePanelWidths = () => {
        // offsetWidth is an element's width on screen, in whole pixels, borders included
        const navigationPanelWidth = navigationPanelElement.offsetWidth;
        const mainPanelWidth = mainPanelElement.offsetWidth;
        store.dispatch({
            type: 'panelWidthsMeasured',
            navigationPanelWidth,
            bothPanelsWidth: navigationPanelWidth + mainPanelWidth,
        });
    };

    measurePanelWidths();

    // The browser calls `measurePanelWidths` each time the size of an observed element has changed.
    // (When nothing really changed, the action changes nothing: see `recordMeasuredPanelWidths`.)
    const panelSizeObserver = new ResizeObserver(measurePanelWidths);
    panelSizeObserver.observe(navigationPanelElement);
    panelSizeObserver.observe(mainPanelElement);

    store.subscribeToStateChanges((newState, previousState) => {
        // By the time this listener is called, the page rendering service has already drawn the new state,
        // so the panels have their new widths. The observer above would report them too, but only a moment
        // later, when the browser is about to show the page; a second key press could come before that.
        //
        // Measuring dispatches an action from inside a listener: the store handles it once the listeners
        // of the current action are all done (see store.ts).
        if (newState.requestedNavigationPanelWidth !== previousState.requestedNavigationPanelWidth) {
            measurePanelWidths();
        }
    });
}
