/**
 * What every action does to the state, and what the selectors work out from it.
 *
 * MOST OF THE APPLICATION'S BEHAVIOR IS TESTED HERE, without a page: `updateApplicationState` is a pure
 * function, so a test gives it a state and an action, and looks at the state it returns.
 *
 * HOW THE TESTS ARE WRITTEN
 *
 * A test builds its starting state the way a user would get there, by applying actions to the initial state,
 * and not by writing a state object by hand. A state written by hand could be one that the application
 * can never be in, and the test would prove nothing.
 *
 * There is one exception. Nothing can be saved in the prototype yet, so no action leads to a saved or
 * a modified entry; the tests about those set the save state directly (`setSaveStateOfEntryNamed`).
 *
 * The helpers below make that readable. Each stands for one thing a user does (`addTreeItem`, `clickLayerTab`,
 * `pressNavigationKeyOnEntryTab`, ...) or one thing a test looks at (`getVisibleTreeItemNames`,
 * `getHighlightedTreeItemName`, ...). Tree items are referred to by their NAME: ids are an implementation detail
 * (`folder-1`, `entry-2`, ...) that would make the tests hard to read.
 *
 * THE STATE THE TESTS START FROM is `INITIAL_APPLICATION_STATE`, below: the state the application starts
 * with in a 1000px window where the stylesheet gave the navigation panel its default 384px.
 */
import { describe, expect, it } from 'vitest';
import {
    addOrReplaceTreeItem, getTreeItemById, getVisibleTreeItemsFromTopToBottom, isEntry, isFolder, ROOT_FOLDER,
    type Entry, type EntryId, type FolderId, type SaveState, type TreeItem, type TreeItemId,
} from '../domain/tree-items';
import type { Layer, LayerAndTreeItemKind } from '../domain/layers';
import type {
    Action, NavigationPanelWidthChange, PlaceWhereTreeItemDragEnded, TabNavigationDirection, TreeNavigationDirection,
} from './actions';
import { createInitialApplicationState, POINTER_OUTSIDE_TREE, type ApplicationState } from './application-state';
import {
    getAddTreeItemButtonId, getEntryTabId, getLayerTabId, getNewTreeItemNameInputId, NO_ENTRY_OPEN_MESSAGE_ID,
} from './focus-request-element-ids';
import { toPixelPosition, toPixelWidth } from './pixels';
import {
    getDropTargetFolderId, getIdOfCollapsedFolderUnderDraggedTreeItem, getIdOfTreeItemReachableWithTabKey, getOpenEntries,
    getOpenEntryOfSelectedTab, getRefusedDropToShow, NO_DROP_TARGET,
} from './state-selectors';
import { updateApplicationState } from './update-application-state';
import { MINIMUM_PANEL_WIDTH, NAVIGATION_PANEL_WIDTH_KEY_STEP } from './updates/panel-resize-updates';

/** The state the application starts with, in a 1000px window where the navigation panel has its default 384px. */
const INITIAL_APPLICATION_STATE =
    createInitialApplicationState({ navigationPanel: toPixelWidth(384), bothPanels: toPixelWidth(1000) });

// ---------------------------------------------------------------------------------------------------------------------
// Helpers. The tests do what a user does, one action at a time, and look at the state the way a user
// looks at the page: by the NAMES of the tree items, not by their ids.
// ---------------------------------------------------------------------------------------------------------------------

/** The state after all these actions have happened, one after the other. */
function applyActions(state: ApplicationState, ...actions: Action[]): ApplicationState {
    return actions.reduce(updateApplicationState, state);
}

/** Adds a tree item the way a user does: a "+" button, then a name and Enter. It goes where the current item says. */
function addTreeItem(state: ApplicationState, newTreeItem: LayerAndTreeItemKind, typedName: string): ApplicationState {
    return applyActions(state,
        { type: 'startNamingNewTreeItem', ...newTreeItem },
        { type: 'addTreeItemWithSubmittedName', layer: newTreeItem.layer, typedName });
}

function getTreeItemByName(state: ApplicationState, layer: Layer, name: string): TreeItem {
    const treeItemsOfLayer = Object.values(state.treeByLayer[layer].treeItemsById);
    const treeItem = treeItemsOfLayer.find(treeItemFound => treeItemFound.name === name);
    if (!treeItem) {
        const namesInLayer = treeItemsOfLayer.map(treeItemFound => `"${treeItemFound.name}"`).join(', ');
        throw new Error(`No tree item named "${name}" in ${layer}, which has: ${namesInLayer || 'nothing'}.`);
    }
    return treeItem;
}

function getTreeItemIdByName(state: ApplicationState, layer: Layer, name: string): TreeItemId {
    return getTreeItemByName(state, layer, name).id;
}

function getEntryByName(state: ApplicationState, layer: Layer, name: string): Entry {
    const treeItem = getTreeItemByName(state, layer, name);
    if (!isEntry(treeItem)) {
        throw new Error(`"${name}", in ${layer}, is a folder: the test needs an entry there.`);
    }
    return treeItem;
}

function getEntryIdByName(state: ApplicationState, layer: Layer, name: string): EntryId {
    return getEntryByName(state, layer, name).id;
}

function getFolderIdByName(state: ApplicationState, layer: Layer, name: string): FolderId {
    const treeItem = getTreeItemByName(state, layer, name);
    if (!isFolder(treeItem)) {
        throw new Error(`"${name}", in ${layer}, is an entry: the test needs a folder there.`);
    }
    return treeItem.id;
}

/** The keyboard focus arrives on the tree item with this name. */
function focusTreeItemNamed(state: ApplicationState, layer: Layer, name: string): ApplicationState {
    return updateApplicationState(state, { type: 'makeTreeItemCurrent', layer, treeItemId: getTreeItemIdByName(state, layer, name) });
}

/** The user clicks the tree item with this name (or presses Enter or Space on it). */
function activateTreeItemNamed(state: ApplicationState, layer: Layer, name: string): ApplicationState {
    return updateApplicationState(state, { type: 'activateTreeItem', layer, treeItemId: getTreeItemIdByName(state, layer, name) });
}

function clickEmptySpaceOfTree(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'clearCurrentAndHighlightedTreeItems', layer });
}

/** Saving doesn't exist yet, so the tests that need a saved or modified entry write it into the state. */
function setSaveStateOfEntryNamed(state: ApplicationState, layer: Layer, name: string, saveState: SaveState): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const entry = getEntryByName(state, layer, name);
    const treeItemsById = addOrReplaceTreeItem(treeState.treeItemsById, { ...entry, saveState });
    return { ...state, treeByLayer: { ...state.treeByLayer, [layer]: { ...treeState, treeItemsById } } };
}

/** The names the user sees in the tree, from top to bottom. */
function getVisibleTreeItemNames(state: ApplicationState, layer: Layer = 'Schema'): string[] {
    return getVisibleTreeItemsFromTopToBottom(state.treeByLayer[layer].treeItemsById).map(treeItem => treeItem.name);
}

function getTreeItemNameById(state: ApplicationState, layer: Layer, treeItemId: TreeItemId | null): string | null {
    return treeItemId === null ? null : getTreeItemById(state.treeByLayer[layer].treeItemsById, treeItemId).name;
}

/** The name of the folder that the tree item is directly in; null for an item directly in the root folder. */
function getNameOfFolderContainingTreeItemNamed(state: ApplicationState, layer: Layer, name: string): string | null {
    return getTreeItemNameById(state, layer, getTreeItemByName(state, layer, name).parentFolderId);
}

function getHighlightedTreeItemName(state: ApplicationState, layer: Layer): string | null {
    return getTreeItemNameById(state, layer, state.treeByLayer[layer].highlightedTreeItemId);
}

function getCurrentTreeItemName(state: ApplicationState, layer: Layer): string | null {
    return getTreeItemNameById(state, layer, state.treeByLayer[layer].currentTreeItemId);
}

/** The names of the entries that have a tab, in the order of the tabs. */
function getOpenTabNames(state: ApplicationState): string[] {
    return getOpenEntries(state.treeByLayer).map(openEntry => openEntry.entry.name);
}

function getSelectedTabName(state: ApplicationState): string | null {
    return getOpenEntryOfSelectedTab(state.treeByLayer)?.entry.name ?? null;
}

/** The sentence that was last said to assistive technology, or `null` if none was. */
function getAnnouncedText(state: ApplicationState): string | null {
    return state.announcement?.text ?? null;
}

// Each of the functions below is one thing the user does. They only build the action and apply it.

function clickLayerTab(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'selectLayer', layer });
}

function pressNavigationKeyOnLayerTab(state: ApplicationState, direction: TabNavigationDirection): ApplicationState {
    return updateApplicationState(state, { type: 'selectLayerReachedByNavigationKey', direction });
}

function pressAddTreeItemButton(state: ApplicationState, newTreeItem: LayerAndTreeItemKind): ApplicationState {
    return updateApplicationState(state, { type: 'startNamingNewTreeItem', ...newTreeItem });
}

function editNewTreeItemName(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'clearNewTreeItemNameError', layer });
}

/** The user presses Enter in the name input, with this text in it. */
function submitNewTreeItemName(state: ApplicationState, layer: Layer, typedName: string): ApplicationState {
    return updateApplicationState(state, { type: 'addTreeItemWithSubmittedName', layer, typedName });
}

function cancelNamingWithEscapeKey(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'cancelNamingNewTreeItem', layer, keyboardFocus: 'returns-to-add-tree-item-button' });
}

/** The user clicks or tabs out of the name input. */
function cancelNamingByLeavingNameInput(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'cancelNamingNewTreeItem', layer, keyboardFocus: 'stays-where-the-user-put-it' });
}

function clickEntryTab(state: ApplicationState, entryId: EntryId): ApplicationState {
    return updateApplicationState(state, { type: 'selectEntryTab', entryId });
}

function closeEntryTab(state: ApplicationState, entryId: EntryId): ApplicationState {
    return updateApplicationState(state, { type: 'closeEntryTab', entryId });
}

function pressNavigationKeyOnEntryTab(
    state: ApplicationState,
    fromEntryId: EntryId,
    direction: TabNavigationDirection,
): ApplicationState {
    return updateApplicationState(state, { type: 'selectEntryTabReachedByNavigationKey', fromEntryId, direction });
}

/** A panel width measuring service reports these widths, in pixels. */
function measurePanelWidths(state: ApplicationState, navigationPanelWidth: number, bothPanelsWidth: number): ApplicationState {
    const measuredPanelWidths = { navigationPanel: toPixelWidth(navigationPanelWidth), bothPanels: toPixelWidth(bothPanelsWidth) };
    return updateApplicationState(state, { type: 'recordMeasuredPanelWidths', measuredPanelWidths });
}

function startDraggingResizeHandle(state: ApplicationState, pointerX: number): ApplicationState {
    return updateApplicationState(state, { type: 'startResizeHandleDrag', pointerX: toPixelPosition(pointerX) });
}

// ---------------------------------------------------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------------------------------------------------


describe('layer tabs', () => {
    it('start on Schema', () => {
        expect(INITIAL_APPLICATION_STATE.selectedLayer).toBe('Schema');
    });

    it('select the layer that was clicked, without moving the focus', () => {
        const state = clickLayerTab(INITIAL_APPLICATION_STATE, 'Data');
        expect(state.selectedLayer).toBe('Data');
        expect(state.focusRequest).toBeNull();
    });

    it('move with the keys, wrapping around, and take the focus along', () => {
        const next = pressNavigationKeyOnLayerTab(INITIAL_APPLICATION_STATE, 'next');
        expect(next.selectedLayer).toBe('Data');
        expect(next.focusRequest).toEqual({ elementId: getLayerTabId('Data') });
        expect(pressNavigationKeyOnLayerTab(next, 'next').selectedLayer).toBe('Schema');
        expect(pressNavigationKeyOnLayerTab(INITIAL_APPLICATION_STATE, 'previous').selectedLayer).toBe('Data');
        expect(pressNavigationKeyOnLayerTab(INITIAL_APPLICATION_STATE, 'last').selectedLayer).toBe('Data');
        expect(pressNavigationKeyOnLayerTab(next, 'first').selectedLayer).toBe('Schema');
    });
});

describe('naming a new tree item', () => {
    const naming = pressAddTreeItemButton(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'composite' });

    it('cannot be asked for a kind the layer does not have: such an action does not compile', () => {
        // @ts-expect-error a composite is a kind of the Schema layer, and not of the Data layer
        const actionThatDoesNotCompile: Action = { type: 'startNamingNewTreeItem', layer: 'Data', treeItemKind: 'composite' };
        expect(actionThatDoesNotCompile.type).toBe('startNamingNewTreeItem');
    });

    it('shows the name input and focuses it, adding nothing yet', () => {
        expect(naming.treeByLayer.Schema.newTreeItemBeingNamed)
            .toEqual({ treeItemKind: 'composite', parentFolderId: ROOT_FOLDER, errorMessage: null });
        expect(naming.focusRequest).toEqual({ elementId: getNewTreeItemNameInputId('Schema') });
        expect(getVisibleTreeItemNames(naming)).toEqual([]);
        expect(naming.treeByLayer.Data.newTreeItemBeingNamed).toBeNull();
    });

    it('adds the tree item under its trimmed name, and removes the input', () => {
        const state = submitNewTreeItemName(naming, 'Schema', '  Order  ');
        expect(getVisibleTreeItemNames(state)).toEqual(['Order']);
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed).toBeNull();
    });

    it('returns the focus to the button, so the next tree item can be added right away', () => {
        const state = submitNewTreeItemName(naming, 'Schema', 'Order');
        expect(state.focusRequest).toEqual({ elementId: getAddTreeItemButtonId('Schema', 'composite') });
    });

    it('refuses an empty name and keeps the input, with the focus still in it', () => {
        const state = submitNewTreeItemName(naming, 'Schema', '   ');
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed?.errorMessage).toBe('Enter a name.');
        expect(getVisibleTreeItemNames(state)).toEqual([]);
        expect(state.focusRequest).toBe(naming.focusRequest);
    });

    it('refuses a name already used in the folder, by a tree item of any kind', () => {
        const state = applyActions(addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Order'),
            { type: 'startNamingNewTreeItem', layer: 'Schema', treeItemKind: 'composite' },
            { type: 'addTreeItemWithSubmittedName', layer: 'Schema', typedName: 'order' });
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed?.errorMessage).toBe('"order" already exists in this folder.');
        expect(getVisibleTreeItemNames(state)).toEqual(['Order']);
    });

    it('clears the error as soon as the user types', () => {
        const refused = submitNewTreeItemName(naming, 'Schema', '');
        const state = editNewTreeItemName(refused, 'Schema');
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed)
            .toEqual({ treeItemKind: 'composite', parentFolderId: ROOT_FOLDER, errorMessage: null });
    });

    it('changes nothing when the user types and there is no error', () => {
        expect(editNewTreeItemName(naming, 'Schema')).toBe(naming);
    });

    it('is given up on Escape, which returns the focus to the button', () => {
        const state = cancelNamingWithEscapeKey(naming, 'Schema');
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed).toBeNull();
        expect(state.focusRequest).toEqual({ elementId: getAddTreeItemButtonId('Schema', 'composite') });
    });

    it('is given up on a click elsewhere, which leaves the focus where the click put it', () => {
        const state = cancelNamingByLeavingNameInput(naming, 'Schema');
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed).toBeNull();
        expect(state.focusRequest).toBe(naming.focusRequest);
    });

    it('ignores a cancel or a name that arrives when nothing is being named', () => {
        expect(cancelNamingWithEscapeKey(INITIAL_APPLICATION_STATE, 'Schema')).toBe(INITIAL_APPLICATION_STATE);
        expect(submitNewTreeItemName(INITIAL_APPLICATION_STATE, 'Schema', 'Order')).toBe(INITIAL_APPLICATION_STATE);
    });

    it('switches kind when another "+" button is pressed', () => {
        const state = pressAddTreeItemButton(naming, { layer: 'Schema', treeItemKind: 'folder' });
        expect(state.treeByLayer.Schema.newTreeItemBeingNamed?.treeItemKind).toBe('folder');
    });

    it('tells assistive technology what was added, and to which folder', () => {
        const withFolder = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Sales');
        expect(getAnnouncedText(withFolder)).toBe('"Sales" added to "Schema".');
        const withEntryInFolder =
            addTreeItem(focusTreeItemNamed(withFolder, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
        expect(getAnnouncedText(withEntryInFolder)).toBe('"Order" added to "Sales".');
        // Each announcement has a number of its own, so that the same sentence twice is two announcements
        expect(withFolder.announcement?.number).toBe(1);
        expect(withEntryInFolder.announcement?.number).toBe(2);
    });

    it('gives every tree item an id of its own, across both layers', () => {
        let state = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'composite' }, 'A');
        state = addTreeItem(state, { layer: 'Data', treeItemKind: 'chart' }, 'A');
        state = addTreeItem(state, { layer: 'Schema', treeItemKind: 'folder' }, 'B');
        const treeItemIds = [
            getTreeItemIdByName(state, 'Schema', 'A'),
            getTreeItemIdByName(state, 'Data', 'A'),
            getTreeItemIdByName(state, 'Schema', 'B'),
        ];
        expect(new Set(treeItemIds).size).toBe(3);
    });
});

describe('a new entry', () => {
    const state = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'composite' }, 'Order');

    it('starts unsaved', () => {
        expect(getTreeItemByName(state, 'Schema', 'Order')).toMatchObject({ saveState: 'new' });
    });

    it('opens in a tab, which is selected, and is highlighted in its tree', () => {
        expect(getOpenTabNames(state)).toEqual(['Order']);
        expect(getSelectedTabName(state)).toBe('Order');
        expect(getHighlightedTreeItemName(state, 'Schema')).toBe('Order');
    });

    it('gets its own tab next to the others, and the newest is selected', () => {
        const stateWithTwoEntries = addTreeItem(state, { layer: 'Data', treeItemKind: 'chart' }, 'Sales');
        expect(getOpenTabNames(stateWithTwoEntries)).toEqual(['Order', 'Sales']);
        expect(getSelectedTabName(stateWithTwoEntries)).toBe('Sales');
    });
});

describe('a new folder', () => {
    const state = addTreeItem(addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'composite' }, 'Order'), { layer: 'Schema', treeItemKind: 'folder' }, 'Sales');

    it('starts closed, and opens no tab', () => {
        expect(getTreeItemByName(state, 'Schema', 'Sales')).toMatchObject({ kind: 'folder', isExpanded: false });
        expect(getOpenTabNames(state)).toEqual(['Order']);
    });

    it('leaves the highlight and the selected tab where they were', () => {
        expect(getHighlightedTreeItemName(state, 'Schema')).toBe('Order');
        expect(getSelectedTabName(state)).toBe('Order');
    });
});

describe('which folder a new tree item goes into', () => {
    const withFolder = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Sales');

    it('is the root folder while the user has focused nothing', () => {
        const state = addTreeItem(withFolder, { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Order')).toBeNull();
    });

    it('is the focused folder, which expands to show the input', () => {
        const naming = pressAddTreeItemButton(focusTreeItemNamed(withFolder, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' });
        expect(naming.treeByLayer.Schema.newTreeItemBeingNamed?.parentFolderId).toBe(getTreeItemIdByName(naming, 'Schema', 'Sales'));
        expect(getTreeItemByName(naming, 'Schema', 'Sales')).toMatchObject({ isExpanded: true });
    });

    it('is the folder of the focused entry', () => {
        let state = addTreeItem(focusTreeItemNamed(withFolder, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
        state = addTreeItem(focusTreeItemNamed(state, 'Schema', 'Order'), { layer: 'Schema', treeItemKind: 'enumeration' }, 'Status');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Status')).toBe('Sales');
    });

    it('stays the same for several tree items in a row', () => {
        let state = addTreeItem(focusTreeItemNamed(withFolder, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' }, 'First');
        state = addTreeItem(state, { layer: 'Schema', treeItemKind: 'composite' }, 'Second');
        expect(getVisibleTreeItemNames(state)).toEqual(['Sales', 'First', 'Second']);
    });

    it('is the root folder again after a click on empty space, which also clears the highlight', () => {
        const state = clickEmptySpaceOfTree(activateTreeItemNamed(withFolder, 'Schema', 'Sales'), 'Schema');
        expect(getHighlightedTreeItemName(state, 'Schema')).toBeNull();
        expect(getNameOfFolderContainingTreeItemNamed(addTreeItem(state, { layer: 'Schema', treeItemKind: 'composite' }, 'Order'), 'Schema', 'Order')).toBeNull();
    });

    it('is decided by each layer for itself', () => {
        const state = addTreeItem(focusTreeItemNamed(withFolder, 'Schema', 'Sales'), { layer: 'Data', treeItemKind: 'chart' }, 'Revenue');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Data', 'Revenue')).toBeNull();
    });
});

describe('the current tree item of a tree', () => {
    // Box (expanded)
    // ├─ Inner (collapsed)
    // └─ Item
    // Alpha
    // Beta
    let tree = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Box');
    tree = addTreeItem(focusTreeItemNamed(tree, 'Schema', 'Box'), { layer: 'Schema', treeItemKind: 'folder' }, 'Inner');
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Item');
    tree = clickEmptySpaceOfTree(tree, 'Schema');
    tree = addTreeItem(addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Alpha'), { layer: 'Schema', treeItemKind: 'composite' }, 'Beta');

    const pressTreeNavigationKey = (state: ApplicationState, fromTreeItemName: string, direction: TreeNavigationDirection) =>
        updateApplicationState(state, {
            type: 'navigateTreeWithKey',
            layer: 'Schema',
            fromTreeItemId: getTreeItemIdByName(state, 'Schema', fromTreeItemName),
            direction,
        });

    it('stays where it is when a navigation key arrives for a tree item that is no longer shown', () => {
        const withBoxClosed = pressTreeNavigationKey(tree, 'Box', 'out-of-folder');
        expect(getVisibleTreeItemNames(withBoxClosed)).toEqual(['Box', 'Alpha', 'Beta']);
        expect(pressTreeNavigationKey(withBoxClosed, 'Item', 'next')).toBe(withBoxClosed);
    });

    it('is the one tree item that the Tab key stops on', () => {
        const getTabStopName = (state: ApplicationState) =>
            getTreeItemNameById(state, 'Schema', getIdOfTreeItemReachableWithTabKey(state.treeByLayer.Schema) ?? null);
        expect(getTabStopName(focusTreeItemNamed(tree, 'Schema', 'Alpha'))).toBe('Alpha');
        // With no current tree item, or one that is hidden in a collapsed folder, the stop is the first item shown
        expect(getTabStopName(clickEmptySpaceOfTree(tree, 'Schema'))).toBe('Box');
        const currentTreeItemHidden =
            pressTreeNavigationKey(focusTreeItemNamed(tree, 'Schema', 'Item'), 'Box', 'out-of-folder'); // collapses Box
        expect(getCurrentTreeItemName(currentTreeItemHidden, 'Schema')).toBe('Item');
        expect(getTabStopName(currentTreeItemHidden)).toBe('Box');
        expect(getTabStopName(INITIAL_APPLICATION_STATE)).toBeNull(); // an empty tree has no tree item to stop on
    });

    it('follows the focus, however it got there', () => {
        expect(getCurrentTreeItemName(focusTreeItemNamed(tree, 'Schema', 'Alpha'), 'Schema')).toBe('Alpha');
    });

    it('changes nothing when the focused tree item already has it', () => {
        const state = focusTreeItemNamed(tree, 'Schema', 'Alpha');
        expect(focusTreeItemNamed(state, 'Schema', 'Alpha')).toBe(state);
    });

    it('moves down and up through what is shown, taking the focus along', () => {
        expect(getVisibleTreeItemNames(tree)).toEqual(['Box', 'Inner', 'Item', 'Alpha', 'Beta']);
        const down = pressTreeNavigationKey(tree, 'Item', 'next');
        expect(getCurrentTreeItemName(down, 'Schema')).toBe('Alpha');
        expect(down.focusRequest).toEqual({ elementId: getTreeItemIdByName(tree, 'Schema', 'Alpha') });
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Item', 'previous'), 'Schema')).toBe('Inner');
    });

    it('stays put above the first tree item and below the last', () => {
        expect(pressTreeNavigationKey(tree, 'Box', 'previous')).toBe(tree);
        expect(pressTreeNavigationKey(tree, 'Beta', 'next')).toBe(tree);
    });

    it('jumps to the first and the last tree item', () => {
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Item', 'first'), 'Schema')).toBe('Box');
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Item', 'last'), 'Schema')).toBe('Beta');
    });

    it('"into-folder" expands a collapsed folder, and stays on it', () => {
        const state = pressTreeNavigationKey(tree, 'Inner', 'into-folder');
        expect(getTreeItemByName(state, 'Schema', 'Inner')).toMatchObject({ isExpanded: true });
        expect(state.focusRequest).toBe(tree.focusRequest);
    });

    it('"into-folder" on an expanded folder goes to its first tree item', () => {
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Box', 'into-folder'), 'Schema')).toBe('Inner');
    });

    it('"into-folder" on an expanded folder with nothing in it, or on an entry, does nothing', () => {
        const expanded = pressTreeNavigationKey(tree, 'Inner', 'into-folder');
        expect(pressTreeNavigationKey(expanded, 'Inner', 'into-folder')).toBe(expanded);
        expect(pressTreeNavigationKey(tree, 'Alpha', 'into-folder')).toBe(tree);
    });

    it('"out-of-folder" collapses an expanded folder', () => {
        expect(getVisibleTreeItemNames(pressTreeNavigationKey(tree, 'Box', 'out-of-folder'))).toEqual(['Box', 'Alpha', 'Beta']);
    });

    it('"out-of-folder" on anything else goes to the folder it is in', () => {
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Item', 'out-of-folder'), 'Schema')).toBe('Box');
        expect(getCurrentTreeItemName(pressTreeNavigationKey(tree, 'Inner', 'out-of-folder'), 'Schema')).toBe('Box');
    });

    it('"out-of-folder" on a tree item directly in the root folder does nothing', () => {
        expect(pressTreeNavigationKey(tree, 'Alpha', 'out-of-folder')).toBe(tree);
    });

    it('opens no tab and highlights nothing on its way', () => {
        const state = pressTreeNavigationKey(tree, 'Beta', 'previous');
        expect(getSelectedTabName(state)).toBe('Beta');
        expect(getHighlightedTreeItemName(state, 'Schema')).toBe('Beta');
    });
});

describe('activating a tree item (a click, Enter or Space)', () => {
    let tree = addTreeItem(addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'composite' }, 'Order'), { layer: 'Schema', treeItemKind: 'enumeration' }, 'Status');
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'folder' }, 'Box');

    it('highlights it, and only it', () => {
        expect(getHighlightedTreeItemName(tree, 'Schema')).toBe('Status');
        expect(getHighlightedTreeItemName(activateTreeItemNamed(tree, 'Schema', 'Order'), 'Schema')).toBe('Order');
    });

    it('gives it the cursor and the focus', () => {
        const state = activateTreeItemNamed(tree, 'Schema', 'Order');
        expect(getCurrentTreeItemName(state, 'Schema')).toBe('Order');
        expect(state.focusRequest).toEqual({ elementId: getTreeItemIdByName(tree, 'Schema', 'Order') });
    });

    it('selects the tab of an entry that is open, and never gives it a second tab', () => {
        const state = activateTreeItemNamed(activateTreeItemNamed(tree, 'Schema', 'Order'), 'Schema', 'Order');
        expect(getSelectedTabName(state)).toBe('Order');
        expect(getOpenTabNames(state)).toEqual(['Order', 'Status']);
    });

    it('opens a tab for an entry that has none', () => {
        const saved = setSaveStateOfEntryNamed(tree, 'Schema', 'Order', 'saved'); // or closing its tab would remove it
        const closed = closeEntryTab(saved, getEntryIdByName(saved, 'Schema', 'Order'));
        expect(getOpenTabNames(closed)).toEqual(['Status']);

        const reopened = activateTreeItemNamed(closed, 'Schema', 'Order');
        expect(getOpenTabNames(reopened)).toEqual(['Status', 'Order']);
        expect(getSelectedTabName(reopened)).toBe('Order');
    });

    it('toggles a folder, which opens no tab and leaves the selected tab alone', () => {
        const expanded = activateTreeItemNamed(tree, 'Schema', 'Box');
        expect(getTreeItemByName(expanded, 'Schema', 'Box')).toMatchObject({ isExpanded: true });
        expect(getHighlightedTreeItemName(expanded, 'Schema')).toBe('Box');
        expect(getSelectedTabName(expanded)).toBe('Status');
        expect(getOpenTabNames(expanded)).toEqual(['Order', 'Status']);
        expect(getTreeItemByName(activateTreeItemNamed(expanded, 'Schema', 'Box'), 'Schema', 'Box')).toMatchObject({ isExpanded: false });
    });
});

describe('entry tabs', () => {
    // Schema: Sales (expanded folder) with Order in it, and Status.   Data: Revenue.   Tabs: Order, Status, Revenue
    let state = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Sales');
    state = addTreeItem(focusTreeItemNamed(state, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
    state = addTreeItem(clickEmptySpaceOfTree(state, 'Schema'), { layer: 'Schema', treeItemKind: 'enumeration' }, 'Status');
    state = addTreeItem(state, { layer: 'Data', treeItemKind: 'chart' }, 'Revenue');
    const idOfOrder = getEntryIdByName(state, 'Schema', 'Order');
    const idOfStatus = getEntryIdByName(state, 'Schema', 'Status');
    const idOfRevenue = getEntryIdByName(state, 'Data', 'Revenue');

    it("highlight the selected tab's entry in its tree, and nothing in the other tree", () => {
        expect(getHighlightedTreeItemName(state, 'Data')).toBe('Revenue');
        expect(getHighlightedTreeItemName(state, 'Schema')).toBeNull();
        const selected = clickEntryTab(state, idOfStatus);
        expect(getHighlightedTreeItemName(selected, 'Schema')).toBe('Status');
        expect(getHighlightedTreeItemName(selected, 'Data')).toBeNull();
    });

    it("expand the folders around the selected tab's entry, so that it can be seen", () => {
        const hidden = activateTreeItemNamed(state, 'Schema', 'Sales'); // collapses Sales
        expect(getVisibleTreeItemNames(hidden)).toEqual(['Sales', 'Status']);
        expect(getVisibleTreeItemNames(clickEntryTab(hidden, idOfOrder))).toEqual(['Sales', 'Order', 'Status']);
    });

    it('ignore a click on the tab of an entry that is not open', () => {
        const closed = closeEntryTab(setSaveStateOfEntryNamed(state, 'Schema', 'Order', 'saved'), idOfOrder);
        expect(clickEntryTab(closed, idOfOrder)).toBe(closed);
    });

    it('ignore a navigation key pressed on a tab that is no longer open', () => {
        const closed = closeEntryTab(setSaveStateOfEntryNamed(state, 'Schema', 'Order', 'saved'), idOfOrder);
        expect(pressNavigationKeyOnEntryTab(closed, idOfOrder, 'next')).toBe(closed);
    });

    it('keep their order when one of them is selected again', () => {
        expect(getOpenTabNames(clickEntryTab(state, idOfOrder))).toEqual(['Order', 'Status', 'Revenue']);
    });

    it('do not move the focus when a tab is clicked', () => {
        expect(clickEntryTab(state, idOfOrder).focusRequest).toBe(state.focusRequest);
    });

    it('move with the keys, wrapping around, and take the focus along', () => {
        const next = pressNavigationKeyOnEntryTab(state, idOfRevenue, 'next');
        expect(getSelectedTabName(next)).toBe('Order');
        expect(next.focusRequest).toEqual({ elementId: getEntryTabId(idOfOrder) });
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, idOfOrder, 'previous'))).toBe('Revenue');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, idOfStatus, 'first'))).toBe('Order');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, idOfStatus, 'last'))).toBe('Revenue');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, idOfStatus, 'previous'))).toBe('Order');
    });
});

describe('closing a tab', () => {
    // Sales (expanded folder) with Order, Status and Total in it, each with a tab; Total's is selected
    let state = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Sales');
    state = addTreeItem(focusTreeItemNamed(state, 'Schema', 'Sales'), { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
    state = addTreeItem(state, { layer: 'Schema', treeItemKind: 'enumeration' }, 'Status');
    state = addTreeItem(state, { layer: 'Schema', treeItemKind: 'composite' }, 'Total');
    // The ids are looked up in `state`, the starting point of every test below: an entry keeps its id for life
    const closeTabOfEntryNamed = (stateBefore: ApplicationState, name: string) =>
        closeEntryTab(stateBefore, getEntryIdByName(state, 'Schema', name));
    const selectTabOfEntryNamed = (stateBefore: ApplicationState, name: string) =>
        clickEntryTab(stateBefore, getEntryIdByName(state, 'Schema', name));

    it('removes the tab, and an entry that was never saved with it', () => {
        const closed = closeTabOfEntryNamed(state, 'Status');
        expect(getOpenTabNames(closed)).toEqual(['Order', 'Total']);
        expect(getVisibleTreeItemNames(closed)).toEqual(['Sales', 'Order', 'Total']);
    });

    it('selects the tab to the right of a selected tab', () => {
        const closed = closeTabOfEntryNamed(selectTabOfEntryNamed(state, 'Status'), 'Status');
        expect(getSelectedTabName(closed)).toBe('Total');
        expect(getHighlightedTreeItemName(closed, 'Schema')).toBe('Total');
    });

    it('selects the tab to the left when the selected tab was the last', () => {
        expect(getSelectedTabName(closeTabOfEntryNamed(state, 'Total'))).toBe('Status');
    });

    it('keeps the selection when another tab closes', () => {
        expect(getSelectedTabName(closeTabOfEntryNamed(state, 'Order'))).toBe('Total');
    });

    it('puts the focus on the selected tab', () => {
        const idOfTabOfStatus = getEntryTabId(getEntryIdByName(state, 'Schema', 'Status'));
        expect(closeTabOfEntryNamed(state, 'Total').focusRequest).toEqual({ elementId: idOfTabOfStatus });
    });

    it('leaves no tab selected and nothing highlighted when the only tab closes, and focuses the message shown instead', () => {
        const closed = closeTabOfEntryNamed(closeTabOfEntryNamed(closeTabOfEntryNamed(state, 'Order'), 'Status'), 'Total');
        expect(getOpenTabNames(closed)).toEqual([]);
        expect(getSelectedTabName(closed)).toBeNull();
        expect(getHighlightedTreeItemName(closed, 'Schema')).toBeNull();
        expect(closed.focusRequest).toEqual({ elementId: NO_ENTRY_OPEN_MESSAGE_ID });
    });

    it('keeps new tree items going into the folder the removed entry was in', () => {
        const closed = closeTabOfEntryNamed(focusTreeItemNamed(state, 'Schema', 'Order'), 'Order');
        const withNewTreeItem = addTreeItem(closed, { layer: 'Schema', treeItemKind: 'composite' }, 'Again');
        expect(getNameOfFolderContainingTreeItemNamed(withNewTreeItem, 'Schema', 'Again')).toBe('Sales');
    });

    it('lets the name of a removed entry be used again', () => {
        const closed = closeTabOfEntryNamed(state, 'Order');
        expect(getVisibleTreeItemNames(addTreeItem(closed, { layer: 'Schema', treeItemKind: 'composite' }, 'Order'))).toContain('Order');
    });

    it('keeps an entry that was saved before, and drops its unsaved changes', () => {
        const closed = closeTabOfEntryNamed(setSaveStateOfEntryNamed(state, 'Schema', 'Status', 'modified'), 'Status');
        expect(getOpenTabNames(closed)).toEqual(['Order', 'Total']);
        expect(getTreeItemByName(closed, 'Schema', 'Status')).toMatchObject({ saveState: 'saved' });
    });

    it('tells assistive technology that an entry that was never saved is gone, and says nothing for a saved one', () => {
        expect(getAnnouncedText(closeTabOfEntryNamed(state, 'Status'))).toBe('"Status" was never saved, and is gone.');
        const saved = setSaveStateOfEntryNamed(state, 'Schema', 'Status', 'saved');
        expect(closeTabOfEntryNamed(saved, 'Status').announcement).toBe(saved.announcement);
    });

    it('keeps an entry that has nothing to save as it is, and highlights nothing once its tab, the only one, is closed', () => {
        const onlyStatus = closeTabOfEntryNamed(closeTabOfEntryNamed(setSaveStateOfEntryNamed(state, 'Schema', 'Status', 'saved'), 'Order'), 'Total');
        const closed = closeTabOfEntryNamed(clickEntryTab(onlyStatus, getEntryIdByName(state, 'Schema', 'Status')), 'Status');
        expect(getTreeItemByName(closed, 'Schema', 'Status')).toMatchObject({ saveState: 'saved' });
        expect(getOpenTabNames(closed)).toEqual([]);
        expect(getHighlightedTreeItemName(closed, 'Schema')).toBeNull();
    });

    it('no longer has the removed entry cut', () => {
        const cut = updateApplicationState(state, { type: 'cutTreeItem', layer: 'Schema', treeItemId: getTreeItemIdByName(state, 'Schema', 'Order') });
        expect(closeTabOfEntryNamed(cut, 'Order').treeByLayer.Schema.cutTreeItemId).toBeNull();
        expect(closeTabOfEntryNamed(cut, 'Status').treeByLayer.Schema.cutTreeItemId).toBe(getTreeItemIdByName(state, 'Schema', 'Order'));
    });

    it('ignores an entry that has no tab', () => {
        const once = closeTabOfEntryNamed(state, 'Status');
        expect(closeTabOfEntryNamed(once, 'Status')).toBe(once);
    });
});

describe('moving a tree item with the keyboard (cut, then move)', () => {
    // Other (collapsed)
    // └─ deep item        (the name of the one in Outer, in another case)
    // Outer (expanded)
    // ├─ Inner (collapsed)
    // └─ Deep item
    // Root item
    let tree = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Outer');
    tree = addTreeItem(focusTreeItemNamed(tree, 'Schema', 'Outer'), { layer: 'Schema', treeItemKind: 'folder' }, 'Inner');
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Deep item');
    tree = addTreeItem(clickEmptySpaceOfTree(tree, 'Schema'), { layer: 'Schema', treeItemKind: 'folder' }, 'Other');
    tree = addTreeItem(focusTreeItemNamed(tree, 'Schema', 'Other'), { layer: 'Schema', treeItemKind: 'composite' }, 'deep item');
    tree = clickEmptySpaceOfTree(activateTreeItemNamed(tree, 'Schema', 'Other'), 'Schema'); // collapses Other
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Root item');

    const cut = (state: ApplicationState, treeItemName: string) =>
        updateApplicationState(state, { type: 'cutTreeItem', layer: 'Schema', treeItemId: getTreeItemIdByName(tree, 'Schema', treeItemName) });
    // A folder is given by its name; null stands for the root folder
    const moveCutTreeItemInto = (state: ApplicationState, folderName: string | null) => updateApplicationState(state, {
        type: 'moveCutTreeItemIntoFolder',
        layer: 'Schema',
        destinationFolderId: folderName === null ? ROOT_FOLDER : getFolderIdByName(tree, 'Schema', folderName),
    });
    const cancelCut = (state: ApplicationState) => updateApplicationState(state, { type: 'cancelCutOfTreeItem', layer: 'Schema' });
    const getCutTreeItemName = (state: ApplicationState) => getTreeItemNameById(state, 'Schema', state.treeByLayer.Schema.cutTreeItemId);

    it('cuts a tree item, and tells assistive technology which keys move it', () => {
        const state = cut(tree, 'Root item');
        expect(getCutTreeItemName(state)).toBe('Root item');
        expect(getAnnouncedText(state)).toBe('"Root item" is cut. Press Control+V on a folder to move it there, '
            + 'Control+Shift+V to move it to "Schema", or Escape to leave it where it is.');
        expect(getCutTreeItemName(tree)).toBeNull();
    });

    it('has one cut tree item at most: cutting another takes its place', () => {
        expect(getCutTreeItemName(cut(cut(tree, 'Root item'), 'Deep item'))).toBe('Deep item');
    });

    it('moves the cut tree item into a folder, expands the folder, and gives the item the cursor and the focus', () => {
        const state = moveCutTreeItemInto(cut(tree, 'Root item'), 'Other');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Root item')).toBe('Other');
        expect(getVisibleTreeItemNames(state)).toEqual(['Other', 'deep item', 'Root item', 'Outer', 'Inner', 'Deep item']);
        expect(getCurrentTreeItemName(state, 'Schema')).toBe('Root item');
        expect(state.focusRequest).toEqual({ elementId: getTreeItemIdByName(tree, 'Schema', 'Root item') });
        expect(getCutTreeItemName(state)).toBeNull();
        expect(getAnnouncedText(state)).toBe('"Root item" moved to "Other".');
    });

    it('moves the cut tree item to the root folder', () => {
        const state = moveCutTreeItemInto(cut(tree, 'Deep item'), null);
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Deep item')).toBeNull();
        expect(getAnnouncedText(state)).toBe('"Deep item" moved to "Schema".');
    });

    it('explains a name clash under the folder, says it, and keeps the tree item cut', () => {
        const state = moveCutTreeItemInto(cut(tree, 'Deep item'), 'Other');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Deep item')).toBe('Outer');
        expect(state.treeByLayer.Schema.refusedDrop)
            .toEqual({ refusingFolderId: getFolderIdByName(tree, 'Schema', 'Other'), explanation: '"Deep item" already exists in this folder.' });
        expect(getAnnouncedText(state)).toBe('"Deep item" was not moved to "Other": "Deep item" already exists in this folder.');
        expect(getCutTreeItemName(state)).toBe('Deep item');
        // The explanation goes away when the user tries another folder
        expect(moveCutTreeItemInto(state, 'Inner').treeByLayer.Schema.refusedDrop).toBeNull();
    });

    it('says why a tree item stays where it is, and keeps it cut', () => {
        const alreadyThere = moveCutTreeItemInto(cut(tree, 'Deep item'), 'Outer');
        expect(getAnnouncedText(alreadyThere)).toBe('"Deep item" is already in "Outer".');
        expect(getCutTreeItemName(alreadyThere)).toBe('Deep item');
        const intoItself = moveCutTreeItemInto(cut(tree, 'Outer'), 'Inner');
        expect(getAnnouncedText(intoItself)).toBe('"Outer" can\'t be moved into itself.');
        expect(getNameOfFolderContainingTreeItemNamed(intoItself, 'Schema', 'Outer')).toBeNull();
    });

    it('gives the move up on Escape: the tree item stays where it is', () => {
        const state = cancelCut(cut(tree, 'Root item'));
        expect(getCutTreeItemName(state)).toBeNull();
        expect(getAnnouncedText(state)).toBe('"Root item" stays where it is.');
    });

    it('ignores a move or an Escape when nothing is cut', () => {
        expect(moveCutTreeItemInto(tree, 'Outer')).toBe(tree);
        expect(cancelCut(tree)).toBe(tree);
    });
});

describe('drag and drop', () => {
    // Other (collapsed)
    // └─ deep item        (the name of the one in Outer, in another case)
    // Outer (expanded)
    // ├─ Inner (collapsed)
    // └─ Deep item
    // Root item
    let tree = addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Outer');
    tree = addTreeItem(focusTreeItemNamed(tree, 'Schema', 'Outer'), { layer: 'Schema', treeItemKind: 'folder' }, 'Inner');
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Deep item');
    tree = addTreeItem(clickEmptySpaceOfTree(tree, 'Schema'), { layer: 'Schema', treeItemKind: 'folder' }, 'Other');
    tree = addTreeItem(focusTreeItemNamed(tree, 'Schema', 'Other'), { layer: 'Schema', treeItemKind: 'composite' }, 'deep item');
    tree = clickEmptySpaceOfTree(activateTreeItemNamed(tree, 'Schema', 'Other'), 'Schema'); // collapses Other
    tree = addTreeItem(tree, { layer: 'Schema', treeItemKind: 'composite' }, 'Root item');

    const getTreeItemId = (treeItemName: string) => getTreeItemIdByName(tree, 'Schema', treeItemName);
    // In these helpers a folder is given by its name; null stands for the root folder
    const getFolderId = (folderName: string | null) =>
        folderName === null ? ROOT_FOLDER : getFolderIdByName(tree, 'Schema', folderName);

    // The steps of a drag, each as the action the page sends for it
    const startDraggingFrom = (state: ApplicationState, treeItemName: string) =>
        updateApplicationState(state, { type: 'startTreeItemDrag', layer: 'Schema', treeItemId: getTreeItemId(treeItemName) });
    const startDragging = (treeItemName: string) => startDraggingFrom(tree, treeItemName);
    const dragOver = (state: ApplicationState, folderName: string | null) => updateApplicationState(state,
        { type: 'recordFolderUnderDraggedTreeItem', layer: 'Schema', destinationFolderId: getFolderId(folderName) });
    const restOnCollapsedFolder = (state: ApplicationState, folderName: string) => updateApplicationState(state,
        { type: 'expandFolderUnderDraggedTreeItem', layer: 'Schema', folderId: getFolderIdByName(tree, 'Schema', folderName) });
    const dropOn = (state: ApplicationState, folderName: string | null) => updateApplicationState(state,
        { type: 'dropDraggedTreeItemIntoFolder', layer: 'Schema', destinationFolderId: getFolderId(folderName) });
    const dragOutOfTree = (state: ApplicationState) =>
        updateApplicationState(state, { type: 'recordDraggedTreeItemLeftTree', layer: 'Schema' });
    const endDrag = (state: ApplicationState, placeWhereDragEnded: PlaceWhereTreeItemDragEnded) =>
        updateApplicationState(state, { type: 'endTreeItemDrag', layer: 'Schema', placeWhereDragEnded });

    // What the tests look at: the Schema tree's drag, its refused drop, and the folder that is due to expand
    const getTreeItemDrag = (state: ApplicationState) => state.treeByLayer.Schema.treeItemDrag;
    const getRefusedDrop = (state: ApplicationState) => state.treeByLayer.Schema.refusedDrop;
    const getIdOfFolderDueToExpand = (state: ApplicationState) => getIdOfCollapsedFolderUnderDraggedTreeItem(state.treeByLayer.Schema);
    const getDropTarget = (state: ApplicationState) => getDropTargetFolderId(state.treeByLayer.Schema);

    it('starts from the tree this describes', () => {
        expect(getVisibleTreeItemNames(tree)).toEqual(['Other', 'Outer', 'Inner', 'Deep item', 'Root item']);
    });

    it('changes nothing when the pointer leaves the tree while no tree item is dragged, or when it had left already', () => {
        expect(dragOutOfTree(tree)).toBe(tree); // something else is dragged across the tree: a file, say
        const outOfTree = dragOutOfTree(dragOver(startDragging('Root item'), 'Inner'));
        expect(dragOutOfTree(outOfTree)).toBe(outOfTree);
    });

    it('moves a tree item into the folder it is dropped on, at any depth', () => {
        const dropped = dropOn(startDragging('Root item'), 'Inner');
        expect(getNameOfFolderContainingTreeItemNamed(dropped, 'Schema', 'Root item')).toBe('Inner');
    });

    it('moves a tree item to the root folder', () => {
        expect(getNameOfFolderContainingTreeItemNamed(dropOn(startDragging('Deep item'), null), 'Schema', 'Deep item')).toBeNull();
    });

    it('moves a folder with everything in it', () => {
        const state = dropOn(startDragging('Outer'), 'Other');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Outer')).toBe('Other');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Inner')).toBe('Outer');
        expect(getNameOfFolderContainingTreeItemNamed(state, 'Schema', 'Deep item')).toBe('Outer');
    });

    it('tells assistive technology where the tree item went', () => {
        expect(getAnnouncedText(dropOn(startDragging('Root item'), 'Other'))).toBe('"Root item" moved to "Other".');
    });

    it('expands the folder, so the moved tree item can be seen, and gives the item the cursor and the focus', () => {
        const state = dropOn(startDragging('Root item'), 'Other');
        expect(getVisibleTreeItemNames(state)).toEqual(['Other', 'deep item', 'Root item', 'Outer', 'Inner', 'Deep item']);
        expect(getCurrentTreeItemName(state, 'Schema')).toBe('Root item');
        expect(state.focusRequest).toEqual({ elementId: getTreeItemId('Root item') });
        expect(getTreeItemDrag(state)).toBeNull();
    });

    it('keeps the entry unsaved, its tab and its highlight: moving is not editing', () => {
        const state = dropOn(startDragging('Root item'), 'Outer');
        expect(getTreeItemByName(state, 'Schema', 'Root item')).toMatchObject({ saveState: 'new' });
        expect(getOpenTabNames(state)).toEqual(getOpenTabNames(tree));
        expect(getHighlightedTreeItemName(state, 'Schema')).toBe('Root item');
    });

    it('ignores a drop where the tree item cannot go', () => {
        const entry = startDragging('Deep item');
        expect(dropOn(entry, 'Outer')).toBe(entry); // where it already is
        expect(dropOn(entry, 'Other')).toBe(entry); // Other has a tree item of that name
        const folder = startDragging('Outer');
        expect(dropOn(folder, 'Inner')).toBe(folder); // into itself
    });

    it('ignores a pointer or a drop when nothing of this tree is being dragged', () => {
        expect(dropOn(tree, 'Outer')).toBe(tree);
        expect(dragOver(tree, 'Outer')).toBe(tree);
    });

    it('remembers the folder under the pointer', () => {
        expect(getTreeItemDrag(dragOver(startDragging('Root item'), 'Inner')))
            .toEqual({ draggedTreeItemId: getTreeItemId('Root item'), destinationFolderIdUnderPointer: getTreeItemId('Inner') });
        expect(getTreeItemDrag(dragOver(startDragging('Deep item'), null))?.destinationFolderIdUnderPointer).toBe(ROOT_FOLDER);
    });

    it('changes nothing while the pointer rests on the same folder', () => {
        const resting = dragOver(startDragging('Root item'), 'Inner');
        expect(dragOver(resting, 'Inner')).toBe(resting);
    });

    it('forgets the folder under the pointer when the pointer leaves the tree', () => {
        expect(getTreeItemDrag(dragOutOfTree(dragOver(startDragging('Root item'), 'Inner'))))
            .toEqual({ draggedTreeItemId: getTreeItemId('Root item'), destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE });
    });

    it('explains a name clash under the folder that refuses the tree item', () => {
        expect(getRefusedDrop(dragOver(startDragging('Deep item'), 'Other')))
            .toEqual({ refusingFolderId: getTreeItemId('Other'), explanation: '"Deep item" already exists in this folder.' });
    });

    it('says nothing for a folder that refuses for another reason', () => {
        expect(getRefusedDrop(dragOver(startDragging('Deep item'), 'Outer'))).toBeNull(); // where it already is
        expect(getRefusedDrop(dragOver(startDragging('Outer'), 'Inner'))).toBeNull(); // into itself
    });

    it('drops the explanation when the pointer moves on to a folder that takes the tree item', () => {
        expect(getRefusedDrop(dragOver(dragOver(startDragging('Deep item'), 'Other'), 'Inner'))).toBeNull();
    });

    it('keeps the explanation after the tree item is released on the folder that refuses it', () => {
        // Browsers report that the pointer left the tree just before they report the end of the drag
        const ended = endDrag(dragOutOfTree(dragOver(startDragging('Deep item'), 'Other')), 'inside-tree');
        expect(getTreeItemDrag(ended)).toBeNull();
        expect(getRefusedDrop(ended)?.explanation).toBe('"Deep item" already exists in this folder.');
    });

    it('drops the explanation when the tree item is released outside the tree', () => {
        const releasedOutside = endDrag(dragOutOfTree(dragOver(startDragging('Deep item'), 'Other')), 'outside-tree');
        expect(getRefusedDrop(releasedOutside)).toBeNull();
    });

    it('drops the explanation as soon as the user does anything else', () => {
        const refused = endDrag(dragOver(startDragging('Deep item'), 'Other'), 'inside-tree');
        expect(getRefusedDrop(clickLayerTab(refused, 'Data'))).toBeNull();
        expect(getRefusedDrop(focusTreeItemNamed(refused, 'Schema', 'Root item'))).toBeNull();
        expect(getRefusedDrop(startDraggingFrom(refused, 'Root item'))).toBeNull();
    });

    it('keeps the explanation through what happens without the user doing something new', () => {
        const refused = endDrag(dragOver(startDragging('Deep item'), 'Other'), 'inside-tree');
        // The browser laid the panels out again
        expect(getRefusedDrop(measurePanelWidths(refused, 300, 1000))).not.toBeNull();
        // A name was being typed when the drag started: the name input gives it up once the drag is over
        expect(getRefusedDrop(cancelNamingByLeavingNameInput(refused, 'Schema'))).not.toBeNull();
    });

    it('shows the explanation only while the dragged tree item is in the tree, and once the drag is over', () => {
        const getRefusedDropShown = (state: ApplicationState) => getRefusedDropToShow(state.treeByLayer.Schema);
        const overRefusingFolder = dragOver(startDragging('Deep item'), 'Other');
        expect(getRefusedDropShown(overRefusingFolder)).not.toBeNull();
        expect(getRefusedDropShown(dragOutOfTree(overRefusingFolder))).toBeNull();
        expect(getRefusedDropShown(dragOver(dragOutOfTree(overRefusingFolder), 'Other'))).not.toBeNull();
        expect(getRefusedDropShown(endDrag(dragOutOfTree(overRefusingFolder), 'inside-tree'))).not.toBeNull();
        expect(getRefusedDropShown(tree)).toBeNull(); // no drag, and nothing was refused
    });

    it('ignores the end of a drag that a drop already ended', () => {
        const dropped = dropOn(startDragging('Root item'), 'Outer');
        expect(endDrag(dropped, 'inside-tree')).toBe(dropped);
    });

    describe('the drop target', () => {
        it('is the folder under the pointer when the tree item can go there, in the root folder too', () => {
            expect(getDropTarget(dragOver(startDragging('Root item'), 'Inner'))).toBe(getTreeItemId('Inner'));
            expect(getDropTarget(dragOver(startDragging('Deep item'), null))).toBe(ROOT_FOLDER);
        });

        it('is nowhere when the folder under the pointer refuses the tree item, for any reason', () => {
            expect(getDropTarget(dragOver(startDragging('Deep item'), 'Outer'))).toBe(NO_DROP_TARGET); // already there
            expect(getDropTarget(dragOver(startDragging('Outer'), 'Inner'))).toBe(NO_DROP_TARGET); // into itself
            expect(getDropTarget(dragOver(startDragging('Deep item'), 'Other'))).toBe(NO_DROP_TARGET); // name clash
        });

        it('is nowhere while the pointer is outside the tree, and when nothing is dragged', () => {
            expect(getDropTarget(startDragging('Root item'))).toBe(NO_DROP_TARGET);
            expect(getDropTarget(dragOutOfTree(dragOver(startDragging('Root item'), 'Inner')))).toBe(NO_DROP_TARGET);
            expect(getDropTarget(tree)).toBe(NO_DROP_TARGET);
        });
    });

    describe('a collapsed folder under the pointer', () => {
        it('is due to expand, even if it refuses the tree item', () => {
            expect(getIdOfFolderDueToExpand(dragOver(startDragging('Root item'), 'Inner'))).toBe(getTreeItemId('Inner'));
            expect(getIdOfFolderDueToExpand(dragOver(startDragging('Deep item'), 'Other'))).toBe(getTreeItemId('Other'));
        });

        it('is not due to expand if it is expanded already, is the dragged folder, or is no folder', () => {
            expect(getIdOfFolderDueToExpand(dragOver(startDragging('Root item'), 'Outer'))).toBeNull();
            expect(getIdOfFolderDueToExpand(dragOver(startDragging('Inner'), 'Inner'))).toBeNull();
            expect(getIdOfFolderDueToExpand(dragOver(startDragging('Deep item'), null))).toBeNull();
            expect(getIdOfFolderDueToExpand(startDragging('Root item'))).toBeNull();
            expect(getIdOfFolderDueToExpand(tree)).toBeNull();
        });

        it('expands when the pointer is still on it after a moment', () => {
            const state = restOnCollapsedFolder(dragOver(startDragging('Root item'), 'Inner'), 'Inner');
            expect(getTreeItemByName(state, 'Schema', 'Inner')).toMatchObject({ isExpanded: true });
        });

        it('stays collapsed when the pointer has moved on', () => {
            const moved = dragOver(dragOver(startDragging('Root item'), 'Inner'), 'Outer');
            expect(restOnCollapsedFolder(moved, 'Inner')).toBe(moved);
        });
    });
});

describe('resizing the navigation panel', () => {
    // The initial state: a 1000px window where the stylesheet gave the navigation panel its default 384px
    const measured = INITIAL_APPLICATION_STATE;
    const pressKeyOnResizeHandle = (state: ApplicationState, widthChange: NavigationPanelWidthChange) =>
        updateApplicationState(state, { type: 'resizeNavigationPanelWithKey', widthChange });
    const dragResizeHandleTo = (state: ApplicationState, pointerX: number) =>
        updateApplicationState(state, { type: 'resizeNavigationPanelToFollowPointer', pointerX: toPixelPosition(pointerX) });
    const MINIMUM_WIDTH = MINIMUM_PANEL_WIDTH;
    const KEY_STEP = NAVIGATION_PANEL_WIDTH_KEY_STEP;

    it('leaves the width to the stylesheet until the user resizes, and starts with the widths that were measured', () => {
        expect(INITIAL_APPLICATION_STATE.requestedNavigationPanelWidth).toBeNull();
        expect(INITIAL_APPLICATION_STATE.measuredPanelWidths).toEqual({ navigationPanel: 384, bothPanels: 1000 });
    });

    it('records the widths that a measure finds, and changes nothing when they are the same as before', () => {
        expect(measurePanelWidths(measured, 300, 900).measuredPanelWidths).toEqual({ navigationPanel: 300, bothPanels: 900 });
        expect(measurePanelWidths(measured, 384, 1000)).toBe(measured);
    });

    it('follows the pointer from where the drag of the handle started', () => {
        const started = startDraggingResizeHandle(measured, 390);
        expect(started.resizeHandleDrag).toEqual({ pointerXAtStart: 390, navigationPanelWidthAtStart: 384 });
        expect(dragResizeHandleTo(started, 490).requestedNavigationPanelWidth).toBe(484);
        expect(dragResizeHandleTo(dragResizeHandleTo(started, 490), 290).requestedNavigationPanelWidth).toBe(284);
    });

    it('stops following when the drag ends', () => {
        const dragged = dragResizeHandleTo(startDraggingResizeHandle(measured, 390), 490);
        const ended = updateApplicationState(dragged, { type: 'endResizeHandleDrag' });
        expect(ended.resizeHandleDrag).toBeNull();
        expect(dragResizeHandleTo(ended, 600)).toBe(ended);
    });

    it('keeps both panels at their minimum width or more', () => {
        const started = startDraggingResizeHandle(measured, 390);
        expect(dragResizeHandleTo(started, -5000).requestedNavigationPanelWidth).toBe(MINIMUM_WIDTH);
        expect(dragResizeHandleTo(started, 5000).requestedNavigationPanelWidth).toBe(1000 - MINIMUM_WIDTH);
    });

    it('never goes below the minimum, even in a window too narrow for two panels', () => {
        const narrow = measurePanelWidths(measured, 160, 300);
        expect(pressKeyOnResizeHandle(narrow, 'widest').requestedNavigationPanelWidth).toBe(MINIMUM_WIDTH);
    });

    it('steps with the arrow keys, and jumps to either limit with Home and End', () => {
        expect(pressKeyOnResizeHandle(measured, 'wider').requestedNavigationPanelWidth).toBe(384 + KEY_STEP);
        expect(pressKeyOnResizeHandle(measured, 'narrower').requestedNavigationPanelWidth).toBe(384 - KEY_STEP);
        expect(pressKeyOnResizeHandle(measured, 'narrowest').requestedNavigationPanelWidth).toBe(MINIMUM_WIDTH);
        expect(pressKeyOnResizeHandle(measured, 'widest').requestedNavigationPanelWidth).toBe(1000 - MINIMUM_WIDTH);
    });

    it('steps from the width the panel really has, not from one a narrow window could not give', () => {
        const asked = pressKeyOnResizeHandle(measured, 'widest'); // 840px asked for
        const narrowed = measurePanelWidths(asked, 440, 600);
        expect(pressKeyOnResizeHandle(narrowed, 'narrower').requestedNavigationPanelWidth).toBe(440 - KEY_STEP);
    });

    it('changes nothing, so draws nothing, while the pointer moves beyond a limit', () => {
        const atWidestLimit = dragResizeHandleTo(startDraggingResizeHandle(measured, 390), 5000);
        expect(dragResizeHandleTo(atWidestLimit, 6000)).toBe(atWidestLimit);
    });

    it('ignores the end of a drag of the handle that is not being dragged', () => {
        expect(updateApplicationState(measured, { type: 'endResizeHandleDrag' })).toBe(measured);
    });
});

describe('updateApplicationState', () => {
    it('never changes the state it is given', () => {
        const state = addTreeItem(addTreeItem(INITIAL_APPLICATION_STATE, { layer: 'Schema', treeItemKind: 'folder' }, 'Box'), { layer: 'Schema', treeItemKind: 'composite' }, 'Order');
        const before = structuredClone(state);
        activateTreeItemNamed(state, 'Schema', 'Box');
        closeEntryTab(state, getEntryIdByName(state, 'Schema', 'Order'));
        applyActions(state,
            { type: 'startTreeItemDrag', layer: 'Schema', treeItemId: getTreeItemIdByName(state, 'Schema', 'Order') },
            { type: 'dropDraggedTreeItemIntoFolder', layer: 'Schema', destinationFolderId: getFolderIdByName(state, 'Schema', 'Box') });
        expect(state).toEqual(before);
    });
});
