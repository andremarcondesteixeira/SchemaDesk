/**
 * The view of the whole application.
 *
 * WHAT A VIEW IS
 *
 * A view is a function that is given the state (or a part of it) and returns the elements that show it.
 * Every file of this folder holds views, and they all follow the same rules:
 *
 *   - A view only DESCRIBES. It builds elements and returns them. It does not put them in the page:
 *     the page rendering service does that, by comparing them with what the page shows already.
 *   - A view REMEMBERS NOTHING. It has no variable that outlives the call. The same state always gives
 *     the same elements.
 *   - A view DECIDES NOTHING. When the user does something, the view's event listener dispatches the action
 *     that asks for it (a click on a tab's close button: `closeEntryTab`), and the update function of
 *     that name decides what becomes of the state.
 *
 * A view's event listeners are the one place where a view reads the page: the event that arrived,
 * and now and then the element it arrived on (the text typed in an input, for example).
 */
import { htmlElement } from '../dom/build-elements';
import type { DispatchAction } from '../state/actions';
import type { Announcement, ApplicationState } from '../state/application-state';
import { MINIMUM_PANEL_WIDTH } from '../state/updates/panel-resize-updates';
import { emptyMainPanelView, mainPanelView } from './main-panel-view';
import { emptyNavigationPanelView, navigationPanelView } from './navigation-panel-view';
import { resizeHandleBeforeFirstMeasurementView, resizeHandleView } from './resize-handle-view';

/**
 * The id of the element that the whole application is drawn into. It is the only element written in
 * prototype.html, which must give it this same id: src/main.ts looks for it there when the page loads.
 */
export const APPLICATION_ELEMENT_ID = 'app';

/**
 * The `style` of the application's element.
 *
 * The minimum width of a panel is defined once, in TypeScript, because the update functions need it
 * to limit the width the user can ask for. The stylesheet needs the same number to lay the panels out,
 * and receives it here as a CSS variable (styles/tab-panel.css).
 */
const APPLICATION_ELEMENT_STYLE = `--panel-minimum-width: ${MINIMUM_PANEL_WIDTH}px`;

/**
 * The whole page: the navigation panel on the left, the main panel on the right,
 * and between them the handle that resizes them.
 *
 * @param dispatchAction what the views call to say that the user did something.
 */
export function applicationView(state: ApplicationState, dispatchAction: DispatchAction): HTMLElement {
    const isResizeHandleBeingDragged = state.resizeHandleDrag !== null;

    return htmlElement('div', {
        id: APPLICATION_ELEMENT_ID,
        // While the handle is dragged, the stylesheet keeps the resize cursor over the whole page
        // and keeps text from being selected (styles/resize-handle.css)
        class: isResizeHandleBeingDragged ? 'application is-resizing' : 'application',
        style: APPLICATION_ELEMENT_STYLE,
    },
        navigationPanelView(state, dispatchAction),
        resizeHandleView(state.resizeHandleDrag, state.measuredPanelWidths, dispatchAction),
        mainPanelView(state.treeByLayer, dispatchAction),
        announcementView(state.announcement));
}

/**
 * The page as it is drawn ONCE, BEFORE THE APPLICATION HAS A STATE: the two panels with nothing in them,
 * and the handle between them.
 *
 * The state holds the widths that the panels have on screen, and they are only known by measuring
 * the panels in the page. So the panels are drawn empty first, and measured, and the first state is made
 * with what was measured (see `measureWidthsOfEmptyPanels` in src/services/panel-width-measurement.ts).
 * What a panel contains does not change how wide it is, so the empty panels are as wide as the full ones.
 *
 * The page rendering service draws the real page into these same elements right after.
 */
export function applicationWithEmptyPanelsView(): HTMLElement {
    return htmlElement('div', { id: APPLICATION_ELEMENT_ID, class: 'application', style: APPLICATION_ELEMENT_STYLE },
        emptyNavigationPanelView(),
        resizeHandleBeforeFirstMeasurementView(),
        emptyMainPanelView());
}

/**
 * The part of the page where what is said to assistive technology is put (see `Announcement`).
 *
 * It is not shown (the class `visually-hidden`, in styles/base.css). `aria-live="polite"` makes a screen
 * reader read out what is added to it, once it has finished what it was saying.
 *
 * The element is in the page from the start, empty: screen readers only read out a change in a live region
 * that was already there before the change. Each announcement is a new element inside it (its id has
 * the number of the announcement), so that the same sentence said twice is read out twice.
 */
function announcementView(announcement: Announcement | null): HTMLElement {
    return htmlElement('div', { class: 'visually-hidden', 'aria-live': 'polite' },
        announcement && htmlElement('span', { id: `Announcement-${announcement.number}` }, announcement.text));
}
