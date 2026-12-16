/**
 * Starts the page. The data goes one way, in a loop:
 *
 *     state  ->  views draw it  ->  the user does something  ->  an action  ->  update()  ->  new state
 *
 * See README.md for the tour.
 */
import { patch } from './dom/patch';
import { LAYERS } from './kinds';
import { folderUnderDrag, INITIAL_STATE, type AppState } from './state';
import { createStore } from './store';
import { update } from './update';
import { app, APP_ID } from './views/app';
import { measurePanels } from './views/resize-handle';

/** How long a dragged item must rest on a closed folder before the folder opens */
const OPEN_FOLDER_AFTER_MS = 600;

const store = createStore(INITIAL_STATE, update);

const page = document.getElementById(APP_ID);
if (!page) {
    throw new Error(`prototype.html is missing the #${APP_ID} element`);
}

/** Makes the page show the state, then puts the keyboard focus where the last action asked for it. */
function draw(state: AppState, previous?: AppState): void {
    patch(page!, app(state, store.dispatch));
    if (state.focus && state.focus !== previous?.focus) {
        document.getElementById(state.focus.elementId)?.focus();
    }
}

draw(store.state);
store.subscribe(draw);

// A dragged item resting on a closed folder opens it after a moment. The timer follows the state:
// it restarts whenever the folder under the pointer changes.
const timers = new Map<string, ReturnType<typeof setTimeout>>();
store.subscribe((state, previous) => {
    for (const layer of LAYERS) {
        const id = folderUnderDrag(state.trees[layer]);
        if (id === folderUnderDrag(previous.trees[layer])) {
            continue;
        }
        clearTimeout(timers.get(layer));
        if (id !== null) {
            timers.set(layer, setTimeout(() => store.dispatch({ type: 'dragOpenedFolder', layer, id }), OPEN_FOLDER_AFTER_MS));
        }
    }
});

// The stylesheet decides the navigation panel's first width; the state learns it by measuring
const handle = page.querySelector('.resize-handle');
if (handle) {
    const { navigation, available } = measurePanels(handle);
    store.dispatch({ type: 'panelResized', width: navigation, available });
}
