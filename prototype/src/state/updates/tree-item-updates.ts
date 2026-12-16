/**
 * How the state changes when the user works with the items of a tree, other than dragging them:
 * putting the keyboard focus on an item, activating an item (a click, Enter or Space), moving through
 * the tree with the arrow keys, and clicking the tree's empty space.
 *
 * Two words to keep apart (both are explained on `TreeState`, in application-state.ts):
 *   - the CURRENT item is where the keyboard is in the tree. The arrow keys move it.
 *   - the HIGHLIGHTED item is the one with the darker background. Only activating an item,
 *     or selecting a tab, changes it. Moving with the arrow keys does not.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getItemById, getVisibleItemsFromTopToBottom, isFolder, setFolderExpanded, ROOT_OF_TREE, type Item,
} from '../../domain/item-tree';
import type { Layer } from '../../domain/layers';
import type { TreeNavigationDirection } from '../actions';
import type { ApplicationState } from '../application-state';
import { getTreeItemElementId } from '../page-element-ids';
import { selectEntryTab } from './entry-tab-updates';
import { changeTreeState, requestFocusOnElement } from './shared-update-helpers';

/**
 * Records that the keyboard focus is now on a tree item: the item becomes the tree's current item.
 *
 * This is how the state learns about focus changes it did not ask for: the user clicked an item,
 * or reached the tree with the Tab key.
 */
export function makeTreeItemCurrent(state: ApplicationState, layer: Layer, itemId: string): ApplicationState {
    if (state.treeByLayer[layer].currentItemId === itemId) {
        return state; // it is the current item already: nothing changes, so the page is not drawn again
    }
    return changeTreeState(state, layer, { currentItemId: itemId });
}

/**
 * Handles a click on an item's row, or Enter or Space pressed on the item.
 *
 * The item becomes the highlighted item and the current item, and gets the keyboard focus. Then:
 *   - a FOLDER is opened if it was closed, and closed if it was open. It never opens a tab,
 *     and the selected tab stays the selected tab;
 *   - an ENTRY is shown in the main panel: its tab is selected, and created first if it has none.
 */
export function activateTreeItem(state: ApplicationState, layer: Layer, itemId: string): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const item = getItemById(treeState.itemsById, itemId);

    const stateWithItemHighlighted = changeTreeState(state, layer, {
        itemsById: isFolder(item)
            ? setFolderExpanded(treeState.itemsById, item.id, !item.isExpanded)
            : treeState.itemsById,
        highlightedItemId: item.id,
        currentItemId: item.id,
    });
    const stateWithFocusOnItem = requestFocusOnElement(stateWithItemHighlighted, getTreeItemElementId(item.id));

    return isFolder(item) ? stateWithFocusOnItem : selectEntryTab(stateWithFocusOnItem, item.id);
}

/**
 * Handles a click in a tree that is on none of its rows.
 *
 * It is how the user says "nothing in particular": the tree has no current item and no highlighted item
 * any more, so the next new item is created directly in the root of the tree.
 */
export function clearCurrentAndHighlightedItems(state: ApplicationState, layer: Layer): ApplicationState {
    return changeTreeState(state, layer, { currentItemId: null, highlightedItemId: null });
}

/**
 * Handles an arrow key, Home or End pressed on a tree item. This follows the keyboard behavior that
 * the ARIA "tree view" pattern asks for, which is also what file explorers do.
 *
 * Moving this way never highlights anything and never opens a tab: it only changes which item is current,
 * and which folders are open. When a key leads nowhere (ArrowDown on the last item, for example),
 * nothing changes.
 *
 * @param fromItemId the item that had the keyboard focus when the key was pressed.
 */
export function navigateTreeWithKey(
    state: ApplicationState,
    layer: Layer,
    fromItemId: string,
    direction: TreeNavigationDirection,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const visibleItems = getVisibleItemsFromTopToBottom(treeState.itemsById);
    const fromIndex = visibleItems.findIndex(item => item.id === fromItemId);
    const fromItem = visibleItems[fromIndex];
    if (!fromItem) {
        return state; // the key was pressed on an item that is no longer shown
    }
    const itemBelow = visibleItems[fromIndex + 1];
    const itemAbove = visibleItems[fromIndex - 1];

    switch (direction) {
        case 'next':
            return moveKeyboardToTreeItem(state, layer, itemBelow);
        case 'previous':
            return moveKeyboardToTreeItem(state, layer, itemAbove);
        case 'first':
            return moveKeyboardToTreeItem(state, layer, visibleItems[0]);
        case 'last':
            return moveKeyboardToTreeItem(state, layer, visibleItems.at(-1));

        case 'into-folder': {
            if (!isFolder(fromItem)) {
                return state; // an entry has nothing to go into
            }
            if (!fromItem.isExpanded) {
                return setFolderExpandedInTree(state, layer, fromItem.id, true);
            }
            // The folder is open: go to the first item inside it. In the list of visible items, that is
            // the item right below the folder, unless the folder is empty (then the item below is outside it).
            const isItemBelowInsideFolder = itemBelow?.parentFolderId === fromItem.id;
            return moveKeyboardToTreeItem(state, layer, isItemBelowInsideFolder ? itemBelow : undefined);
        }

        case 'out-of-folder': {
            if (isFolder(fromItem) && fromItem.isExpanded) {
                return setFolderExpandedInTree(state, layer, fromItem.id, false);
            }
            // A closed folder or an entry: go to the folder it is in, if it is in one
            const parentFolder = fromItem.parentFolderId === ROOT_OF_TREE
                ? undefined
                : treeState.itemsById[fromItem.parentFolderId];
            return moveKeyboardToTreeItem(state, layer, parentFolder);
        }
    }
}

/**
 * Makes an item the tree's current item and asks for the keyboard focus on it.
 * With no item (the key led nowhere), nothing changes.
 */
function moveKeyboardToTreeItem(state: ApplicationState, layer: Layer, item: Item | undefined): ApplicationState {
    if (!item) {
        return state;
    }
    const stateWithCurrentItem = changeTreeState(state, layer, { currentItemId: item.id });
    return requestFocusOnElement(stateWithCurrentItem, getTreeItemElementId(item.id));
}

/** Opens or closes one folder of a layer's tree. */
function setFolderExpandedInTree(state: ApplicationState, layer: Layer, folderId: string, isExpanded: boolean): ApplicationState {
    const itemsById = setFolderExpanded(state.treeByLayer[layer].itemsById, folderId, isExpanded);
    return changeTreeState(state, layer, { itemsById });
}
