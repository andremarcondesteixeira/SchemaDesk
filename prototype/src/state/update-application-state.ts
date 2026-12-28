/**
 * `updateApplicationState`: what each action does to the state.
 *
 * THIS IS THE BEST PLACE TO START READING THE CODE. The `switch` below is the table of contents of everything
 * the application does: one line per action, calling the function that carries the action out.
 * The functions themselves are in the files of the updates/ folder, one file per part of the page.
 *
 * AN ACTION AND ITS FUNCTION HAVE THE SAME NAME. The action `closeEntryTab` asks for an entry's tab to be
 * closed, and the function `closeEntryTab` does it. Both are named as an order, because when the action
 * arrives here nothing has been done yet (see "How an action is named" in actions.ts).
 *
 * THE FUNCTION IS PURE. It is given the current state and an action, and returns the next state.
 *   - It never changes the state it is given: it builds a new object.
 *   - It never touches the page, starts a timer, or reads anything but its two arguments.
 *   - When the action changes nothing, it returns the very same state object. The store compares the two
 *     with `===` to decide whether the page has to be drawn again.
 *
 * Being pure is what makes every rule of the application testable without a browser
 * (see update-application-state.test.ts).
 *
 * TWO SWITCHES. The actions of the page (the layer tabs, the width of the panels) are handled by the first.
 * Every other action is about one layer's tree, or the tab of one of its entries, and says which layer:
 * `updateTreeOfLayer` handles those, given the tree of that layer (`SCHEMA_TREE` or `DATA_TREE`,
 * from trees-of-layers.ts). Each action of a tree is written once, and works on the tree of either layer.
 */
import type { Action, TreeAction } from './actions';
import type { ApplicationState } from './application-state';
import type { FolderIdOfAnyTree, TreeEntry } from '../domain/tree-items';
import { DATA_TREE, SCHEMA_TREE, type TreeOfLayer } from './trees-of-layers';
import { closeEntryTab, selectEntryTab, selectEntryTabReachedByNavigationKey } from './updates/entry-tab-updates';
import { cancelCutOfTreeItem, cutTreeItem, moveCutTreeItemIntoFolder } from './updates/tree-item-cut-and-move-updates';
import {
    dropDraggedTreeItemIntoFolder, endTreeItemDrag, expandFolderUnderDraggedTreeItem, recordDraggedTreeItemLeftTree,
    recordFolderUnderDraggedTreeItem, removeExplanationOfRefusedDropWhenUserDoesSomethingElse, startTreeItemDrag,
} from './updates/tree-item-drag-updates';
import { selectLayer, selectLayerReachedByNavigationKey } from './updates/layer-tab-updates';
import {
    addTreeItemWithSubmittedName, cancelNamingNewTreeItem, clearNewTreeItemNameError, startNamingNewTreeItem,
} from './updates/new-tree-item-naming-updates';
import {
    endResizeHandleDrag, recordMeasuredPanelWidths, resizeNavigationPanelToFollowPointer,
    resizeNavigationPanelWithKey, startResizeHandleDrag,
} from './updates/panel-resize-updates';
import {
    activateTreeItem, clearCurrentAndHighlightedTreeItems, makeTreeItemCurrent, navigateTreeWithKey,
} from './updates/tree-item-updates';

/**
 * Returns the state that follows `stateBeforeAction` once what `action` asks for is done.
 * See the top of this file.
 *
 * It is a `switch` with one `case` per action of the page; every other action goes to the tree of its layer.
 * TypeScript checks that none is missing: with an action left out, the functions could end without
 * returning a state, which is an error.
 *
 * @param stateBeforeAction the current state. It is left as it is.
 */
export function updateApplicationState(stateBeforeAction: ApplicationState, action: Action): ApplicationState {
    // ONE THING IS DONE BEFORE THE SWITCH, because it is not about one action but about nearly all of them.
    // When a folder has refused a dropped tree item, the tree shows a sentence that explains why. The sentence
    // stays until the user does something else, whatever that is: so whichever action that turns out to be,
    // the sentence is removed here first. The rule, and the actions that it leaves alone, are with the function.
    const state = removeExplanationOfRefusedDropWhenUserDoesSomethingElse(stateBeforeAction, action);

    switch (action.type) {
        // Selecting the layer tabs (updates/layer-tab-updates.ts)
        case 'selectLayer':
            return selectLayer(state, action.layer);
        case 'selectLayerReachedByNavigationKey':
            return selectLayerReachedByNavigationKey(state, action.direction);

        // Resizing the panels (updates/panel-resize-updates.ts)
        case 'recordMeasuredPanelWidths':
            return recordMeasuredPanelWidths(state, action.measuredPanelWidths);
        case 'startResizeHandleDrag':
            return startResizeHandleDrag(state, action.pointerX);
        case 'resizeNavigationPanelToFollowPointer':
            return resizeNavigationPanelToFollowPointer(state, action.pointerX);
        case 'endResizeHandleDrag':
            return endResizeHandleDrag(state);
        case 'resizeNavigationPanelWithKey':
            return resizeNavigationPanelWithKey(state, action.widthChange);

        // Every other action is about the tree of the layer it names
        default:
            return action.layer === 'Schema'
                ? updateTreeOfLayer(state, SCHEMA_TREE, action)
                : updateTreeOfLayer(state, DATA_TREE, action);
    }
}

/**
 * Returns the state that follows `state` once what `action` asks of the tree `tree` is done.
 * Written once for the trees of both layers: `tree` is `SCHEMA_TREE` or `DATA_TREE`.
 */
function updateTreeOfLayer<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    action: TreeAction<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    switch (action.type) {
        // Naming a new tree item (updates/new-tree-item-naming-updates.ts)
        case 'startNamingNewTreeItem':
            return startNamingNewTreeItem(state, tree, action.treeItemKind);
        case 'clearNewTreeItemNameError':
            return clearNewTreeItemNameError(state, tree);
        case 'addTreeItemWithSubmittedName':
            return addTreeItemWithSubmittedName(state, tree, action.typedName);
        case 'cancelNamingNewTreeItem':
            return cancelNamingNewTreeItem(state, tree, action.keyboardFocus);

        // Focusing the items of a tree (updates/tree-item-updates.ts)
        case 'makeTreeItemCurrent':
            return makeTreeItemCurrent(state, tree, action.treeItemId);
        case 'activateTreeItem':
            return activateTreeItem(state, tree, action.treeItemId);
        case 'navigateTreeWithKey':
            return navigateTreeWithKey(state, tree, action.fromTreeItemId, action.direction);
        case 'clearCurrentAndHighlightedTreeItems':
            return clearCurrentAndHighlightedTreeItems(state, tree);

        // Moving a tree item with the keyboard (updates/tree-item-cut-and-move-updates.ts)
        case 'cutTreeItem':
            return cutTreeItem(state, tree, action.treeItemId);
        case 'moveCutTreeItemIntoFolder':
            return moveCutTreeItemIntoFolder(state, tree, action.destinationFolderId);
        case 'cancelCutOfTreeItem':
            return cancelCutOfTreeItem(state, tree);

        // Dragging a tree item (updates/tree-item-drag-updates.ts)
        case 'startTreeItemDrag':
            return startTreeItemDrag(state, tree, action.treeItemId);
        case 'recordFolderUnderDraggedTreeItem':
            return recordFolderUnderDraggedTreeItem(state, tree, action.destinationFolderId);
        case 'recordDraggedTreeItemLeftTree':
            return recordDraggedTreeItemLeftTree(state, tree);
        case 'expandFolderUnderDraggedTreeItem':
            return expandFolderUnderDraggedTreeItem(state, tree, action.folderId);
        case 'dropDraggedTreeItemIntoFolder':
            return dropDraggedTreeItemIntoFolder(state, tree, action.destinationFolderId);
        case 'endTreeItemDrag':
            return endTreeItemDrag(state, tree, action.placeWhereDragEnded);

        // Navigating the entry tabs (updates/entry-tab-updates.ts)
        case 'selectEntryTab':
            return selectEntryTab(state, tree, action.entryId);
        case 'selectEntryTabReachedByNavigationKey':
            // The row of tabs holds the tabs of both layers: the key may lead to a tab of the other layer
            return selectEntryTabReachedByNavigationKey(state, action.fromEntryId, action.direction);
        case 'closeEntryTab':
            return closeEntryTab(state, tree, action.entryId);
    }
}
