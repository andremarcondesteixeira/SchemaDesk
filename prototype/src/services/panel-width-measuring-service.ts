/**
 * The panel width measuring service: tells the state how wide the two panels really are on screen.
 *
 * The stylesheet lays the panels out, from the width the user asked for and from the room there is in the
 * window. Only the browser knows the result. The state needs it for two things: resizing starts from the
 * width the navigation panel really has, and the resize handle tells assistive technology what share
 * of the width the navigation panel takes.
 *
 * So this service reads the two widths from the page and dispatches them, every time they may have changed:
 *   - when the application starts;
 *   - when the window is resized;
 *   - when the user asks for another width for the navigation panel.
 *
 * It must be started AFTER the page rendering service: it measures elements that the page must already have.
 */
import type { ApplicationStore } from '../state/application-store';
import { MAIN_PANEL_ID, NAVIGATION_PANEL_ID } from '../state/page-element-ids';

export function startPanelWidthMeasuringService(store: ApplicationStore): void {
    const measurePanelWidths = () => {
        // offsetWidth is an element's width on screen, in whole pixels, borders included
        const navigationPanelWidth = document.getElementById(NAVIGATION_PANEL_ID)?.offsetWidth ?? 0;
        const mainPanelWidth = document.getElementById(MAIN_PANEL_ID)?.offsetWidth ?? 0;
        store.dispatch({
            type: 'panelWidthsMeasured',
            navigationPanelWidth,
            bothPanelsWidth: navigationPanelWidth + mainPanelWidth,
        });
    };

    measurePanelWidths();
    addEventListener('resize', measurePanelWidths); // the window's "resize" event

    store.subscribeToStateChanges((newState, previousState) => {
        // By the time this listener is called, the page rendering service has already drawn the new state,
        // so the panels have their new widths. Measuring dispatches an action from inside a listener:
        // the store handles it once the listeners of the current action are all done (see store.ts).
        if (newState.requestedNavigationPanelWidth !== previousState.requestedNavigationPanelWidth) {
            measurePanelWidths();
        }
    });
}
