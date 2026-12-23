/**
 * Measuring the two panels: what the two panel width measuring services have in common.
 *
 * The stylesheet lays the panels out, from the width the user asked for and from the room there is in the
 * window. Only the browser knows the result. The state needs it for two things: resizing starts from the
 * width the navigation panel really has, and the resize handle tells assistive technology what share
 * of the width the navigation panel takes.
 *
 * The panels are measured at three moments:
 *
 *   - ONCE, BEFORE THE APPLICATION HAS A STATE: `measureWidthsOfEmptyPanels`, called by `startApplication`.
 *     The first state is made with these widths, so the state never has to say "not measured yet".
 *   - right after the user asked for another width for the navigation panel:
 *     panel-width-measuring-after-width-request-service.ts, which hears about that from the state;
 *   - whenever the browser gives a panel another size:
 *     panel-width-measuring-after-size-change-service.ts, which hears about that from the browser.
 *
 * All three measure in the same way, and the two services report with the same action, so measuring
 * and reporting are written once, here.
 *
 * Neither service looks for the panels in the page: each is handed them when it is started, in the
 * `DrawnPage` that the page rendering service returns (see drawn-page.ts). So the panels are always there.
 *
 * THIS FILE IS NOT A SERVICE: nothing in it is started, keeps running or remembers anything.
 * It is three functions that `startApplication` and the two services call.
 */
import { updateElementInPage } from '../dom/update-element-in-page';
import type { DispatchAction } from '../state/actions';
import type { MeasuredPanelWidths } from '../state/application-state';
import { toPixelWidth } from '../state/pixels';
import { applicationWithEmptyPanelsView } from '../views/application-view';
import { findPanelElements, type PanelElements } from './drawn-page';

/**
 * The widths that the two panels have on screen right now.
 *
 * @param panelElements the two panels, as the elements of the page that show them.
 */
function measurePanelWidths(panelElements: PanelElements): MeasuredPanelWidths {
    // offsetWidth is an element's width on screen, in whole pixels, borders included
    const navigationPanelWidth = panelElements.navigationPanelElement.offsetWidth;
    const mainPanelWidth = panelElements.mainPanelElement.offsetWidth;
    return {
        navigationPanel: toPixelWidth(navigationPanelWidth),
        bothPanels: toPixelWidth(navigationPanelWidth + mainPanelWidth),
    };
}

/**
 * Draws the two panels with nothing in them, and measures them. `startApplication` calls it once, before
 * anything else: the application's first state is made with the widths that this returns.
 *
 * What a panel contains does not change how wide it is (the stylesheet sees to that), so the widths
 * of the empty panels are the widths the panels have once the page is drawn in full.
 *
 * @param applicationElement the element that the application is drawn into, still empty.
 */
export function measureWidthsOfEmptyPanels(applicationElement: HTMLElement): MeasuredPanelWidths {
    updateElementInPage(applicationElement, applicationWithEmptyPanelsView());
    return measurePanelWidths(findPanelElements());
}

/**
 * Reads the widths that the two panels have on screen right now, and reports them to the state with
 * the action `recordMeasuredPanelWidths`.
 *
 * (When the widths are the same as the last ones reported, the action changes nothing:
 * see `recordMeasuredPanelWidths` in src/state/updates/panel-resize-updates.ts.)
 *
 * @param panelElements the two panels, from `DrawnPage.panelElements`.
 */
export function measurePanelWidthsAndReportThem(panelElements: PanelElements, dispatchAction: DispatchAction): void {
    dispatchAction({ type: 'recordMeasuredPanelWidths', measuredPanelWidths: measurePanelWidths(panelElements) });
}
