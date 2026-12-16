import { patch } from './dom/patch';
import { LAYERS } from './kinds';
import { folderUnderDrag, INITIAL_STATE, type AppState } from './state';
import { createStore, type Store } from './store';
import { update, type Action } from './update';
import { app } from './views/app';
import { measurePanels } from './views/resize-handle';

/** How long a dragged item must rest on a closed folder before the folder opens */
export const OPEN_FOLDER_AFTER_MS = 600;

/**
 * Starts the loop in the given element of the page:
 *
 *     state  ->  views draw it  ->  the user does something  ->  an action  ->  update()  ->  new state
 *
 * Besides drawing, two things follow the state here because they aren't part of what a view builds:
 * where the keyboard focus is, and the timer that opens a folder under a dragged item.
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

    // The stylesheet decides the navigation panel's first width; the state learns it by measuring
    const handle = page.querySelector('.resize-handle');
    if (handle) {
        const { navigation, available } = measurePanels(handle);
        store.dispatch({ type: 'panelResized', width: navigation, available });
    }

    return store;
}
