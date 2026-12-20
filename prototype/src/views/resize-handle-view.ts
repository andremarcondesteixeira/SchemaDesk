/**
 * The view of the resize handle: the thin bar with six dots between the two panels.
 *
 * Dragging it changes the width of the navigation panel; the main panel takes whatever room is left.
 * With the keyboard focus on it, ArrowLeft and ArrowRight do the same in small steps, and Home and End
 * go to the narrowest and the widest the panel can be.
 *
 * It follows the ARIA "window splitter" pattern: a `separator` that can take the focus and has a value.
 *
 * The view computes no width. It reports where the pointer is, or which key was pressed, and the update
 * functions work out the width (src/state/updates/panel-resize-updates.ts).
 */
import { htmlElement, svgElement, withEventListeners } from '../dom/build-elements';
import { getKeyPressedWithoutModifiers } from '../dom/keyboard-events';
import type { DispatchAction, NavigationPanelWidthChange } from '../state/actions';
import type { ApplicationState } from '../state/application-state';
import { MINIMUM_PANEL_WIDTH_IN_PIXELS } from '../state/updates/panel-resize-updates';
import { NAVIGATION_PANEL_ID } from './navigation-panel-view';

/** What each key does to the navigation panel's width, when pressed on the handle. */
const NAVIGATION_PANEL_WIDTH_CHANGE_BY_KEY: Record<string, NavigationPanelWidthChange> = {
    ArrowLeft: 'narrower',
    ArrowRight: 'wider',
    Home: 'narrowest',
    End: 'widest',
};

export function resizeHandleView(state: ApplicationState, dispatchAction: DispatchAction): HTMLElement {
    const isBeingDragged = state.resizeHandleDrag !== null;

    const resizeHandleElement = htmlElement('div', {
        class: 'resize-handle',
        role: 'separator',
        tabindex: '0', // a separator that can take the focus is one that the user can move
        'aria-orientation': 'vertical',
        'aria-controls': NAVIGATION_PANEL_ID,
        'aria-label': 'Resize panels',
        ...getAccessibleValueAttributes(state),
    }, gripDotsView());

    return withEventListeners(resizeHandleElement, {
        // Pointer events cover the mouse, a finger and a pen alike
        pointerdown: event => {
            if (event.button !== 0) {
                return; // not the main button: a right click, for example, opens the browser's menu
            }
            // "Capturing" the pointer makes this element receive all the pointer's events until the button
            // is released, even when the pointer moves off the handle, which it does as soon as the drag
            // is faster than the page can follow
            (event.currentTarget as Element).setPointerCapture(event.pointerId);
            dispatchAction({ type: 'startResizeHandleDrag', pointerX: event.clientX });
        },
        pointermove: event => {
            // The pointer also moves over the handle when it is only passing by: that is not a drag
            if (isBeingDragged) {
                dispatchAction({ type: 'resizeNavigationPanelToFollowPointer', pointerX: event.clientX });
            }
        },
        // The browser sends this when the capture ends, whatever ended it: the button was released (pointerup),
        // or the browser interrupted the gesture (pointercancel). One event to listen to instead of two.
        lostpointercapture: () => dispatchAction({ type: 'endResizeHandleDrag' }),

        keydown: event => {
            const key = getKeyPressedWithoutModifiers(event);
            const widthChange = key === undefined ? undefined : NAVIGATION_PANEL_WIDTH_CHANGE_BY_KEY[key];
            if (widthChange) {
                event.preventDefault(); // the key did its job here: the browser must not also scroll the page with it
                dispatchAction({ type: 'resizeNavigationPanelWithKey', widthChange });
            }
        },
    });
}

/**
 * The attributes that tell assistive technology where the handle is, and how far it can go.
 *
 * The value of a separator is a position between its minimum and its maximum. Here it is the navigation
 * panel's share of the width that the two panels have together, in percent: 32 means that the navigation
 * panel takes 32% of it. The minimum and the maximum are the shares at which one of the two panels
 * is at its minimum width.
 *
 * Before the page has been measured, the widths are not known and the three attributes are left out.
 */
function getAccessibleValueAttributes(state: ApplicationState): Record<string, string | undefined> {
    const measuredPanelWidths = state.measuredPanelWidths;
    if (!measuredPanelWidths) {
        return {};
    }
    const getPercentageOfBothPanels = (widthInPixels: number) =>
        String(Math.round(widthInPixels / measuredPanelWidths.bothPanels * 100));

    return {
        'aria-valuemin': getPercentageOfBothPanels(MINIMUM_PANEL_WIDTH_IN_PIXELS),
        'aria-valuemax': getPercentageOfBothPanels(measuredPanelWidths.bothPanels - MINIMUM_PANEL_WIDTH_IN_PIXELS),
        'aria-valuenow': getPercentageOfBothPanels(measuredPanelWidths.navigationPanel),
    };
}

/**
 * The six dots drawn on the handle, in 2 columns of 3: the usual sign that something can be dragged.
 * Drawn here rather than as a <symbol> in prototype.html because nothing else uses it.
 */
function gripDotsView(): SVGElement {
    const DOT_CENTERS_X = [2, 6];
    const DOT_CENTERS_Y = [3, 7, 11];
    const DOT_RADIUS = '1.25';

    const dotViews = DOT_CENTERS_Y.flatMap(centerY => DOT_CENTERS_X.map(centerX =>
        svgElement('circle', { cx: String(centerX), cy: String(centerY), r: DOT_RADIUS })));

    return svgElement('svg', { width: '8', height: '14', viewBox: '0 0 8 14', fill: 'currentColor', 'aria-hidden': 'true' },
        ...dotViews);
}
