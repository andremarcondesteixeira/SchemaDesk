/**
 * The panel width measuring after width request service: measures the two panels right after the user
 * asked for another width for the navigation panel.
 *
 * When the user drags the resize handle, or presses a key on it, the state records the width that was
 * asked for (`requestedNavigationPanelWidth`). The page is drawn again, and the stylesheet makes of that
 * width what the window has room for. The next key press on the resize handle must start from the width
 * that the panel really has now, so the panels have to be measured again.
 *
 * The browser would report the new sizes by itself, and the other measuring service
 * (src/services/browser-listening/panel-width-measuring-after-size-change-service.ts) would hear it: but only a moment later, when the
 * browser is about to show the page. A second key press could come before that. So this service measures
 * at once, as soon as the state says that another width was asked for.
 *
 * Why the panels are measured, and how, is in src/services/panel-width-measurement.ts.
 *
 * It must be told of a change of the state AFTER the page rendering service: it measures the page that
 * the rendering service has just drawn for the new state. The store calls its listeners in the order they
 * subscribed, and the page rendering service always subscribes first (the compiler sees to it: this
 * service is started with a `DrawnPage`, which only the page rendering service gives).
 */
import type { StateFollowingServiceStarter } from '../kinds-of-service';
import { measurePanelWidthsAndReportThem } from '../panel-width-measurement';

/** Starts measuring the panels each time the state says that another width was asked for. */
export const startPanelWidthMeasuringAfterWidthRequestService: StateFollowingServiceStarter = (store, drawnPage) => {
    store.subscribeToStateChanges((newState, previousState) => {
        // By the time this listener is called, the page rendering service has already drawn the new state,
        // so the panels have their new widths.
        //
        // Measuring dispatches an action from inside a listener: the store handles it once the listeners
        // of the current action are all done (see store.ts).
        if (newState.requestedNavigationPanelWidth !== previousState.requestedNavigationPanelWidth) {
            measurePanelWidthsAndReportThem(drawnPage.panelElements, store.dispatch);
        }
    });
};
