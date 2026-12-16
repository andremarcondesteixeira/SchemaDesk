import { patch } from './dom/patch';
import { MAIN_PANEL_ID, NAVIGATION_PANEL_ID } from './element-ids';
import { LAYERS } from './kinds';
import { folderUnderDrag, INITIAL_STATE, type AppState } from './state';
import { createStore, type Store } from './store';
import { update, type Action } from './update';
import { app } from './views/app';

/** How long a dragged item must rest on a closed folder before the folder opens */
export const OPEN_FOLDER_AFTER_MS = 600;

/**
 * Starts the loop in the given element of the page:
 *
 *     state  ->  views draw it  ->  the user does something  ->  an action  ->  update()  ->  new state
 *
 * Besides drawing, two things follow the state here because they aren't part of what a view builds:
 * where the keyboard focus is, and the timer that opens a folder under a dragged item.
 * And one thing goes the other way: the panels' sizes are the page's to decide, so they are measured.
 */
export function start(page: Element): Store<AppState, Action> {
    const store = createStore(INITIAL_STATE, update);

    /** Makes the page show the state, then puts the keyboard focus where the last action asked for it. */
    function draw(state: AppState, previous?: AppState): void {
        patch(page, app(state, store.dispatch));
        if (state.focus && state.focus !== previous?.focus) {
            document.getElementById(state.focus.elementId)?.focus();
        }
    }
    draw(store.state);
    store.subscribe(draw);

    // The timer restarts whenever the folder under the dragged item changes
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    store.subscribe((state, previous) => {
        for (const layer of LAYERS) {
            const id = folderUnderDrag(state.trees[layer]);
            if (id === folderUnderDrag(previous.trees[layer])) {
                continue;
            }
            clearTimeout(timers.get(layer));
            if (id !== null) {
                const open = () => store.dispatch({ type: 'dragOpenedFolder', layer, id });
                timers.set(layer, setTimeout(open, OPEN_FOLDER_AFTER_MS));
            }
        }
    });

    // The stylesheet lays the panels out, from the width the user asked for and the room there is.
    // The state learns the result at the start, and whenever either of the two changes.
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

    return store;
}
