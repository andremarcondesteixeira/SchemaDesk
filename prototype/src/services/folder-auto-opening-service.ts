import { LAYERS } from '../domain/item-kinds';
import { folderUnderDrag, type AppState } from '../state/application-state';
import type { Store } from '../state/store';
import type { Action } from '../state/update-application-state';

/** How long a dragged item must rest on a closed folder before the folder opens */
export const OPEN_FOLDER_AFTER_MS = 600;

/** Opens a closed folder when a dragged item has rested on it for a moment, so that the folders inside can be reached. */
export function startFolderAutoOpeningService(store: Store<AppState, Action>): void {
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
}
