/**
 * Drawing the two panels with nothing in them: the one drawing of the page that is made BEFORE the
 * application has a state.
 *
 * The state holds the widths that the panels have on screen, and it has no way to say "not known yet".
 * So `startApplication` (src/start-application.ts) has the panels drawn empty with the function below,
 * measures them (`measurePanelWidths`, in panel-width-measurement.ts), and makes the first state with
 * what was measured. From then on, the page is drawn by the page rendering service, from the state.
 *
 * What a panel contains does not change how wide it is (the stylesheet sees to that), so the widths
 * of the empty panels are the widths the panels have once the page is drawn in full.
 *
 * THIS FILE IS NOT A SERVICE: nothing in it is started, keeps running or remembers anything.
 */
import { updateElementInPage } from '../dom/update-element-in-page';
import { applicationWithEmptyPanelsView } from '../views/application-view';

/**
 * Draws the two panels, with nothing in them, into the application's element. It gives nothing back:
 * whoever needs the panels afterwards finds them in the element (`findPanelElements`, in drawn-page.ts).
 *
 * @param applicationElement the element that the application is drawn into, still empty.
 */
export function drawEmptyPanels(applicationElement: HTMLElement): void {
    updateElementInPage(applicationElement, applicationWithEmptyPanelsView());
}
