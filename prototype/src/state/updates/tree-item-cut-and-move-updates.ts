/**
 * How the state changes while the user moves a tree item to another folder of the same tree WITH THE KEYBOARD.
 *
 * A drag needs a mouse (tree-item-drag-updates.ts). The keyboard does the same move in two steps,
 * the way a file explorer does it:
 *
 *   Control+X on a tree item           -> the item is CUT: marked as the one to move  (`cutTreeItem`)
 *   Control+V on another tree item     -> the cut item moves to where that item is    (`moveCutTreeItemIntoFolder`)
 *   Control+Shift+V anywhere in a tree -> the cut item moves to the root folder       (`moveCutTreeItemIntoFolder`)
 *   Escape                             -> the cut item stays where it is              (`cancelCutOfTreeItem`)
 *
 * (On a Mac, the Command key takes the place of Control.)
 *
 * The same rules decide whether the item can go into a folder as for a drop (`ReasonTreeItemCannotMove`,
 * in src/domain/tree-items.ts), and a refusal because of the name is shown in the tree in the same way
 * (`TreeState.refusedDrop`).
 *
 * EVERY STEP IS SAID TO ASSISTIVE TECHNOLOGY. A sighted user sees the cut item dimmed, and sees it
 * arrive in its new folder; a screen reader user is told, each time, what happened and what can be done next.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getFolderName, getNameAlreadyExistsMessage, getTreeItemById,
    type FolderIdOfAnyTree, type ParentFolderIdIn, type TreeEntry, type TreeItemIdIn,
} from '../../domain/tree-items';
import type { ApplicationState } from '../application-state';
import type { TreeOfLayer } from '../trees-of-layers';
import { announce } from './announcements';
import { moveTreeItemIntoFolderAndShowIt } from './tree-item-moves';

/**
 * Cuts a tree item: marks it as the item that `moveCutTreeItemIntoFolder` will move.
 * A tree has one cut item at most: cutting another item takes the place of the first.
 */
export function cutTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    const treeItemName = getTreeItemById(tree.getTreeState(state).tree, treeItemId).name;
    return announce(
        tree.changeTreeState(state, { cutTreeItemId: treeItemId }),
        `"${treeItemName}" is cut. Press Control+V on a folder to move it there, `
        + `Control+Shift+V to move it to "${tree.layer}", or Escape to leave it where it is.`,
    );
}

/**
 * Moves the cut tree item into a folder, if it can go there. Whether it can is not checked here first:
 * the move is asked for, and the domain's answer says what came of it.
 *
 * When it can't, the tree item stays cut, so that the user can try another folder, and they are told why:
 *   - the folder already has a tree item of that name: the tree shows the explanation under the folder,
 *     exactly as for a refused drop, and the same sentence is said to assistive technology;
 *   - the tree item is in that folder already, or the folder is the cut folder itself or inside it:
 *     nothing is shown in the tree (as for a drag, where such a folder is just not a place to drop),
 *     and the reason is said to assistive technology.
 *
 * @param destinationFolderId the folder to move the cut tree item into, or `ROOT_FOLDER`.
 */
export function moveCutTreeItemIntoFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    const cutTreeItemId = treeState.cutTreeItemId;
    if (cutTreeItemId === null) {
        return state; // nothing is cut in this tree
    }
    const moveResult = moveTreeItemIntoFolderAndShowIt(state, tree, cutTreeItemId, destinationFolderId);
    if (moveResult.outcome === 'moved') {
        return moveResult.stateAfterMove;
    }
    const cutTreeItemName = getTreeItemById(treeState.tree, cutTreeItemId).name;
    const destinationFolderName = getFolderName(treeState.tree, tree.layer, destinationFolderId);

    switch (moveResult.reason) {
        case 'name-already-exists': {
            const explanation = getNameAlreadyExistsMessage(cutTreeItemName);
            return announce(
                tree.changeTreeState(state, { refusedDrop: { refusingFolderId: destinationFolderId, explanation } }),
                `"${cutTreeItemName}" was not moved to "${destinationFolderName}": ${explanation}`,
            );
        }
        case 'already-in-that-folder':
            return announce(state, `"${cutTreeItemName}" is already in "${destinationFolderName}".`);

        case 'folder-into-itself':
            return announce(state, `"${cutTreeItemName}" can't be moved into itself.`);
    }
}

/** Gives up the move: the cut tree item stays where it is, and is no longer cut. */
export function cancelCutOfTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    if (treeState.cutTreeItemId === null) {
        return state; // nothing is cut in this tree
    }
    const cutTreeItemName = getTreeItemById(treeState.tree, treeState.cutTreeItemId).name;
    return announce(tree.changeTreeState(state, { cutTreeItemId: null }), `"${cutTreeItemName}" stays where it is.`);
}
