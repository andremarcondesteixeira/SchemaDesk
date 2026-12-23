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
 * measuring services report the result back.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import type { NavigationPanelWidthChange } from '../actions';
import type { ApplicationState, MeasuredPanelWidths } from '../application-state';
import {
    addPixelWidths, getWidthAfterPointerMoved, limitPixelWidth, subtractPixelWidths, toPixelWidth,
    type PixelPosition, type PixelWidth,
} from '../pixels';

/**
 * Neither panel can be made narrower than this.
 * The stylesheet enforces the same minimum: the application view hands it this number (application-view.ts).
 */
export const MINIMUM_PANEL_WIDTH = toPixelWidth(160);

/** How much one press of ArrowLeft or ArrowRight on the resize handle changes the navigation panel's width. */
export const NAVIGATION_PANEL_WIDTH_KEY_STEP = toPixelWidth(16);

/**
 * The widest that the navigation panel can be made: the width at which the main panel is at its minimum.
 * In a window too narrow for two panels at their minimum, this is narrower than `MINIMUM_PANEL_WIDTH`:
 * the navigation panel's minimum wins then (see `requestNavigationPanelWidth`).
 */
export function getWidestAllowedNavigationPanelWidth(measuredPanelWidths: MeasuredPanelWidths): PixelWidth {
    return subtractPixelWidths(measuredPanelWidths.bothPanels, MINIMUM_PANEL_WIDTH);
}

/**
 * Records the widths that a panel width measuring service read from the page.
 */
export function recordMeasuredPanelWidths(state: ApplicationState, measuredPanelWidths: MeasuredPanelWidths): ApplicationState {
    const measuredBefore = state.measuredPanelWidths;
    const areWidthsTheSameAsBefore = measuredBefore.navigationPanel === measuredPanelWidths.navigationPanel
        && measuredBefore.bothPanels === measuredPanelWidths.bothPanels;
    // The same widths as last time: nothing changes, so the page is not drawn again
    return areWidthsTheSameAsBefore ? state : { ...state, measuredPanelWidths };
}

/**
 * Starts a drag of the resize handle: remembers where the pointer is and how wide the navigation panel is.
 * While the drag lasts, the width follows the pointer from these two starting values.
 */
export function startResizeHandleDrag(state: ApplicationState, pointerX: PixelPosition): ApplicationState {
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
export function resizeNavigationPanelToFollowPointer(state: ApplicationState, pointerX: PixelPosition): ApplicationState {
    const resizeHandleDrag = state.resizeHandleDrag;
    if (!resizeHandleDrag) {
        return state; // the handle is not being dragged: the pointer is only passing over it
    }
    const widthThatFollowsPointer =
        getWidthAfterPointerMoved(resizeHandleDrag.navigationPanelWidthAtStart, resizeHandleDrag.pointerXAtStart, pointerX);
    return requestNavigationPanelWidth(state, widthThatFollowsPointer);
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
    const measuredNavigationPanelWidth = state.measuredPanelWidths.navigationPanel;
    const wantedWidthAfterChange: Readonly<Record<NavigationPanelWidthChange, PixelWidth>> = {
        narrower: subtractPixelWidths(measuredNavigationPanelWidth, NAVIGATION_PANEL_WIDTH_KEY_STEP),
        wider: addPixelWidths(measuredNavigationPanelWidth, NAVIGATION_PANEL_WIDTH_KEY_STEP),
        // As far as it goes, one way and the other
        narrowest: MINIMUM_PANEL_WIDTH,
        widest: getWidestAllowedNavigationPanelWidth(state.measuredPanelWidths),
    };
    return requestNavigationPanelWidth(state, wantedWidthAfterChange[widthChange]);
}

/**
 * Asks for a width for the navigation panel, kept within the limits: the navigation panel is never narrower
 * than the minimum, and never so wide that the main panel would be narrower than the minimum.
 *
 * In a window too narrow for two panels at their minimum, the navigation panel's minimum wins.
 *
 * When the width within the limits is the one already asked for, the very same state is returned, so that
 * the page is not drawn again: that is the case for every move of the pointer once a limit is reached.
 *
 * @param wantedWidth the width that the pointer or the key leads to, before the limits are applied.
 */
function requestNavigationPanelWidth(state: ApplicationState, wantedWidth: PixelWidth): ApplicationState {
    const widthWithinLimits =
        limitPixelWidth(wantedWidth, MINIMUM_PANEL_WIDTH, getWidestAllowedNavigationPanelWidth(state.measuredPanelWidths));

    return widthWithinLimits === state.requestedNavigationPanelWidth
        ? state
        : { ...state, requestedNavigationPanelWidth: widthWithinLimits };
}
