/**
 * Selectors: values worked out from the state.
 *
 * The state stores each fact once, in its simplest form (for example, the ids of the open entries).
 * A selector answers a question that needs several of those facts put together (for example, the open
 * entries themselves, which live in the trees). Keeping these answers out of the state means they can
 * never disagree with it.
 *
 * Selectors are pure functions: they read the state they are given and change nothing.
 */
import {
    canTreeItemMoveToFolder, getVisibleTreeItemsFromTopToBottom, isFolder, isTreeItemInsideOrSameAs, ROOT_FOLDER,
    type Entry, type ParentFolderId,
} from '../domain/tree-items';
import { LAYERS } from '../domain/layers';
import { POINTER_OUTSIDE_TREE, type ApplicationState, type RefusedDrop, type TreeState } from './application-state';

/**
 * The entries that have a tab in the main panel, in the order of the tabs.
 *
 * The state only keeps their ids (`openEntryIds`); the entries themselves are in the tree of their layer,
 * so each id is looked up in both trees.
 *
 * Throws if an open entry is in neither tree: `updateApplicationState` always closes an entry's tab
 * when it removes the entry, so that would be a bug.
 */
export function getOpenEntries(state: ApplicationState): Entry[] {
    return state.openEntryIds.map(entryId => {
        const treeItem = LAYERS
            .map(layer => state.treeByLayer[layer].treeItemsById[entryId])
            .find(treeItemFound => treeItemFound !== undefined);
        if (!treeItem || isFolder(treeItem)) {
            throw new Error(`The open entry "${entryId}" is in no tree.`);
        }
        return treeItem;
    });
}

/**
 * The id of the closed folder that a dragged tree item is resting on, or `null` when there is none.
 *
 * The folder auto-opening service (src/services/state-following/folder-auto-opening-service.ts) opens that folder after
 * a moment, so that the user can reach the folders inside it without dropping the tree item first.
 *
 * A folder that would refuse the dragged tree item still counts: the user may be on their way to a folder inside it.
 * The dragged folder itself, and anything inside it, never counts: a tree item can't be dropped into itself,
 * so there is nothing in there to reach.
 */
export function getIdOfClosedFolderUnderDraggedTreeItem(treeState: TreeState): string | null {
    const { treeItemDrag, treeItemsById } = treeState;
    if (!treeItemDrag) {
        return null; // nothing is being dragged
    }
    const folderId = treeItemDrag.destinationFolderIdUnderPointer;
    if (folderId === POINTER_OUTSIDE_TREE || folderId === ROOT_FOLDER) {
        return null; // the pointer is outside the tree, or over the root folder, which is always open
    }
    const folder = treeItemsById[folderId];
    if (!folder || !isFolder(folder) || folder.isExpanded) {
        return null; // the folder is gone, or open already
    }
    return isTreeItemInsideOrSameAs(treeItemsById, folder.id, treeItemDrag.draggedTreeItemId) ? null : folder.id;
}

/**
 * Stands for "no place in the tree would accept a drop right now", in the result of `getDropTargetFolderId`.
 * It can't be `null`, because `null` is `ROOT_FOLDER`: a real place to drop.
 */
export const NO_DROP_TARGET = undefined;

/**
 * The folder that would take the dragged tree item if it were dropped at this instant: the place that the tree
 * outlines to say "dropping here will work". `ROOT_FOLDER` when it is the root folder.
 *
 * `NO_DROP_TARGET` when a drop would do nothing: nothing is being dragged, the pointer is outside the tree,
 * or the folder under the pointer can't take the tree item (see `ReasonTreeItemCannotMove` in tree-items.ts).
 */
export function getDropTargetFolderId(treeState: TreeState): ParentFolderId | typeof NO_DROP_TARGET {
    const { treeItemDrag, treeItemsById } = treeState;
    if (!treeItemDrag) {
        return NO_DROP_TARGET;
    }
    const destinationFolderId = treeItemDrag.destinationFolderIdUnderPointer;
    if (destinationFolderId === POINTER_OUTSIDE_TREE) {
        return NO_DROP_TARGET;
    }
    return canTreeItemMoveToFolder(treeItemsById, treeItemDrag.draggedTreeItemId, destinationFolderId)
        ? destinationFolderId
        : NO_DROP_TARGET;
}

/**
 * The refused drop that the tree must show now, or `null` when it must show none.
 *
 * It is the tree's `refusedDrop`, except while the dragged tree item is outside the tree: the outline and
 * the explanation are about the folder under the pointer, and out there the pointer is on no folder.
 * The state keeps the refused drop meanwhile, because it comes back on screen if the pointer comes back,
 * or if the drag turns out to have ended inside the tree (see `endTreeItemDrag`).
 */
export function getRefusedDropToShow(treeState: TreeState): RefusedDrop | null {
    const { treeItemDrag, refusedDrop } = treeState;
    const isDraggedTreeItemOutsideTree =
        treeItemDrag !== null && treeItemDrag.destinationFolderIdUnderPointer === POINTER_OUTSIDE_TREE;
    return isDraggedTreeItemOutsideTree ? null : refusedDrop;
}

/**
 * The id of the one tree item that the Tab key stops on, or `undefined` when the tree shows no item.
 *
 * A tree is a single stop on the way through the page with the Tab key; inside it, the arrow keys move
 * from tree item to item. (This is called a "roving tabindex".) The stop is the tree's current item,
 * so that coming back to the tree with Tab returns to where the user was. When there is no current tree item,
 * or it is hidden inside a closed folder, the stop is the first tree item of the tree: there must always be one,
 * or the tree could not be reached with the keyboard at all.
 */
export function getIdOfTreeItemReachableWithTabKey(treeState: TreeState): string | undefined {
    const visibleTreeItems = getVisibleTreeItemsFromTopToBottom(treeState.treeItemsById);
    const currentTreeItemIfVisible = visibleTreeItems.find(treeItem => treeItem.id === treeState.currentTreeItemId);
    return (currentTreeItemIfVisible ?? visibleTreeItems[0])?.id;
}
