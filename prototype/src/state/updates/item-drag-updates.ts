/**
 * How the state changes while the user drags a tree item to another folder of the same tree.
 *
 * The life of a drag, and the function that handles each step:
 *
 *   the user starts dragging a row            -> `startItemDrag`
 *   the pointer moves over the tree           -> `moveItemDragOverFolder`     (many times)
 *   the pointer rests on a closed folder      -> `expandFolderUnderDraggedItem`  (after a moment, from a timer)
 *   the pointer leaves the tree               -> `moveItemDragOutOfTree`
 *   the user releases where a drop is allowed -> `dropDraggedItemIntoFolder`
 *   the drag is over, however it ended        -> `endItemDrag`                 (always the last step)
 *
 * A drop is refused in three cases (see `ReasonItemCannotMove` in item-tree.ts). Only one of them is explained
 * to the user: the destination already has an item with that name. The explanation is `TreeState.refusedDrop`.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getItemById, getNameAlreadyExistsMessage, getReasonItemCannotMoveToFolder, canItemMoveToFolder, moveItemToFolder,
    setFolderExpanded, type ParentFolderId,
} from '../../domain/item-tree';
import { LAYERS, type Layer } from '../../domain/layers';
import { POINTER_OUTSIDE_TREE, type ApplicationState } from '../application-state';
import { getTreeItemElementId } from '../page-element-ids';
import { changeTreeState, requestFocusOnElement } from './shared-update-helpers';

/** Starts a drag: remembers which item is being dragged. The pointer is not over a destination yet. */
export function startItemDrag(state: ApplicationState, layer: Layer, draggedItemId: string): ApplicationState {
    return changeTreeState(state, layer, {
        itemDrag: { draggedItemId, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
        refusedDrop: null, // an explanation left on screen by an earlier drag goes away when a new drag starts
    });
}

/**
 * Records the folder that a drop would go into now, as the pointer moves over the tree.
 *
 * If that folder already has an item with the dragged item's name, the drop there would be refused,
 * and the explanation is shown right away, while the user is still holding the item.
 * Moving on to any other place removes the explanation.
 *
 * @param destinationFolderId the folder under the pointer, or `ROOT_OF_TREE`.
 */
export function moveItemDragOverFolder(
    state: ApplicationState,
    layer: Layer,
    destinationFolderId: ParentFolderId,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const itemDrag = treeState.itemDrag;
    if (!itemDrag) {
        return state; // what is being dragged over this tree is not one of its items
    }
    if (itemDrag.destinationFolderIdUnderPointer === destinationFolderId) {
        // The browser repeats the event many times a second while the pointer stays in the same place.
        // Returning the same state keeps the page from being drawn again each time.
        return state;
    }

    const reasonItemCannotMove = getReasonItemCannotMoveToFolder(treeState.itemsById, itemDrag.draggedItemId, destinationFolderId);
    const draggedItemName = getItemById(treeState.itemsById, itemDrag.draggedItemId).name;

    return changeTreeState(state, layer, {
        itemDrag: { ...itemDrag, destinationFolderIdUnderPointer: destinationFolderId },
        refusedDrop: reasonItemCannotMove === 'name-already-exists'
            ? { refusingFolderId: destinationFolderId, explanation: getNameAlreadyExistsMessage(draggedItemName) }
            : null,
    });
}

/**
 * Records that the pointer left the tree: a drop now would go nowhere.
 *
 * The explanation of a refused drop is NOT removed from the state here, although the tree stops showing it
 * (see `getRefusedDropToShow`). Browsers report that the pointer left the tree just before they report
 * the end of the drag, even when the item was released inside the tree; `endItemDrag`, which knows where
 * the item really was released, decides what happens to the explanation.
 */
export function moveItemDragOutOfTree(state: ApplicationState, layer: Layer): ApplicationState {
    const itemDrag = state.treeByLayer[layer].itemDrag;
    if (!itemDrag || itemDrag.destinationFolderIdUnderPointer === POINTER_OUTSIDE_TREE) {
        return state; // nothing is being dragged, or the pointer was outside already
    }
    return changeTreeState(state, layer, {
        itemDrag: { ...itemDrag, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
    });
}

/**
 * Opens the closed folder that the dragged item has been resting on, so that the folders inside it
 * can be reached without dropping the item first.
 *
 * The timer that leads here was started a moment ago; if the pointer has moved to another place since,
 * the folder stays closed.
 */
export function expandFolderUnderDraggedItem(state: ApplicationState, layer: Layer, folderId: string): ApplicationState {
    const treeState = state.treeByLayer[layer];
    if (treeState.itemDrag?.destinationFolderIdUnderPointer !== folderId) {
        return state; // the drag is over, or the pointer is no longer on this folder
    }
    return changeTreeState(state, layer, { itemsById: setFolderExpanded(treeState.itemsById, folderId, true) });
}

/**
 * Moves the dragged item into the folder it was dropped on, and ends the drag.
 *
 * The destination folder is opened, so that the user sees where the item went, and the moved item becomes
 * the tree's current item and gets the keyboard focus. Its highlight, its tab and its unsaved state stay
 * as they were: moving an item is not editing it.
 *
 * A drop where the item can't go changes nothing. (`endItemDrag` then ends the drag.)
 */
export function dropDraggedItemIntoFolder(
    state: ApplicationState,
    layer: Layer,
    destinationFolderId: ParentFolderId,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const itemDrag = treeState.itemDrag;
    if (!itemDrag || !canItemMoveToFolder(treeState.itemsById, itemDrag.draggedItemId, destinationFolderId)) {
        return state;
    }
    const itemsWithItemMoved = moveItemToFolder(treeState.itemsById, itemDrag.draggedItemId, destinationFolderId);

    const stateAfterDrop = changeTreeState(state, layer, {
        itemsById: setFolderExpanded(itemsWithItemMoved, destinationFolderId, true),
        currentItemId: itemDrag.draggedItemId,
        itemDrag: null,
        refusedDrop: null,
    });
    return requestFocusOnElement(stateAfterDrop, getTreeItemElementId(itemDrag.draggedItemId));
}

/**
 * Ends the drag. The browser reports the end of every drag, after the drop if there was one.
 *
 * What happens to the explanation of a refused drop depends on where the item was released:
 *   - inside the tree (so, on the folder that refuses it): the explanation stays on screen, so that
 *     the user can read why nothing moved. It goes away at their next action.
 *   - outside the tree: the user gave up the move, so there is nothing left to explain.
 */
export function endItemDrag(state: ApplicationState, layer: Layer, endedInsideTree: boolean): ApplicationState {
    const treeState = state.treeByLayer[layer];
    if (!treeState.itemDrag) {
        return state; // the drag ended already: the item was dropped
    }
    return changeTreeState(state, layer, {
        itemDrag: null,
        refusedDrop: endedInsideTree ? treeState.refusedDrop : null,
    });
}

/**
 * Removes the explanation of a refused drop from every tree.
 *
 * `updateApplicationState` calls this before it handles any action that means the user did something else
 * than dragging: the explanation is meant to stay only until then.
 */
export function clearRefusedDropExplanations(state: ApplicationState): ApplicationState {
    let stateWithoutExplanations = state;
    for (const layer of LAYERS) {
        if (stateWithoutExplanations.treeByLayer[layer].refusedDrop !== null) {
            stateWithoutExplanations = changeTreeState(stateWithoutExplanations, layer, { refusedDrop: null });
        }
    }
    return stateWithoutExplanations;
}
