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
 * It must be started AFTER the page rendering service. The store calls its listeners in the order they
 * subscribed, and this one measures the page that the rendering service has just drawn for the new state.
 */
import type { StateFollowingServiceStarter } from '../kinds-of-service';
import { findPanelElementsInPage, measurePanelWidthsAndReportThem } from '../panel-width-measurement';

/** Starts measuring the panels each time the state says that another width was asked for. */
export const startPanelWidthMeasuringAfterWidthRequestService: StateFollowingServiceStarter = store => {
    const panelElements = findPanelElementsInPage();

    store.subscribeToStateChanges((newState, previousState) => {
        // By the time this listener is called, the page rendering service has already drawn the new state,
        // so the panels have their new widths.
        //
        // Measuring dispatches an action from inside a listener: the store handles it once the listeners
        // of the current action are all done (see store.ts).
        if (newState.requestedNavigationPanelWidth !== previousState.requestedNavigationPanelWidth) {
            measurePanelWidthsAndReportThem(panelElements, store.dispatch);
        }
    });
};
