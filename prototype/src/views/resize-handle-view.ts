import { h, on, svg } from '../dom/build-elements';
import { NAVIGATION_PANEL_ID } from '../state/page-element-ids';
import type { AppState } from '../state/application-state';
import { MIN_PANEL_WIDTH, type Dispatch, type ResizeStep } from '../state/update-application-state';
import { plainKey } from '../dom/keyboard-events';

const KEYS: Record<string, ResizeStep> = {
    ArrowLeft: 'narrower', ArrowRight: 'wider', Home: 'narrowest', End: 'widest',
};

/** The handle between the two panels: dragging it, or the arrow keys, Home and End, resize the navigation panel. */
export function resizeHandle(state: AppState, dispatch: Dispatch): HTMLElement {
    // What assistive technology is told: the navigation panel's share of the width, in percent,
    // and the least and the most the handle can set it to
    const percent = (width: number) => state.panels && String(Math.round(width / state.panels.available * 100));
    const narrowest = percent(MIN_PANEL_WIDTH);
    const widest = state.panels && percent(state.panels.available - MIN_PANEL_WIDTH);

    const handle = h('div', {
        class: 'resize-handle',
        role: 'separator',
        tabindex: '0',
        'aria-orientation': 'vertical',
        'aria-controls': NAVIGATION_PANEL_ID,
        'aria-label': 'Resize panels',
        'aria-valuemin': narrowest,
        'aria-valuemax': widest,
        'aria-valuenow': state.panels && percent(state.panels.navigation),
    }, grip());

    return on(handle, {
        // Mouse, pen and touch
        pointerdown: event => {
            if (event.button !== 0) {
                return; // not the main button: a right click opens the browser's menu
            }
            // Keep receiving the pointer's events even when it leaves the handle
            (event.currentTarget as Element).setPointerCapture(event.pointerId);
            dispatch({ type: 'resizeStarted', pointerX: event.clientX });
        },
        pointermove: event => {
            if (state.resizing) {
                dispatch({ type: 'resizeDragged', pointerX: event.clientX });
            }
        },
        // Fires after pointerup and pointercancel alike
        lostpointercapture: () => dispatch({ type: 'resizeEnded' }),

        keydown: event => {
            const to = KEYS[plainKey(event) ?? ''];
            if (to) {
                event.preventDefault();
                dispatch({ type: 'resizeKeyPressed', to });
            }
        },
    });
}

/** The handle's dots: 2 columns of 3. */
function grip(): SVGElement {
    const dots = [3, 7, 11].flatMap(cy => [2, 6].map(cx => svg('circle', { cx: String(cx), cy: String(cy), r: '1.25' })));
    return svg('svg', { width: '8', height: '14', viewBox: '0 0 8 14', fill: 'currentColor', 'aria-hidden': 'true' }, ...dots);
}
