/**
 * The panel width measuring after size change service: measures the two panels whenever the browser gives
 * one of them another size. (The application starts with widths that were measured before it had a state:
 * see `measureWidthsOfEmptyPanels` in src/services/panel-width-measurement.ts.)
 *
 * A panel gets another size for many reasons that the state knows nothing about: the window was resized,
 * the user changed the size of the text, the user zoomed. WHATEVER THE REASON, the browser reports it
 * to a `ResizeObserver`, which exists for exactly this. Listening to the window's "resize" event would
 * miss every reason but the first, and the resize handle would then work from widths that are no longer true.
 *
 * Why the panels are measured, and how, is in src/services/panel-width-measurement.ts.
 *
 * This is a browser-listening service: it does not follow the state, it listens to the browser, and
 * reports what it measured with an action. So it is given `dispatchAction` and not the store, and its
 * place among the store's listeners is no question: it is not one of them. (Its twin,
 * src/services/state-following/panel-width-measuring-after-width-request-service.ts, is the one that
 * follows the state.)
 *
 * It measures elements that the page must already have. It does not look for them: it is handed them in
 * the `DrawnPage` it is started with, which exists only once the page has been drawn
 * (see src/services/drawn-page.ts).
 */
import type { BrowserListeningServiceStarter } from '../kinds-of-service';
import { measurePanelWidthsAndReportThem } from '../panel-width-measurement';

/** Starts measuring the panels each time the browser gives one of them another size. */
export const startPanelWidthMeasuringAfterSizeChangeService: BrowserListeningServiceStarter = (dispatchAction, drawnPage) => {
    const panelElements = drawnPage.panelElements;
    const measurePanelWidths = () => measurePanelWidthsAndReportThem(panelElements, dispatchAction);

    // The browser calls `measurePanelWidths` each time the size of an observed element has changed,
    // and once right after an element starts being observed
    const panelSizeObserver = new ResizeObserver(measurePanelWidths);
    panelSizeObserver.observe(panelElements.navigationPanelElement);
    panelSizeObserver.observe(panelElements.mainPanelElement);
};
