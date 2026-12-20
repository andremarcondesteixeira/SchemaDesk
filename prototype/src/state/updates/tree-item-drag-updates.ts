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
 * The explanation outlives the drag, so that the user can read it. When it goes away is decided at the end
 * of this file: `removeExplanationOfRefusedDropWhenUserDoesSomethingElse`.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getTreeItemById, getNameAlreadyExistsMessage, getReasonTreeItemCannotMoveToFolder, canTreeItemMoveToFolder,
    moveTreeItemToFolder,
    setFolderExpanded, type ParentFolderId,
} from '../../domain/tree-items';
import { LAYERS, type Layer } from '../../domain/layers';
import type { Action } from '../actions';
import { POINTER_OUTSIDE_TREE, type ApplicationState } from '../application-state';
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
    // The element of a tree item has the item's own id as its id (see focus-request-element-ids.ts)
    return requestFocusOnElement(stateAfterDrop, treeItemDrag.draggedTreeItemId);
}

/**
 * Ends the drag. The browser reports the end of every drag, after the drop if there was one.
 *
 * What happens to the explanation of a refused drop depends on where the tree item was released:
 *   - inside the tree (so, on the folder that refuses it): the explanation stays on screen, so that
 *     the user can read why nothing moved. It goes away when they do something else
 *     (see `removeExplanationOfRefusedDropWhenUserDoesSomethingElse`, below).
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

// ---------------------------------------------------------------------------------------------------------------------
// When the explanation of a refused drop goes away
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The types of the actions that are the steps of dragging a tree item: the six that the functions above handle.
 *
 * None of them is "the user doing something else" than dragging. Each of those functions decides by itself
 * what happens to the explanation of a refused drop: that is how the explanation appears, follows the pointer,
 * and stays after the tree item is released.
 */
const TYPES_OF_ACTION_THAT_ARE_STEPS_OF_DRAGGING_A_TREE_ITEM: ReadonlySet<Action['type']> = new Set([
    'startTreeItemDrag',
    'moveTreeItemDragOverFolder',
    'moveTreeItemDragOutOfTree',
    'expandFolderUnderDraggedTreeItem',
    'dropDraggedTreeItemIntoFolder',
    'endTreeItemDrag',
]);

/**
 * The types of the actions that can arrive without the user having done anything new.
 *
 * These two have nothing to do with dragging. They are named in this file for one reason: each of them
 * can arrive right after a drop was refused, and it would take the explanation away before the user has read it.
 *
 *   - 'recordMeasuredPanelWidths' is dispatched by a service whenever the browser gives the panels another size:
 *     the window was resized, for example. That can happen at any moment, and the user may have nothing
 *     to do with it.
 *
 *   - 'cancelNamingNewTreeItem' is dispatched by a service when the user has left a name input.
 *     A press on a row to drag it is what takes the keyboard focus away from the input, and the service
 *     waits for the drag to be over before it gives up the name. So when a drag starts while a name is
 *     being typed, this action arrives just after the drag has ended: it belongs to the drag,
 *     and is not the user's next move.
 *     (The same action is dispatched when the user presses Escape in the input. No explanation is on screen
 *     then: the press on the "+" button that opened the input has removed it.)
 */
const TYPES_OF_ACTION_THAT_ARRIVE_WITHOUT_THE_USER_DOING_ANYTHING_NEW: ReadonlySet<Action['type']> = new Set([
    'recordMeasuredPanelWidths',
    'cancelNamingNewTreeItem',
]);

/**
 * Removes the explanation of a refused drop if `action` is the user doing something else than dragging.
 * For any other action, returns the state as it is.
 *
 * `updateApplicationState` calls this for every action, before it does what the action is about.
 *
 * WHY THE EXPLANATION HAS TO BE REMOVED AT ALL
 *
 * When a folder refuses a tree item because it already has one of that name, the tree says so under the
 * folder: "Order" already exists in this folder. The sentence is still there after the drag is over, because
 * that is when the user reads it. So it is not the end of the drag that takes it away, and something else must.
 * If nothing did, the sentence would:
 *
 *   - stay for good: it has no button to close it, and nothing else in the application removes it;
 *   - still be shown under a folder long after the user has gone on to something that has nothing to do
 *     with that drop: naming a new tree item, opening an entry, working in another folder;
 *   - end up saying something false. Suppose the "Order" that was in the way has never been saved, and the
 *     user closes its tab: that removes it from the folder (a rule of the domain). The sentence would go
 *     on saying that "Order" already exists there.
 *
 * THE RULE
 *
 * The explanation is about the drop that was just refused, so it stays until the user does something else.
 * "The user does something else" is every action, except those of the two lists above:
 *
 *   - the steps of dragging a tree item (the user is not doing something else: they are dragging);
 *   - what can arrive without the user doing anything new.
 *
 * WHY IT IS ONE FUNCTION, CALLED FOR EVERY ACTION
 *
 * The other way would be for every update function of what the user can do (select a tab, add a tree item,
 * press a key in the tree, ...) to remove the explanation itself. That is some twenty functions with the same
 * line, and a new one written without it would leave the explanation on screen, with nothing to tell that
 * the line is missing.
 */
export function removeExplanationOfRefusedDropWhenUserDoesSomethingElse(state: ApplicationState, action: Action): ApplicationState {
    const isActionTheUserDoingSomethingElseThanDragging =
        !TYPES_OF_ACTION_THAT_ARE_STEPS_OF_DRAGGING_A_TREE_ITEM.has(action.type)
        && !TYPES_OF_ACTION_THAT_ARRIVE_WITHOUT_THE_USER_DOING_ANYTHING_NEW.has(action.type);

    return isActionTheUserDoingSomethingElseThanDragging ? removeExplanationOfRefusedDropFromEveryTree(state) : state;
}

/**
 * Removes the explanation of a refused drop from the tree of each layer.
 *
 * Each tree has its own (`TreeState.refusedDrop`), and only one of the two trees is on screen. Both are
 * cleared, so that an explanation never waits in the hidden tree for the user to come back to its layer.
 * When neither tree has one, the state is returned as it is: the very same object.
 */
function removeExplanationOfRefusedDropFromEveryTree(state: ApplicationState): ApplicationState {
    let stateWithoutExplanations = state;
    for (const layer of LAYERS) {
        if (stateWithoutExplanations.treeByLayer[layer].refusedDrop !== null) {
            stateWithoutExplanations = changeTreeState(stateWithoutExplanations, layer, { refusedDrop: null });
        }
    }
    return stateWithoutExplanations;
}
