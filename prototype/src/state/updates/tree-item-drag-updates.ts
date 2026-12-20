/**
 * How the state changes while the user drags a tree item to another folder of the same tree.
 *
 * The life of a drag, and the function that handles each step:
 *
 *   the user starts dragging a row            -> `startTreeItemDrag`
 *   the pointer moves over the tree           -> `moveTreeItemDragOverFolder`     (many times)
 *   the pointer rests on a closed folder      -> `expandFolderUnderDraggedTreeItem`  (after a moment, from a timer)
 *   the pointer leaves the tree               -> `moveTreeItemDragOutOfTree`
 *   the user releases where a drop is allowed -> `dropDraggedTreeItemIntoFolder`
 *   the drag is over, however it ended        -> `endTreeItemDrag`                 (always the last step)
 *
 * A drop is refused in three cases (see `ReasonTreeItemCannotMove` in tree-items.ts). Only one of them is explained
 * to the user: the destination already has a tree item with that name. The explanation is `TreeState.refusedDrop`.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getTreeItemById, getNameAlreadyExistsMessage, getReasonTreeItemCannotMoveToFolder, canTreeItemMoveToFolder,
    moveTreeItemToFolder,
    setFolderExpanded, type ParentFolderId,
} from '../../domain/tree-items';
import { LAYERS, type Layer } from '../../domain/layers';
import { POINTER_OUTSIDE_TREE, type ApplicationState } from '../application-state';
import { getTreeItemElementId } from '../focus-request-element-ids';
import { changeTreeState, requestFocusOnElement } from './shared-update-helpers';

/** Starts a drag: remembers which tree item is being dragged. The pointer is not over a destination yet. */
export function startTreeItemDrag(state: ApplicationState, layer: Layer, draggedTreeItemId: string): ApplicationState {
    return changeTreeState(state, layer, {
        treeItemDrag: { draggedTreeItemId, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
        refusedDrop: null, // an explanation left on screen by an earlier drag goes away when a new drag starts
    });
}

/**
 * Records the folder that a drop would go into now, as the pointer moves over the tree.
 *
 * If that folder already has a tree item with the dragged item's name, the drop there would be refused,
 * and the explanation is shown right away, while the user is still holding the tree item.
 * Moving on to any other place removes the explanation.
 *
 * @param destinationFolderId the folder under the pointer, or `ROOT_FOLDER`.
 */
export function moveTreeItemDragOverFolder(
    state: ApplicationState,
    layer: Layer,
    destinationFolderId: ParentFolderId,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const treeItemDrag = treeState.treeItemDrag;
    if (!treeItemDrag) {
        return state; // what is being dragged over this tree is not one of its tree items
    }
    if (treeItemDrag.destinationFolderIdUnderPointer === destinationFolderId) {
        // The browser repeats the event many times a second while the pointer stays in the same place.
        // Returning the same state keeps the page from being drawn again each time.
        return state;
    }

    const reasonTreeItemCannotMove =
        getReasonTreeItemCannotMoveToFolder(treeState.treeItemsById, treeItemDrag.draggedTreeItemId, destinationFolderId);
    const draggedTreeItemName = getTreeItemById(treeState.treeItemsById, treeItemDrag.draggedTreeItemId).name;

    return changeTreeState(state, layer, {
        treeItemDrag: { ...treeItemDrag, destinationFolderIdUnderPointer: destinationFolderId },
        refusedDrop: reasonTreeItemCannotMove === 'name-already-exists'
            ? { refusingFolderId: destinationFolderId, explanation: getNameAlreadyExistsMessage(draggedTreeItemName) }
            : null,
    });
}

/**
 * Records that the pointer left the tree: a drop now would go nowhere.
 *
 * The explanation of a refused drop is NOT removed from the state here, although the tree stops showing it
 * (see `getRefusedDropToShow`). Browsers report that the pointer left the tree just before they report
 * the end of the drag, even when the tree item was released inside the tree; `endTreeItemDrag`, which knows where
 * the tree item really was released, decides what happens to the explanation.
 */
export function moveTreeItemDragOutOfTree(state: ApplicationState, layer: Layer): ApplicationState {
    const treeItemDrag = state.treeByLayer[layer].treeItemDrag;
    if (!treeItemDrag || treeItemDrag.destinationFolderIdUnderPointer === POINTER_OUTSIDE_TREE) {
        return state; // nothing is being dragged, or the pointer was outside already
    }
    return changeTreeState(state, layer, {
        treeItemDrag: { ...treeItemDrag, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
    });
}

/**
 * Opens the closed folder that the dragged tree item has been resting on, so that the folders inside it
 * can be reached without dropping the tree item first.
 *
 * The timer that leads here was started a moment ago; if the pointer has moved to another place since,
 * the folder stays closed.
 */
export function expandFolderUnderDraggedTreeItem(state: ApplicationState, layer: Layer, folderId: string): ApplicationState {
    const treeState = state.treeByLayer[layer];
    if (treeState.treeItemDrag?.destinationFolderIdUnderPointer !== folderId) {
        return state; // the drag is over, or the pointer is no longer on this folder
    }
    return changeTreeState(state, layer, { treeItemsById: setFolderExpanded(treeState.treeItemsById, folderId, true) });
}

/**
 * Moves the dragged tree item into the folder it was dropped on, and ends the drag.
 *
 * The destination folder is opened, so that the user sees where the tree item went, and the moved item becomes
 * the tree's current tree item and gets the keyboard focus. Its highlight, its tab and its unsaved state stay
 * as they were: moving a tree item is not editing it.
 *
 * A drop where the tree item can't go changes nothing. (`endTreeItemDrag` then ends the drag.)
 */
export function dropDraggedTreeItemIntoFolder(
    state: ApplicationState,
    layer: Layer,
    destinationFolderId: ParentFolderId,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const treeItemDrag = treeState.treeItemDrag;
    if (!treeItemDrag || !canTreeItemMoveToFolder(treeState.treeItemsById, treeItemDrag.draggedTreeItemId, destinationFolderId)) {
        return state;
    }
    const treeItemsWithTreeItemMoved =
        moveTreeItemToFolder(treeState.treeItemsById, treeItemDrag.draggedTreeItemId, destinationFolderId);

    const stateAfterDrop = changeTreeState(state, layer, {
        treeItemsById: setFolderExpanded(treeItemsWithTreeItemMoved, destinationFolderId, true),
        currentTreeItemId: treeItemDrag.draggedTreeItemId,
        treeItemDrag: null,
        refusedDrop: null,
    });
    return requestFocusOnElement(stateAfterDrop, getTreeItemElementId(treeItemDrag.draggedTreeItemId));
}

/**
 * Ends the drag. The browser reports the end of every drag, after the drop if there was one.
 *
 * What happens to the explanation of a refused drop depends on where the tree item was released:
 *   - inside the tree (so, on the folder that refuses it): the explanation stays on screen, so that
 *     the user can read why nothing moved. It goes away at their next action.
 *   - outside the tree: the user gave up the move, so there is nothing left to explain.
 */
export function endTreeItemDrag(state: ApplicationState, layer: Layer, endedInsideTree: boolean): ApplicationState {
    const treeState = state.treeByLayer[layer];
    if (!treeState.treeItemDrag) {
        return state; // the drag ended already: the tree item was dropped
    }
    return changeTreeState(state, layer, {
        treeItemDrag: null,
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
