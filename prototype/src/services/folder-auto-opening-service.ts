/**
 * The folder auto-opening service: opens a closed folder when a dragged item has rested on it for a moment.
 *
 * Without it, an item could not be dragged into a folder that is inside a closed folder: the user would have
 * to drop the item, open the folders, and start the drag again. File explorers do the same.
 *
 * Waiting is something only a timer can do, and the update functions can't start timers (they are pure).
 * So this service watches the state for "a dragged item is over a closed folder", runs the timer,
 * and when the time is up dispatches an action saying so.
 */
import { LAYERS, type Layer } from '../domain/layers';
import type { ApplicationStore } from '../state/application-store';
import { getIdOfClosedFolderUnderDraggedItem } from '../state/state-selectors';

/** How long a dragged item must stay over a closed folder before the folder opens. */
export const DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_ITEM_IN_MILLISECONDS = 600;

export function startFolderAutoOpeningService(store: ApplicationStore): void {
    // The timer that is running for each layer's tree, if any. (Only one tree can have a drag at a time,
    // but each tree's state is separate, so each is watched separately.)
    const runningTimerByLayer = new Map<Layer, ReturnType<typeof setTimeout>>();

    store.subscribeToStateChanges((newState, previousState) => {
        for (const layer of LAYERS) {
            const folderIdNow = getIdOfClosedFolderUnderDraggedItem(newState.treeByLayer[layer]);
            const folderIdBefore = getIdOfClosedFolderUnderDraggedItem(previousState.treeByLayer[layer]);

            // The state changes for many reasons while the pointer rests on a folder. As long as the folder
            // under the dragged item is the same one, the timer keeps running: it must not start over.
            if (folderIdNow === folderIdBefore) {
                continue;
            }

            // The pointer is over another folder, or over none: the wait for the previous folder is off
            clearTimeout(runningTimerByLayer.get(layer));
            runningTimerByLayer.delete(layer);

            if (folderIdNow !== null) {
                const timer = setTimeout(
                    () => store.dispatch({ type: 'itemDragRestedOnClosedFolder', layer, folderId: folderIdNow }),
                    DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_ITEM_IN_MILLISECONDS,
                );
                runningTimerByLayer.set(layer, timer);
            }
        }
    });
}
