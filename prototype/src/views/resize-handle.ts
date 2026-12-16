import { h, on, svg } from '../dom/build';
import { NAVIGATION_PANEL_ID } from '../element-ids';
import type { AppState } from '../state';
import type { Dispatch } from '../update';
import { plainKey } from './keys';

const KEYBOARD_STEP = 16; // px per arrow key press

/** The handle between the two panels: dragging it, or the arrow keys, Home and End, resize the navigation panel. */
export function resizeHandle(state: AppState, dispatch: Dispatch): HTMLElement {
    const { panels, resizing } = state;
    const handle = h('div', {
        class: 'resize-handle',
        role: 'separator',
        tabindex: '0',
        'aria-orientation': 'vertical',
        'aria-controls': NAVIGATION_PANEL_ID,
        'aria-label': 'Resize panels',
        // The navigation panel's share of the width, in percent
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': panels && String(Math.round(panels.navigation / panels.available * 100)),
    }, grip());

    const resizeTo = (event: Event, width: number) => {
        const { available } = measurePanels(event.currentTarget as HTMLElement);
        dispatch({ type: 'panelResized', width, available });
    };

    return on(handle, {
        // Mouse, pen and touch
        pointerdown: event => {
            const element = event.currentTarget as HTMLElement;
            // Keep receiving the pointer's events even when it leaves the handle
            element.setPointerCapture(event.pointerId);
            dispatch({ type: 'resizeStarted', pointerX: event.clientX, width: measurePanels(element).navigation });
        },
        pointermove: event => {
            if (resizing) {
                resizeTo(event, resizing.width + event.clientX - resizing.pointerX);
            }
        },
        // Fires after pointerup and pointercancel alike
        lostpointercapture: () => dispatch({ type: 'resizeEnded' }),

        keydown: event => {
            const { navigation } = measurePanels(event.currentTarget as HTMLElement);
            const widths: Record<string, number> = {
                ArrowLeft: navigation - KEYBOARD_STEP,
                ArrowRight: navigation + KEYBOARD_STEP,
                Home: 0, // update() keeps the width within its limits
                End: Infinity,
            };
            const width = widths[plainKey(event) ?? ''];
            if (width !== undefined) {
                event.preventDefault();
                resizeTo(event, width);
            }
        },
    });
}

/** How wide the navigation panel is on the page, and the width it shares with the main panel. */
export function measurePanels(handle: Element): { navigation: number; available: number } {
    const navigation = handle.previousElementSibling;
    const main = handle.nextElementSibling;
    if (!(navigation instanceof HTMLElement) || !(main instanceof HTMLElement)) {
        throw new Error('The resize handle must sit between two panels');
    }
    return { navigation: navigation.offsetWidth, available: navigation.offsetWidth + main.offsetWidth };
}

/** The handle's dots: 2 columns of 3. */
function grip(): SVGElement {
    const dots = [3, 7, 11].flatMap(cy => [2, 6].map(cx => svg('circle', { cx: String(cx), cy: String(cy), r: '1.25' })));
    return svg('svg', { width: '8', height: '14', viewBox: '0 0 8 14', fill: 'currentColor', 'aria-hidden': 'true' }, ...dots);
}
