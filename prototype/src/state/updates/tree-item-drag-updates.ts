/**
 * How the state changes while the user drags a tree item to another folder of the same tree.
 *
 * The life of a drag, and the function that handles each step:
 *
 *   the user starts dragging a row            -> `startTreeItemDrag`
 *   the pointer moves over the tree           -> `recordFolderUnderDraggedTreeItem`  (many times)
 *   the pointer rests on a collapsed folder   -> `expandFolderUnderDraggedTreeItem`  (after a moment, from a timer)
 *   the pointer leaves the tree               -> `recordDraggedTreeItemLeftTree`
 *   the user releases the tree item on a row  -> `dropDraggedTreeItemIntoFolder`
 *   the drag is over, however it ended        -> `endTreeItemDrag`                   (always the last step)
 *
 * (A tree item can also be moved with the keyboard: see tree-item-cut-and-move-updates.ts.)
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
    getNameAlreadyExistsMessage, getReasonTreeItemCannotMoveToFolder, getTreeItemById,
    type FolderIdOfAnyTree, type ParentFolderIdIn, type TreeEntry, type TreeItemIdIn,
} from '../../domain/tree-items';
import type { Action, PlaceWhereTreeItemDragEnded } from '../actions';
import { POINTER_OUTSIDE_TREE, type ApplicationState } from '../application-state';
import { DATA_TREE, SCHEMA_TREE, type TreeOfLayer } from '../trees-of-layers';
import { expandFolder } from './folder-expansions';
import { moveTreeItemIntoFolderAndShowIt } from './tree-item-moves';

/** Starts a drag: remembers which tree item is being dragged. The pointer is not over a destination yet. */
export function startTreeItemDrag<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    draggedTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    return tree.changeTreeState(state, {
        treeItemDrag: { draggedTreeItemId, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
        refusedDrop: null, // an explanation left on screen by an earlier drag goes away when a new drag starts
    });
}

/**
 * Records the folder that a drop would go into now, as the pointer moves over the tree.
 * Nothing is moved yet: the tree item moves when it is dropped.
 *
 * If that folder already has a tree item with the dragged item's name, the drop there would be refused,
 * and the explanation is shown right away, while the user is still holding the tree item.
 * Moving on to any other place removes the explanation.
 *
 * @param destinationFolderId the folder under the pointer, or `ROOT_FOLDER`.
 */
export function recordFolderUnderDraggedTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    const treeItemDrag = treeState.treeItemDrag;
    if (treeItemDrag === null) {
        return state; // what is being dragged over this tree is not one of its tree items
    }
    if (treeItemDrag.destinationFolderIdUnderPointer === destinationFolderId) {
        // The browser repeats the event many times a second while the pointer stays in the same place.
        // Returning the same state keeps the page from being drawn again each time.
        return state;
    }

    const reasonTreeItemCannotMove =
        getReasonTreeItemCannotMoveToFolder(treeState.tree, treeItemDrag.draggedTreeItemId, destinationFolderId);
    const draggedTreeItemName = getTreeItemById(treeState.tree, treeItemDrag.draggedTreeItemId).name;

    return tree.changeTreeState(state, {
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
 * the end of the drag, even when the tree item was released inside the tree; `endTreeItemDrag`, which is told
 * where the tree item really was released, decides what happens to the explanation.
 */
export function recordDraggedTreeItemLeftTree<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    const treeItemDrag = tree.getTreeState(state).treeItemDrag;
    if (treeItemDrag === null || treeItemDrag.destinationFolderIdUnderPointer === POINTER_OUTSIDE_TREE) {
        return state; // nothing is being dragged, or the pointer was outside already
    }
    return tree.changeTreeState(state, {
        treeItemDrag: { ...treeItemDrag, destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE },
    });
}

/**
 * Expands the collapsed folder that the dragged tree item has been resting on, so that the folders inside it
 * can be reached without dropping the tree item first.
 *
 * The timer that leads here was started a moment ago; if the pointer has moved to another place since,
 * the folder stays collapsed.
 */
export function expandFolderUnderDraggedTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    folderId: FolderIdOfTree,
): ApplicationState {
    if (tree.getTreeState(state).treeItemDrag?.destinationFolderIdUnderPointer !== folderId) {
        return state; // the drag is over, or the pointer is no longer on this folder
    }
    return expandFolder(state, tree, folderId);
}

/**
 * Moves the dragged tree item into the folder it was dropped on, and ends the drag.
 *
 * The destination folder is expanded, so that the user sees where the tree item went, and the moved item becomes
 * the tree's current tree item and gets the keyboard focus (see `moveTreeItemIntoFolderAndShowIt`).
 *
 * A drop where the tree item can't go changes nothing. (`endTreeItemDrag` then ends the drag.) Nothing is
 * said about the refusal here: the one refusal that is explained to the user was explained while the tree
 * item was still held over the folder (see `recordFolderUnderDraggedTreeItem`).
 *
 * Neither the view nor this function checks whether the item can go there before asking for the move:
 * the domain applies its own rules when it is asked to move the item, and says what came of it.
 */
export function dropDraggedTreeItemIntoFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): ApplicationState {
    const treeItemDrag = tree.getTreeState(state).treeItemDrag;
    if (treeItemDrag === null) {
        return state; // what was dropped on this tree is not one of its tree items
    }
    const moveResult = moveTreeItemIntoFolderAndShowIt(state, tree, treeItemDrag.draggedTreeItemId, destinationFolderId);
    return moveResult.outcome === 'moved' ? moveResult.stateAfterMove : state;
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
export function endTreeItemDrag<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    placeWhereDragEnded: PlaceWhereTreeItemDragEnded,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    if (treeState.treeItemDrag === null) {
        return state; // the drag ended already: the tree item was dropped
    }
    return tree.changeTreeState(state, {
        treeItemDrag: null,
        refusedDrop: placeWhereDragEnded === 'inside-tree' ? treeState.refusedDrop : null,
    });
}

// ---------------------------------------------------------------------------------------------------------------------
// When the explanation of a refused drop goes away
// ---------------------------------------------------------------------------------------------------------------------

/**
 * What an action is to the explanation of a refused drop: whether the explanation outlives it.
 *
 *   - 'step-of-dragging-a-tree-item': the user is not doing something else: they are dragging. The update
 *     function of each of these actions decides by itself what happens to the explanation: that is how
 *     the explanation appears, follows the pointer, and stays after the tree item is released.
 *
 *   - 'arrives-without-the-user-doing-anything-new': the action can arrive right after a drop was refused
 *     without the user having done anything, and it would take the explanation away before they have read it.
 *
 *   - 'the-user-doing-something-else': everything else. The explanation is removed.
 */
type WhatActionIsToARefusedDrop =
    | 'step-of-dragging-a-tree-item'
    | 'arrives-without-the-user-doing-anything-new'
    | 'the-user-doing-something-else';

/**
 * What each action is to the explanation of a refused drop.
 *
 * EVERY ACTION IS IN THIS LIST, and the compiler sees to it: the list is typed by the types of all
 * the actions, so an action added to actions.ts is an error here until someone has decided what it is.
 * (With a list of exceptions instead, a new step of the drag left out of it would count as "the user
 * doing something else", and take the explanation away in the middle of a drag.)
 *
 * The two that arrive without the user doing anything new:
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
 *
 * The three actions of moving a tree item with the keyboard are the user doing something else than dragging.
 * 'moveCutTreeItemIntoFolder' may then show an explanation of its own, for its own refused move.
 */
const WHAT_EACH_ACTION_IS_TO_A_REFUSED_DROP: Readonly<Record<Action['type'], WhatActionIsToARefusedDrop>> = {
    startTreeItemDrag: 'step-of-dragging-a-tree-item',
    recordFolderUnderDraggedTreeItem: 'step-of-dragging-a-tree-item',
    recordDraggedTreeItemLeftTree: 'step-of-dragging-a-tree-item',
    expandFolderUnderDraggedTreeItem: 'step-of-dragging-a-tree-item',
    dropDraggedTreeItemIntoFolder: 'step-of-dragging-a-tree-item',
    endTreeItemDrag: 'step-of-dragging-a-tree-item',

    recordMeasuredPanelWidths: 'arrives-without-the-user-doing-anything-new',
    cancelNamingNewTreeItem: 'arrives-without-the-user-doing-anything-new',

    selectLayer: 'the-user-doing-something-else',
    selectLayerReachedByNavigationKey: 'the-user-doing-something-else',
    startNamingNewTreeItem: 'the-user-doing-something-else',
    clearNewTreeItemNameError: 'the-user-doing-something-else',
    addTreeItemWithSubmittedName: 'the-user-doing-something-else',
    makeTreeItemCurrent: 'the-user-doing-something-else',
    activateTreeItem: 'the-user-doing-something-else',
    navigateTreeWithKey: 'the-user-doing-something-else',
    clearCurrentAndHighlightedTreeItems: 'the-user-doing-something-else',
    cutTreeItem: 'the-user-doing-something-else',
    moveCutTreeItemIntoFolder: 'the-user-doing-something-else',
    cancelCutOfTreeItem: 'the-user-doing-something-else',
    selectEntryTab: 'the-user-doing-something-else',
    selectEntryTabReachedByNavigationKey: 'the-user-doing-something-else',
    closeEntryTab: 'the-user-doing-something-else',
    startResizeHandleDrag: 'the-user-doing-something-else',
    resizeNavigationPanelToFollowPointer: 'the-user-doing-something-else',
    endResizeHandleDrag: 'the-user-doing-something-else',
    resizeNavigationPanelWithKey: 'the-user-doing-something-else',
};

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
 * Which actions are "the user doing something else" is said, action by action, in the list above.
 *
 * WHY IT IS ONE FUNCTION, CALLED FOR EVERY ACTION
 *
 * The other way would be for every update function of what the user can do (select a tab, add a tree item,
 * press a key in the tree, ...) to remove the explanation itself. That is some twenty functions with the same
 * line, and a new one written without it would leave the explanation on screen, with nothing to tell that
 * the line is missing.
 */
export function removeExplanationOfRefusedDropWhenUserDoesSomethingElse(state: ApplicationState, action: Action): ApplicationState {
    return WHAT_EACH_ACTION_IS_TO_A_REFUSED_DROP[action.type] === 'the-user-doing-something-else'
        ? removeExplanationOfRefusedDropFromEveryTree(state)
        : state;
}

/**
 * Removes the explanation of a refused drop from the tree of each layer.
 *
 * Each tree has its own (`TreeState.refusedDrop`), and only one of the two trees is on screen. Both are
 * cleared, so that an explanation never waits in the hidden tree for the user to come back to its layer.
 * When neither tree has one, the state is returned as it is: the very same object.
 */
function removeExplanationOfRefusedDropFromEveryTree(state: ApplicationState): ApplicationState {
    // Written out once per tree
    return removeExplanationOfRefusedDrop(removeExplanationOfRefusedDrop(state, SCHEMA_TREE), DATA_TREE);
}

/** Removes the explanation of a refused drop from one tree. The very same state when the tree has none. */
function removeExplanationOfRefusedDrop<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    return tree.getTreeState(state).refusedDrop === null ? state : tree.changeTreeState(state, { refusedDrop: null });
}
