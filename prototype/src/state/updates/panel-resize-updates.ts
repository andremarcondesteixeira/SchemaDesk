/**
 * How the state changes when the navigation panel is resized, with the handle between the two panels.
 *
 * TWO WIDTHS, KEPT APART
 *
 *   - `requestedNavigationPanelWidth`: the width the USER asked for, by dragging the handle or with the keys.
 *   - `measuredPanelWidths`:           the widths the panels REALLY have on screen, read from the page.
 *
 * They can differ. The stylesheet (styles/tab-panel.css) lays the panels out from the requested width,
 * but when the window is too narrow to leave the main panel its minimum, it makes the navigation panel
 * narrower than requested. The requested width is kept, and is honored again when the window gets wider.
 *
 * So: the state says what is wanted, the stylesheet decides what is possible, and the panel width
 * measuring service reports the result back.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import type { NavigationPanelWidthChange } from '../actions';
import type { ApplicationState } from '../application-state';

/**
 * Neither panel can be made narrower than this.
 * The stylesheet enforces the same minimum: the application view hands it this number (application-view.ts).
 */
export const MINIMUM_PANEL_WIDTH_IN_PIXELS = 160;

/** How much one press of ArrowLeft or ArrowRight on the resize handle changes the navigation panel's width. */
export const NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS = 16;

/**
 * Records the widths that the panel width measuring service read from the page.
 *
 * @param navigationPanelWidth the navigation panel's width on screen.
 * @param bothPanelsWidth      the navigation panel's width plus the main panel's.
 */
export function recordMeasuredPanelWidths(
    state: ApplicationState,
    navigationPanelWidth: number,
    bothPanelsWidth: number,
): ApplicationState {
    const measuredBefore = state.measuredPanelWidths;
    if (measuredBefore?.navigationPanel === navigationPanelWidth && measuredBefore.bothPanels === bothPanelsWidth) {
        return state; // the same widths as last time: nothing changes, so the page is not drawn again
    }
    return { ...state, measuredPanelWidths: { navigationPanel: navigationPanelWidth, bothPanels: bothPanelsWidth } };
}

/**
 * Starts a drag of the resize handle: remembers where the pointer is and how wide the navigation panel is.
 * While the drag lasts, the width follows the pointer from these two starting values.
 */
export function startResizeHandleDrag(state: ApplicationState, pointerX: number): ApplicationState {
    if (!state.measuredPanelWidths) {
        return state; // the page has not been measured yet, so the panel's width is not known
    }
    return {
        ...state,
        resizeHandleDrag: {
            pointerXAtStart: pointerX,
            navigationPanelWidthAtStart: state.measuredPanelWidths.navigationPanel,
        },
    };
}

/**
 * Makes the navigation panel's width follow the pointer while the resize handle is dragged:
 * the panel is as much wider (or narrower) as the pointer is to the right (or left) of where the drag started.
 */
export function resizeNavigationPanelToFollowPointer(state: ApplicationState, pointerX: number): ApplicationState {
    const resizeHandleDrag = state.resizeHandleDrag;
    if (!resizeHandleDrag) {
        return state; // the handle is not being dragged: the pointer is only passing over it
    }
    const distanceDragged = pointerX - resizeHandleDrag.pointerXAtStart;
    return requestNavigationPanelWidth(state, resizeHandleDrag.navigationPanelWidthAtStart + distanceDragged);
}

/** Ends the drag of the resize handle. The navigation panel keeps the width it has now. */
export function endResizeHandleDrag(state: ApplicationState): ApplicationState {
    return state.resizeHandleDrag ? { ...state, resizeHandleDrag: null } : state;
}

/**
 * Handles an arrow key, Home or End pressed on the resize handle.
 *
 * The arrows step from the width the panel really HAS (the measured one), not from the width that was
 * requested. Otherwise, in a narrow window where the panel is narrower than requested, the first presses
 * of ArrowLeft would only bring the requested width down to the real one, and nothing would move on screen.
 */
export function resizeNavigationPanelWithKey(state: ApplicationState, widthChange: NavigationPanelWidthChange): ApplicationState {
    if (!state.measuredPanelWidths) {
        return state; // the page has not been measured yet, so the panel's width is not known
    }
    const currentWidth = state.measuredPanelWidths.navigationPanel;
    const widthAfterChange: Record<NavigationPanelWidthChange, number> = {
        narrower: currentWidth - NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS,
        wider: currentWidth + NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS,
        // As far as it goes: requestNavigationPanelWidth brings these two back within the limits
        narrowest: 0,
        widest: Infinity,
    };
    return requestNavigationPanelWidth(state, widthAfterChange[widthChange]);
}

/**
 * Asks for a width for the navigation panel, kept within the limits: the navigation panel is never narrower
 * than the minimum, and never so wide that the main panel would be narrower than the minimum.
 *
 * In a window too narrow for two panels at their minimum, the navigation panel's minimum wins.
 */
function requestNavigationPanelWidth(state: ApplicationState, wantedWidth: number): ApplicationState {
    if (!state.measuredPanelWidths) {
        return state;
    }
    const widestAllowed = state.measuredPanelWidths.bothPanels - MINIMUM_PANEL_WIDTH_IN_PIXELS;
    const widthWithinLimits = Math.max(MINIMUM_PANEL_WIDTH_IN_PIXELS, Math.min(wantedWidth, widestAllowed));
    return { ...state, requestedNavigationPanelWidth: widthWithinLimits };
}
