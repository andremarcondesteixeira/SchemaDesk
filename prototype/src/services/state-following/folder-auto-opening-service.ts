/**
 * The folder auto-opening service: opens a closed folder when a dragged tree item has rested on it for a moment.
 *
 * Without it, a tree item could not be dragged into a folder that is inside a closed folder: the user would have
 * to drop the tree item, open the folders, and start the drag again. File explorers do the same.
 *
 * Waiting is something only a timer can do, and the update functions can't start timers (they are pure).
 * So this service watches the state for "a dragged tree item is over a closed folder", runs the timer,
 * and when the time is up dispatches an action saying so.
 *
 * The timer does not make this a browser-listening service: every timer here is started and stopped by
 * a change of the state, and the service hears about nothing else.
 */
import { LAYERS, type Layer } from '../../domain/layers';
import { getIdOfClosedFolderUnderDraggedTreeItem } from '../../state/state-selectors';
import type { StateFollowingServiceStarter } from '../kinds-of-service';

/** How long a dragged tree item must stay over a closed folder before the folder opens. */
export const DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS = 600;

/** Starts opening the closed folders that a dragged tree item rests on. */
export const startFolderAutoOpeningService: StateFollowingServiceStarter = store => {
    // The timer that is running for each layer's tree, if any. (Only one tree can have a drag at a time,
    // but each tree's state is separate, so each is watched separately.)
    const runningTimerByLayer = new Map<Layer, ReturnType<typeof setTimeout>>();

    store.subscribeToStateChanges((newState, previousState) => {
        for (const layer of LAYERS) {
            const folderIdNow = getIdOfClosedFolderUnderDraggedTreeItem(newState.treeByLayer[layer]);
            const folderIdBefore = getIdOfClosedFolderUnderDraggedTreeItem(previousState.treeByLayer[layer]);

            // The state changes for many reasons while the pointer rests on a folder. As long as the folder
            // under the dragged tree item is the same one, the timer keeps running: it must not start over.
            if (folderIdNow === folderIdBefore) {
                continue;
            }

            // The pointer is over another folder, or over none: the wait for the previous folder is off
            clearTimeout(runningTimerByLayer.get(layer));
            runningTimerByLayer.delete(layer);

            if (folderIdNow !== null) {
                const timer = setTimeout(
                    () => store.dispatch({ type: 'expandFolderUnderDraggedTreeItem', layer, folderId: folderIdNow }),
                    DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS,
                );
                runningTimerByLayer.set(layer, timer);
            }
        }
    });
};
