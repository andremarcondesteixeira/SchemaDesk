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
import type { ApplicationState } from '../state/application-state';
import { MINIMUM_PANEL_WIDTH_IN_PIXELS } from '../state/updates/panel-resize-updates';
import { mainPanelView } from './main-panel-view';
import { navigationPanelView } from './navigation-panel-view';
import { resizeHandleView } from './resize-handle-view';

/**
 * The id of the element that the whole application is drawn into. It is the only element written in
 * prototype.html, which must give it this same id: src/main.ts looks for it there when the page loads.
 */
export const APPLICATION_ELEMENT_ID = 'app';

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
        // The minimum width of a panel is defined once, in TypeScript, because the update functions need it
        // to limit the width the user can ask for. The stylesheet needs the same number to lay the panels out,
        // and receives it here as a CSS variable (styles/tab-panel.css).
        style: `--panel-minimum-width: ${MINIMUM_PANEL_WIDTH_IN_PIXELS}px`,
    },
        navigationPanelView(state, dispatchAction),
        resizeHandleView(state, dispatchAction),
        mainPanelView(state, dispatchAction));
}
