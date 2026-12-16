import type { AppState } from '../state/application-state';
import { MAIN_PANEL_ID, NAVIGATION_PANEL_ID } from '../state/page-element-ids';
import type { Store } from '../state/store';
import type { Action } from '../state/update-application-state';

/**
 * The stylesheet lays the panels out, from the width the user asked for and the room there is.
 * This tells the state the result: at the start, and whenever either of the two changes.
 */
export function startPanelWidthMeasuringService(store: Store<AppState, Action>): void {
    const measure = () => {
        const navigation = document.getElementById(NAVIGATION_PANEL_ID)?.offsetWidth ?? 0;
        const main = document.getElementById(MAIN_PANEL_ID)?.offsetWidth ?? 0;
        store.dispatch({ type: 'panelsMeasured', navigation, available: navigation + main });
    };
    measure();
    addEventListener('resize', measure);
    store.subscribe((state, previous) => {
        if (state.navigationWidth !== previous.navigationWidth) {
            measure();
        }
    });
}
