/**
 * Moving a tree item into a folder of its tree, and showing the user where it went.
 *
 * A tree item is moved in two ways: it is dragged to a folder and dropped there (tree-item-drag-updates.ts),
 * or it is cut and moved with the keyboard (tree-item-cut-and-move-updates.ts). Both end with the same move,
 * shown in the same way, and that is what is here: once, so that a move done with the mouse and a move done
 * with the keyboard can never come to look different.
 *
 * What the two do NOT share stays in their own files: what each tells the user when the move is refused.
 *
 * Like every function in src/state/, this one is pure: it returns a new value and leaves the state
 * it was given as it was.
 */
import {
    expandFolder, getFolderName, getTreeItemById, moveTreeItemToFolder,
    type ParentFolderId, type ReasonTreeItemCannotMove, type TreeItemId,
} from '../../domain/tree-items';
import type { Layer } from '../../domain/layers';
import type { ApplicationState } from '../application-state';
import { announce } from './announcements';
import { requestFocusOnElement } from './focus-requests';
import { changeTreeState } from './tree-state-changes';

/**
 * What comes of asking for a tree item to be moved into a folder: the state after the move,
 * or the reason why the domain refused the move, in which case no state was made.
 */
export type TreeItemMoveIntoFolderResult =
    | { readonly outcome: 'moved'; readonly stateAfterMove: ApplicationState }
    | { readonly outcome: 'refused'; readonly reason: ReasonTreeItemCannotMove };

/**
 * Moves a tree item into a folder of its tree, if the domain allows the move, and shows the user where it went:
 *
 *   - the destination folder is expanded, so that the tree item can be seen in it;
 *   - the moved tree item becomes the tree's current item, and gets the keyboard focus;
 *   - nothing is being dragged or cut any more, and no refused drop is left to explain;
 *   - assistive technology is told where the tree item went.
 *
 * The item's highlight, its tab and its unsaved state stay as they were: moving a tree item is not editing it.
 *
 * WHETHER the move is allowed is not decided here, and callers do not check it first either: the domain's
 * `moveTreeItemToFolder` applies its own rules, and its refusal is handed back as it is, for the caller
 * to tell the user in its own way.
 */
export function moveTreeItemIntoFolderAndShowIt(
    state: ApplicationState,
    layer: Layer,
    movedTreeItemId: TreeItemId,
    destinationFolderId: ParentFolderId,
): TreeItemMoveIntoFolderResult {
    const treeItemsById = state.treeByLayer[layer].treeItemsById;
    const moveResult = moveTreeItemToFolder(treeItemsById, movedTreeItemId, destinationFolderId);
    if (moveResult.outcome === 'refused') {
        return moveResult;
    }

    const stateWithTreeItemMoved = changeTreeState(state, layer, {
        treeItemsById: expandFolder(moveResult.treeItemsById, destinationFolderId),
        currentTreeItemId: movedTreeItemId,
        treeItemDrag: null,
        cutTreeItemId: null,
        refusedDrop: null,
    });
    const movedTreeItemName = getTreeItemById(treeItemsById, movedTreeItemId).name;
    const destinationFolderName = getFolderName(treeItemsById, layer, destinationFolderId);
    // The element of a tree item has the item's own id as its id (see focus-request-element-ids.ts)
    const stateAfterMove = announce(
        requestFocusOnElement(stateWithTreeItemMoved, movedTreeItemId),
        `"${movedTreeItemName}" moved to "${destinationFolderName}".`,
    );
    return { outcome: 'moved', stateAfterMove };
}
