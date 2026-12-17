/**
 * `updateApplicationState`: what each action does to the state.
 *
 * THIS IS THE BEST PLACE TO START READING THE CODE. The `switch` below is the table of contents of everything
 * the application does: one line per thing that can happen, naming the function that handles it.
 * The functions themselves are in the files of the updates/ folder, one file per part of the page.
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
import {
    clearRefusedDropExplanations, dropDraggedTreeItemIntoFolder, endTreeItemDrag, expandFolderUnderDraggedTreeItem,
    moveTreeItemDragOutOfTree, moveTreeItemDragOverFolder, startTreeItemDrag,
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
 * The types of the actions that leave the explanation of a refused drop on screen.
 *
 * The rule is: the explanation stays through the whole drag, and then until the user does something else.
 * Every action removes it, except the ones listed here, which are of two sorts:
 *
 *   - the steps of dragging a tree item. Each decides for itself what happens to the explanation
 *     (see updates/tree-item-drag-updates.ts).
 *   - what happens without the user doing something new, and may well happen right after a drop was refused:
 *     the browser laid the panels out again, or the name input gave up a name because the drag that
 *     has just ended took the keyboard focus away from it.
 */
const ACTION_TYPES_THAT_KEEP_REFUSED_DROP_EXPLANATION: ReadonlySet<Action['type']> = new Set([
    'treeItemDragStarted',
    'treeItemDraggedOverFolder',
    'treeItemDraggedOutOfTree',
    'treeItemDragRestedOnClosedFolder',
    'treeItemDroppedOnFolder',
    'treeItemDragEnded',

    'panelWidthsMeasured',
    'newTreeItemNamingCancelled',
]);

/** Returns the state that follows `state` when `action` happens. See the top of this file. */
export function updateApplicationState(state: ApplicationState, action: Action): ApplicationState {
    const keepsRefusedDropExplanation = ACTION_TYPES_THAT_KEEP_REFUSED_DROP_EXPLANATION.has(action.type);
    const stateBeforeAction = keepsRefusedDropExplanation ? state : clearRefusedDropExplanations(state);
    return handleAction(stateBeforeAction, action);
}

/**
 * One `case` per action. TypeScript checks that none is missing: with an action left out,
 * the function could end without returning a state, which is an error.
 */
function handleAction(state: ApplicationState, action: Action): ApplicationState {
    switch (action.type) {
        // ----- The layer tabs (updates/layer-tab-updates.ts) -----
        case 'layerTabSelected':
            return selectLayer(state, action.layer);
        case 'layerTabNavigationKeyPressed':
            return selectLayerReachedByNavigationKey(state, action.direction);

        // ----- Naming a new tree item (updates/new-tree-item-naming-updates.ts) -----
        case 'addTreeItemButtonPressed':
            return startNamingNewTreeItem(state, action.layer, action.treeItemKind);
        case 'newTreeItemNameEdited':
            return clearNewTreeItemNameError(state, action.layer);
        case 'newTreeItemNameSubmitted':
            return addTreeItemWithSubmittedName(state, action.layer, action.name);
        case 'newTreeItemNamingCancelled':
            return cancelNamingNewTreeItem(state, action.layer, action.returnFocusToAddTreeItemButton);

        // ----- The tree items of a tree (updates/tree-item-updates.ts) -----
        case 'treeItemFocused':
            return makeTreeItemCurrent(state, action.layer, action.treeItemId);
        case 'treeItemActivated':
            return activateTreeItem(state, action.layer, action.treeItemId);
        case 'treeNavigationKeyPressed':
            return navigateTreeWithKey(state, action.layer, action.fromTreeItemId, action.direction);
        case 'treeEmptySpaceClicked':
            return clearCurrentAndHighlightedTreeItems(state, action.layer);

        // ----- Dragging a tree item (updates/tree-item-drag-updates.ts) -----
        case 'treeItemDragStarted':
            return startTreeItemDrag(state, action.layer, action.treeItemId);
        case 'treeItemDraggedOverFolder':
            return moveTreeItemDragOverFolder(state, action.layer, action.destinationFolderId);
        case 'treeItemDraggedOutOfTree':
            return moveTreeItemDragOutOfTree(state, action.layer);
        case 'treeItemDragRestedOnClosedFolder':
            return expandFolderUnderDraggedTreeItem(state, action.layer, action.folderId);
        case 'treeItemDroppedOnFolder':
            return dropDraggedTreeItemIntoFolder(state, action.layer, action.destinationFolderId);
        case 'treeItemDragEnded':
            return endTreeItemDrag(state, action.layer, action.endedInsideTree);

        // ----- The entry tabs (updates/entry-tab-updates.ts) -----
        case 'entryTabSelected':
            return selectEntryTab(state, action.entryId);
        case 'entryTabNavigationKeyPressed':
            return selectEntryTabReachedByNavigationKey(state, action.fromEntryId, action.direction);
        case 'entryTabClosed':
            return closeEntryTab(state, action.entryId);

        // ----- The width of the panels (updates/panel-resize-updates.ts) -----
        case 'panelWidthsMeasured':
            return recordMeasuredPanelWidths(state, action.navigationPanelWidth, action.bothPanelsWidth);
        case 'resizeHandleDragStarted':
            return startResizeHandleDrag(state, action.pointerX);
        case 'resizeHandleDragged':
            return resizeNavigationPanelToFollowPointer(state, action.pointerX);
        case 'resizeHandleDragEnded':
            return endResizeHandleDrag(state);
        case 'resizeHandleKeyPressed':
            return resizeNavigationPanelWithKey(state, action.widthChange);
    }
}
