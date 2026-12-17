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
 * THIS FILE IS NOT A SERVICE: nothing in it is started, keeps running or remembers anything.
 * It is two functions that the two services call.
 */
import type { DispatchAction } from '../state/actions';
import { MAIN_PANEL_ID, NAVIGATION_PANEL_ID } from '../state/page-element-ids';

/** The two panels, as the elements of the page that show them. */
export interface PanelElements {
    /** The left panel, with the layer tabs and the trees. */
    readonly navigationPanelElement: HTMLElement;
    /** The right panel, with one tab per open entry. */
    readonly mainPanelElement: HTMLElement;
}

/**
 * Finds the two panels in the page.
 *
 * A service calls this once, when it starts, and keeps the result. That is safe because these two elements
 * stay in the page for as long as the application runs: each drawing of the page keeps the elements that
 * are already there (see src/dom/update-element-in-page.ts).
 *
 * @throws when the panels are not in the page, which means that the page has not been drawn yet.
 */
export function findPanelElementsInPage(): PanelElements {
    const navigationPanelElement = document.getElementById(NAVIGATION_PANEL_ID);
    const mainPanelElement = document.getElementById(MAIN_PANEL_ID);
    if (!navigationPanelElement || !mainPanelElement) {
        throw new Error('The panels are not in the page yet. Start the page rendering service before this one.');
    }
    return { navigationPanelElement, mainPanelElement };
}

/**
 * Reads the widths that the two panels have on screen right now, and reports them to the state with
 * the action `panelWidthsMeasured`.
 *
 * (When the widths are the same as the last ones reported, the action changes nothing:
 * see `recordMeasuredPanelWidths` in src/state/updates/panel-resize-updates.ts.)
 */
export function measurePanelWidthsAndReportThem(panelElements: PanelElements, dispatchAction: DispatchAction): void {
    // offsetWidth is an element's width on screen, in whole pixels, borders included
    const navigationPanelWidth = panelElements.navigationPanelElement.offsetWidth;
    const mainPanelWidth = panelElements.mainPanelElement.offsetWidth;
    dispatchAction({
        type: 'panelWidthsMeasured',
        navigationPanelWidth,
        bothPanelsWidth: navigationPanelWidth + mainPanelWidth,
    });
}
