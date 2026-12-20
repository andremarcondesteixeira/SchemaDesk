/**
 * Measuring the two panels: what the two panel width measuring services have in common.
 *
 * The stylesheet lays the panels out, from the width the user asked for and from the room there is in the
 * window. Only the browser knows the result. The state needs it for two things: resizing starts from the
 * width the navigation panel really has, and the resize handle tells assistive technology what share
 * of the width the navigation panel takes.
 *
 * Two services measure the panels, each at its own moments:
 *
 *   - panel-width-measuring-after-width-request-service.ts measures right after the user asked for
 *     another width for the navigation panel. It hears about that from the state.
 *   - panel-width-measuring-after-size-change-service.ts measures when the application starts, and
 *     whenever the browser gives a panel another size. It hears about that from the browser.
 *
 * Both measure in the same way and report with the same action, so measuring is written once, here.
 *
 * Neither service looks for the panels in the page: each is handed them when it is started, in the
 * `DrawnPage` that the page rendering service returns (see drawn-page.ts). So the panels are always there.
 *
 * THIS FILE IS NOT A SERVICE: nothing in it is started, keeps running or remembers anything.
 * It is one function that the two services call.
 */
import type { DispatchAction } from '../state/actions';
import type { PanelElements } from './drawn-page';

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
    // offsetWidth is an element's width on screen, in whole pixels, borders included
    const navigationPanelWidth = panelElements.navigationPanelElement.offsetWidth;
    const mainPanelWidth = panelElements.mainPanelElement.offsetWidth;
    dispatchAction({
        type: 'recordMeasuredPanelWidths',
        navigationPanelWidth,
        bothPanelsWidth: navigationPanelWidth + mainPanelWidth,
    });
}
