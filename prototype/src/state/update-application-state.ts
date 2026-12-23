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
 */
import type { Action } from './actions';
import type { ApplicationState } from './application-state';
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
 * It is a `switch` with one `case` per action. TypeScript checks that none is missing: with an action
 * left out, the function could end without returning a state, which is an error.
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

        // Naming a new tree item (updates/new-tree-item-naming-updates.ts)
        case 'startNamingNewTreeItem':
            return startNamingNewTreeItem(state, action);
        case 'clearNewTreeItemNameError':
            return clearNewTreeItemNameError(state, action.layer);
        case 'addTreeItemWithSubmittedName':
            return addTreeItemWithSubmittedName(state, action.layer, action.typedName);
        case 'cancelNamingNewTreeItem':
            return cancelNamingNewTreeItem(state, action.layer, action.keyboardFocus);

        // Focusing the items of a tree (updates/tree-item-updates.ts)
        case 'makeTreeItemCurrent':
            return makeTreeItemCurrent(state, action.layer, action.treeItemId);
        case 'activateTreeItem':
            return activateTreeItem(state, action.layer, action.treeItemId);
        case 'navigateTreeWithKey':
            return navigateTreeWithKey(state, action.layer, action.fromTreeItemId, action.direction);
        case 'clearCurrentAndHighlightedTreeItems':
            return clearCurrentAndHighlightedTreeItems(state, action.layer);

        // Moving a tree item with the keyboard (updates/tree-item-cut-and-move-updates.ts)
        case 'cutTreeItem':
            return cutTreeItem(state, action.layer, action.treeItemId);
        case 'moveCutTreeItemIntoFolder':
            return moveCutTreeItemIntoFolder(state, action.layer, action.destinationFolderId);
        case 'cancelCutOfTreeItem':
            return cancelCutOfTreeItem(state, action.layer);

        // Dragging a tree item (updates/tree-item-drag-updates.ts)
        case 'startTreeItemDrag':
            return startTreeItemDrag(state, action.layer, action.treeItemId);
        case 'recordFolderUnderDraggedTreeItem':
            return recordFolderUnderDraggedTreeItem(state, action.layer, action.destinationFolderId);
        case 'recordDraggedTreeItemLeftTree':
            return recordDraggedTreeItemLeftTree(state, action.layer);
        case 'expandFolderUnderDraggedTreeItem':
            return expandFolderUnderDraggedTreeItem(state, action.layer, action.folderId);
        case 'dropDraggedTreeItemIntoFolder':
            return dropDraggedTreeItemIntoFolder(state, action.layer, action.destinationFolderId);
        case 'endTreeItemDrag':
            return endTreeItemDrag(state, action.layer, action.placeWhereDragEnded);

        // Navigating the entry tabs (updates/entry-tab-updates.ts)
        case 'selectEntryTab':
            return selectEntryTab(state, action.entryId);
        case 'selectEntryTabReachedByNavigationKey':
            return selectEntryTabReachedByNavigationKey(state, action.fromEntryId, action.direction);
        case 'closeEntryTab':
            return closeEntryTab(state, action.entryId);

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
    }
}
