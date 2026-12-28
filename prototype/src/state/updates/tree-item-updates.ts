/**
 * How the state changes when the user works with the tree items of a tree, other than dragging them:
 * putting the keyboard focus on a tree item, activating an item (a click, Enter or Space), moving through
 * the tree with the arrow keys, and clicking the tree's empty space.
 *
 * Two words to keep apart (both are explained on `TreeState`, in application-state.ts):
 *   - the CURRENT tree item is where the keyboard is in the tree. The arrow keys move it.
 *   - the HIGHLIGHTED tree item is the one with the darker background. Only activating an item,
 *     or selecting a tab, changes it. Moving with the arrow keys does not.
 *
 * Every function here works on either layer's tree: it is given the tree (`SCHEMA_TREE` or `DATA_TREE`,
 * src/state/trees-of-layers.ts), and the ids it is given can only be ids of that tree.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getTreeItemById, isFolder, ROOT_FOLDER,
    type FolderIdOfAnyTree, type TreeEntry, type TreeItemIdIn, type TreeItemIn,
} from '../../domain/tree-items';
import type { TreeNavigationDirection } from '../actions';
import type { ApplicationState } from '../application-state';
import { getVisibleTreeItemsFromTopToBottom, isFolderExpanded } from '../state-selectors';
import type { TreeOfLayer } from '../trees-of-layers';
import { showEntryInSelectedTab } from './entry-tab-updates';
import { collapseFolder, expandFolder, toggleFolderExpansion } from './folder-expansions';
import { requestFocusOnElement } from './focus-requests';

/**
 * Records that the keyboard focus is now on a tree item: the item becomes the tree's current item.
 *
 * This is how the state learns about focus changes it did not ask for: the user clicked a tree item,
 * or reached the tree with the Tab key.
 */
export function makeTreeItemCurrent<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    if (tree.getTreeState(state).currentTreeItemId === treeItemId) {
        return state; // it is the current tree item already: nothing changes, so the page is not drawn again
    }
    return tree.changeTreeState(state, { currentTreeItemId: treeItemId });
}

/**
 * Handles a click on a tree item's row, or Enter or Space pressed on the item.
 *
 * The tree item becomes the highlighted item and the current item, and gets the keyboard focus. Then:
 *   - a FOLDER is expanded if it was collapsed, and collapsed if it was expanded. It never opens a tab,
 *     and the selected tab stays the selected tab;
 *   - an ENTRY is shown in the main panel: its tab is selected, and created first if it has none.
 */
export function activateTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    const treeItem = getTreeItemById(tree.getTreeState(state).tree, treeItemId);

    const stateWithTreeItemHighlighted = tree.changeTreeState(state, {
        highlightedTreeItemId: treeItem.id,
        currentTreeItemId: treeItem.id,
    });
    // The element of a tree item has the item's own id as its id (see focus-request-element-ids.ts)
    const stateWithFocusOnTreeItem = requestFocusOnElement(stateWithTreeItemHighlighted, treeItem.id);

    if (!isFolder(treeItem)) {
        return showEntryInSelectedTab(stateWithFocusOnTreeItem, tree, treeItem.id);
    }
    return toggleFolderExpansion(stateWithFocusOnTreeItem, tree, treeItem.id);
}

/**
 * Handles a click in a tree that is on none of its rows.
 *
 * It is how the user says "nothing in particular": the tree has no current tree item and no highlighted item
 * any more, so the next new tree item is created directly in the root folder.
 */
export function clearCurrentAndHighlightedTreeItems<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    return tree.changeTreeState(state, { currentTreeItemId: null, highlightedTreeItemId: null });
}

/**
 * Handles an arrow key, Home or End pressed on a tree item. This follows the keyboard behavior that
 * the ARIA "tree view" pattern asks for, which is also what file explorers do.
 *
 * Moving this way never highlights anything and never opens a tab: it only changes which tree item is current,
 * and which folders are expanded. When a key leads nowhere (ArrowDown on the last tree item, for example),
 * nothing changes.
 *
 * @param fromTreeItemId the tree item that had the keyboard focus when the key was pressed.
 */
export function navigateTreeWithKey<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    fromTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
    direction: TreeNavigationDirection,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    const visibleTreeItems = getVisibleTreeItemsFromTopToBottom(treeState);
    const fromIndex = visibleTreeItems.findIndex(treeItem => treeItem.id === fromTreeItemId);
    const fromTreeItem = visibleTreeItems[fromIndex];
    if (!fromTreeItem) {
        return state; // the key was pressed on a tree item that is no longer shown
    }
    const treeItemBelow = visibleTreeItems[fromIndex + 1];
    const treeItemAbove = visibleTreeItems[fromIndex - 1];

    switch (direction) {
        case 'next':
            return moveKeyboardToTreeItem(state, tree, treeItemBelow);
        case 'previous':
            return moveKeyboardToTreeItem(state, tree, treeItemAbove);
        case 'first':
            return moveKeyboardToTreeItem(state, tree, visibleTreeItems[0]);
        case 'last':
            return moveKeyboardToTreeItem(state, tree, visibleTreeItems.at(-1));

        case 'into-folder': {
            if (!isFolder(fromTreeItem)) {
                return state; // an entry has nothing to go into
            }
            if (!isFolderExpanded(treeState, fromTreeItem.id)) {
                return expandFolder(state, tree, fromTreeItem.id);
            }
            // The folder is expanded: go to the first tree item inside it. In the list of visible items, that is
            // the tree item right below the folder, unless the folder is empty (then the item below is outside it).
            const isTreeItemBelowInsideFolder = treeItemBelow?.parentFolderId === fromTreeItem.id;
            return moveKeyboardToTreeItem(state, tree, isTreeItemBelowInsideFolder ? treeItemBelow : undefined);
        }

        case 'out-of-folder': {
            if (isFolder(fromTreeItem) && isFolderExpanded(treeState, fromTreeItem.id)) {
                return collapseFolder(state, tree, fromTreeItem.id);
            }
            // A collapsed folder or an entry: go to the folder it is in, if it is in one
            const parentFolder = fromTreeItem.parentFolderId === ROOT_FOLDER
                ? undefined
                : treeState.tree.foldersById.get(fromTreeItem.parentFolderId);
            return moveKeyboardToTreeItem(state, tree, parentFolder);
        }
    }
}

/**
 * Makes a tree item the tree's current item and asks for the keyboard focus on it.
 * With no tree item (the key led nowhere), nothing changes.
 */
function moveKeyboardToTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree> | undefined,
): ApplicationState {
    if (!treeItem) {
        return state;
    }
    const stateWithCurrentTreeItem = tree.changeTreeState(state, { currentTreeItemId: treeItem.id });
    // The element of a tree item has the item's own id as its id (see focus-request-element-ids.ts)
    return requestFocusOnElement(stateWithCurrentTreeItem, treeItem.id);
}
