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
 *   - ONCE, BEFORE THE APPLICATION HAS A STATE: `startApplication` has the panels drawn empty
 *     (empty-panels-drawing.ts) and measures them with `measurePanelWidths`. The first state is made with
 *     these widths, so the state never has to say "not measured yet".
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
 * It is two functions that `startApplication` and the two services call. The first only reads the page;
 * the second reports what the first read. Neither draws anything.
 */
import type { DispatchAction } from '../state/actions';
import type { MeasuredPanelWidths } from '../state/application-state';
import { addPixelWidths, toPixelWidth } from '../state/pixels';
import type { PanelElements } from './drawn-page';

/**
 * The widths that the two panels have on screen right now. This only reads the page: it changes nothing.
 *
 * @param panelElements the two panels, as the elements of the page that show them.
 */
export function measurePanelWidths(panelElements: PanelElements): MeasuredPanelWidths {
    // offsetWidth is an element's width on screen, in whole pixels, borders included
    const navigationPanelWidth = toPixelWidth(panelElements.navigationPanelElement.offsetWidth);
    const mainPanelWidth = toPixelWidth(panelElements.mainPanelElement.offsetWidth);
    return {
        navigationPanel: navigationPanelWidth,
        bothPanels: addPixelWidths(navigationPanelWidth, mainPanelWidth),
    };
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
