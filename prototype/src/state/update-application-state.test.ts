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
 * The helpers below make that readable. Each stands for one thing a user does (`addItem`, `clickLayerTab`,
 * `pressNavigationKeyOnEntryTab`, ...) or one thing a test looks at (`getVisibleItemNames`,
 * `getHighlightedItemName`, ...). Items are referred to by their NAME: ids are an implementation detail
 * (`item-1`, `item-2`, ...) that would make the tests hard to read.
 */
import { describe, expect, it } from 'vitest';
import type { ItemKind } from '../domain/item-kinds';
import {
    addOrReplaceItem, getItemById, getVisibleItemsFromTopToBottom, isFolder, ROOT_OF_TREE, type SaveState,
} from '../domain/item-tree';
import type { Layer } from '../domain/layers';
import type { Action, NavigationPanelWidthChange, TabNavigationDirection, TreeNavigationDirection } from './actions';
import { INITIAL_APPLICATION_STATE, POINTER_OUTSIDE_TREE, type ApplicationState } from './application-state';
import {
    getAddItemButtonId, getEntryTabId, getLayerTabId, getNewItemNameInputId, getTreeItemElementId,
    NO_ENTRY_OPEN_MESSAGE_ID,
} from './page-element-ids';
import {
    getDropTargetFolderId, getIdOfClosedFolderUnderDraggedItem, getIdOfTreeItemReachableWithTabKey, getOpenEntries,
    getRefusedDropToShow, NO_DROP_TARGET,
} from './state-selectors';
import { updateApplicationState } from './update-application-state';
import {
    MINIMUM_PANEL_WIDTH_IN_PIXELS, NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS,
} from './updates/panel-resize-updates';

// ---------------------------------------------------------------------------------------------------------------------
// Helpers. The tests do what a user does, one action at a time, and look at the state the way a user
// looks at the page: by the NAMES of the items, not by their ids.
// ---------------------------------------------------------------------------------------------------------------------

/** The state after all these actions have happened, one after the other. */
function applyActions(state: ApplicationState, ...actions: Action[]): ApplicationState {
    return actions.reduce(updateApplicationState, state);
}

/** Adds an item the way a user does: a "+" button, then a name and Enter. It goes where the current item says. */
function addItem(state: ApplicationState, layer: Layer, itemKind: ItemKind, name: string): ApplicationState {
    return applyActions(state,
        { type: 'addItemButtonPressed', layer, itemKind },
        { type: 'newItemNameSubmitted', layer, name });
}

function getItemIdByName(state: ApplicationState, layer: Layer, name: string): string {
    const item = Object.values(state.treeByLayer[layer].itemsById).find(itemFound => itemFound.name === name);
    if (!item) {
        throw new Error(`No item named "${name}" in ${layer}`);
    }
    return item.id;
}

function getItemByName(state: ApplicationState, layer: Layer, name: string) {
    return getItemById(state.treeByLayer[layer].itemsById, getItemIdByName(state, layer, name));
}

/** The keyboard focus arrives on the item with this name. */
function focusItemNamed(state: ApplicationState, layer: Layer, name: string): ApplicationState {
    return updateApplicationState(state, { type: 'treeItemFocused', layer, itemId: getItemIdByName(state, layer, name) });
}

/** The user clicks the item with this name (or presses Enter or Space on it). */
function activateItemNamed(state: ApplicationState, layer: Layer, name: string): ApplicationState {
    return updateApplicationState(state, { type: 'treeItemActivated', layer, itemId: getItemIdByName(state, layer, name) });
}

function clickEmptySpaceOfTree(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'treeEmptySpaceClicked', layer });
}

/** Saving doesn't exist yet, so the tests that need a saved or modified entry write it into the state. */
function setSaveStateOfEntryNamed(state: ApplicationState, layer: Layer, name: string, saveState: SaveState): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const entry = getItemByName(state, layer, name);
    if (isFolder(entry)) {
        throw new Error('Folders have nothing to save');
    }
    const itemsById = addOrReplaceItem(treeState.itemsById, { ...entry, saveState });
    return { ...state, treeByLayer: { ...state.treeByLayer, [layer]: { ...treeState, itemsById } } };
}

/** The names the user sees in the tree, from top to bottom. */
function getVisibleItemNames(state: ApplicationState, layer: Layer = 'Schema'): string[] {
    return getVisibleItemsFromTopToBottom(state.treeByLayer[layer].itemsById).map(item => item.name);
}

function getItemNameById(state: ApplicationState, layer: Layer, itemId: string | null): string | null {
    return itemId === null ? null : getItemById(state.treeByLayer[layer].itemsById, itemId).name;
}

/** The name of the folder that the item is directly in; null for an item directly in the root of the tree. */
function getNameOfFolderContainingItemNamed(state: ApplicationState, layer: Layer, name: string): string | null {
    return getItemNameById(state, layer, getItemByName(state, layer, name).parentFolderId);
}

function getHighlightedItemName(state: ApplicationState, layer: Layer): string | null {
    return getItemNameById(state, layer, state.treeByLayer[layer].highlightedItemId);
}

function getCurrentItemName(state: ApplicationState, layer: Layer): string | null {
    return getItemNameById(state, layer, state.treeByLayer[layer].currentItemId);
}

/** The names of the entries that have a tab, in the order of the tabs. */
function getOpenTabNames(state: ApplicationState): string[] {
    return getOpenEntries(state).map(entry => entry.name);
}

function getSelectedTabName(state: ApplicationState): string | null {
    return getOpenEntries(state).find(entry => entry.id === state.selectedEntryId)?.name ?? null;
}

// Each of the functions below is one thing the user does. They only build the action and apply it.

function clickLayerTab(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'layerTabSelected', layer });
}

function pressNavigationKeyOnLayerTab(state: ApplicationState, direction: TabNavigationDirection): ApplicationState {
    return updateApplicationState(state, { type: 'layerTabNavigationKeyPressed', direction });
}

function pressAddItemButton(state: ApplicationState, layer: Layer, itemKind: ItemKind): ApplicationState {
    return updateApplicationState(state, { type: 'addItemButtonPressed', layer, itemKind });
}

function editNewItemName(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'newItemNameEdited', layer });
}

/** The user presses Enter in the name input, with this text in it. */
function submitNewItemName(state: ApplicationState, layer: Layer, name: string): ApplicationState {
    return updateApplicationState(state, { type: 'newItemNameSubmitted', layer, name });
}

function cancelNamingWithEscapeKey(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'newItemNamingCancelled', layer, returnFocusToAddItemButton: true });
}

/** The user clicks or tabs out of the name input. */
function cancelNamingByLeavingNameInput(state: ApplicationState, layer: Layer): ApplicationState {
    return updateApplicationState(state, { type: 'newItemNamingCancelled', layer, returnFocusToAddItemButton: false });
}

function clickEntryTab(state: ApplicationState, entryId: string): ApplicationState {
    return updateApplicationState(state, { type: 'entryTabSelected', entryId });
}

function closeEntryTab(state: ApplicationState, entryId: string): ApplicationState {
    return updateApplicationState(state, { type: 'entryTabClosed', entryId });
}

function pressNavigationKeyOnEntryTab(
    state: ApplicationState,
    fromEntryId: string,
    direction: TabNavigationDirection,
): ApplicationState {
    return updateApplicationState(state, { type: 'entryTabNavigationKeyPressed', fromEntryId, direction });
}

/** The panel width measuring service reports these widths, in pixels. */
function measurePanelWidths(state: ApplicationState, navigationPanelWidth: number, bothPanelsWidth: number): ApplicationState {
    return updateApplicationState(state, { type: 'panelWidthsMeasured', navigationPanelWidth, bothPanelsWidth });
}

function startDraggingResizeHandle(state: ApplicationState, pointerX: number): ApplicationState {
    return updateApplicationState(state, { type: 'resizeHandleDragStarted', pointerX });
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

describe('naming a new item', () => {
    const naming = pressAddItemButton(INITIAL_APPLICATION_STATE, 'Schema', 'composite');

    it('refuses a kind the layer does not have', () => {
        expect(() => pressAddItemButton(INITIAL_APPLICATION_STATE, 'Data', 'composite'))
            .toThrow('The Data tree cannot contain items of kind "composite".');
    });

    it('shows the name input and focuses it, adding nothing yet', () => {
        expect(naming.treeByLayer.Schema.newItemBeingNamed)
            .toEqual({ itemKind: 'composite', parentFolderId: ROOT_OF_TREE, errorMessage: null });
        expect(naming.focusRequest).toEqual({ elementId: getNewItemNameInputId('Schema') });
        expect(getVisibleItemNames(naming)).toEqual([]);
        expect(naming.treeByLayer.Data.newItemBeingNamed).toBeNull();
    });

    it('adds the item under its trimmed name, and removes the input', () => {
        const state = submitNewItemName(naming, 'Schema', '  Order  ');
        expect(getVisibleItemNames(state)).toEqual(['Order']);
        expect(state.treeByLayer.Schema.newItemBeingNamed).toBeNull();
    });

    it('returns the focus to the button, so the next item can be added right away', () => {
        const state = submitNewItemName(naming, 'Schema', 'Order');
        expect(state.focusRequest).toEqual({ elementId: getAddItemButtonId('Schema', 'composite') });
    });

    it('refuses an empty name and keeps the input, with the focus still in it', () => {
        const state = submitNewItemName(naming, 'Schema', '   ');
        expect(state.treeByLayer.Schema.newItemBeingNamed?.errorMessage).toBe('Enter a name.');
        expect(getVisibleItemNames(state)).toEqual([]);
        expect(state.focusRequest).toBe(naming.focusRequest);
    });

    it('refuses a name already used in the folder, by an item of any kind', () => {
        const state = applyActions(addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Order'),
            { type: 'addItemButtonPressed', layer: 'Schema', itemKind: 'composite' },
            { type: 'newItemNameSubmitted', layer: 'Schema', name: 'order' });
        expect(state.treeByLayer.Schema.newItemBeingNamed?.errorMessage).toBe('"order" already exists in this folder.');
        expect(getVisibleItemNames(state)).toEqual(['Order']);
    });

    it('clears the error as soon as the user types', () => {
        const refused = submitNewItemName(naming, 'Schema', '');
        const state = editNewItemName(refused, 'Schema');
        expect(state.treeByLayer.Schema.newItemBeingNamed)
            .toEqual({ itemKind: 'composite', parentFolderId: ROOT_OF_TREE, errorMessage: null });
    });

    it('changes nothing when the user types and there is no error', () => {
        expect(editNewItemName(naming, 'Schema')).toBe(naming);
    });

    it('is given up on Escape, which returns the focus to the button', () => {
        const state = cancelNamingWithEscapeKey(naming, 'Schema');
        expect(state.treeByLayer.Schema.newItemBeingNamed).toBeNull();
        expect(state.focusRequest).toEqual({ elementId: getAddItemButtonId('Schema', 'composite') });
    });

    it('is given up on a click elsewhere, which leaves the focus where the click put it', () => {
        const state = cancelNamingByLeavingNameInput(naming, 'Schema');
        expect(state.treeByLayer.Schema.newItemBeingNamed).toBeNull();
        expect(state.focusRequest).toBe(naming.focusRequest);
    });

    it('ignores a cancel or a name that arrives when nothing is being named', () => {
        expect(cancelNamingWithEscapeKey(INITIAL_APPLICATION_STATE, 'Schema')).toBe(INITIAL_APPLICATION_STATE);
        expect(submitNewItemName(INITIAL_APPLICATION_STATE, 'Schema', 'Order')).toBe(INITIAL_APPLICATION_STATE);
    });

    it('switches kind when another "+" button is pressed', () => {
        const state = pressAddItemButton(naming, 'Schema', 'folder');
        expect(state.treeByLayer.Schema.newItemBeingNamed?.itemKind).toBe('folder');
    });

    it('gives every item an id of its own, across both layers', () => {
        let state = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'composite', 'A');
        state = addItem(state, 'Data', 'chart', 'A');
        state = addItem(state, 'Schema', 'folder', 'B');
        const itemIds = [
            getItemIdByName(state, 'Schema', 'A'),
            getItemIdByName(state, 'Data', 'A'),
            getItemIdByName(state, 'Schema', 'B'),
        ];
        expect(new Set(itemIds).size).toBe(3);
    });
});

describe('a new entry', () => {
    const state = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'composite', 'Order');

    it('starts unsaved', () => {
        expect(getItemByName(state, 'Schema', 'Order')).toMatchObject({ saveState: 'new' });
    });

    it('opens in a tab, which is selected, and is highlighted in its tree', () => {
        expect(getOpenTabNames(state)).toEqual(['Order']);
        expect(getSelectedTabName(state)).toBe('Order');
        expect(getHighlightedItemName(state, 'Schema')).toBe('Order');
    });

    it('gets its own tab next to the others, and the newest is selected', () => {
        const two = addItem(state, 'Data', 'chart', 'Sales');
        expect(getOpenTabNames(two)).toEqual(['Order', 'Sales']);
        expect(getSelectedTabName(two)).toBe('Sales');
    });
});

describe('a new folder', () => {
    const state = addItem(addItem(INITIAL_APPLICATION_STATE, 'Schema', 'composite', 'Order'), 'Schema', 'folder', 'Sales');

    it('starts closed, and opens no tab', () => {
        expect(getItemByName(state, 'Schema', 'Sales')).toMatchObject({ kind: 'folder', isExpanded: false });
        expect(getOpenTabNames(state)).toEqual(['Order']);
    });

    it('leaves the highlight and the selected tab where they were', () => {
        expect(getHighlightedItemName(state, 'Schema')).toBe('Order');
        expect(getSelectedTabName(state)).toBe('Order');
    });
});

describe('which folder a new item goes into', () => {
    const withFolder = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Sales');

    it('is the root of the tree while the user has focused nothing', () => {
        const state = addItem(withFolder, 'Schema', 'composite', 'Order');
        expect(getNameOfFolderContainingItemNamed(state, 'Schema', 'Order')).toBeNull();
    });

    it('is the focused folder, which opens to show the input', () => {
        const naming = pressAddItemButton(focusItemNamed(withFolder, 'Schema', 'Sales'), 'Schema', 'composite');
        expect(naming.treeByLayer.Schema.newItemBeingNamed?.parentFolderId).toBe(getItemIdByName(naming, 'Schema', 'Sales'));
        expect(getItemByName(naming, 'Schema', 'Sales')).toMatchObject({ isExpanded: true });
    });

    it('is the folder of the focused entry', () => {
        let state = addItem(focusItemNamed(withFolder, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
        state = addItem(focusItemNamed(state, 'Schema', 'Order'), 'Schema', 'enumeration', 'Status');
        expect(getNameOfFolderContainingItemNamed(state, 'Schema', 'Status')).toBe('Sales');
    });

    it('stays the same for several items in a row', () => {
        let state = addItem(focusItemNamed(withFolder, 'Schema', 'Sales'), 'Schema', 'composite', 'First');
        state = addItem(state, 'Schema', 'composite', 'Second');
        expect(getVisibleItemNames(state)).toEqual(['Sales', 'First', 'Second']);
    });

    it('is the root again after a click on empty space, which also clears the highlight', () => {
        const state = clickEmptySpaceOfTree(activateItemNamed(withFolder, 'Schema', 'Sales'), 'Schema');
        expect(getHighlightedItemName(state, 'Schema')).toBeNull();
        expect(getNameOfFolderContainingItemNamed(addItem(state, 'Schema', 'composite', 'Order'), 'Schema', 'Order')).toBeNull();
    });

    it('is decided by each layer for itself', () => {
        const state = addItem(focusItemNamed(withFolder, 'Schema', 'Sales'), 'Data', 'chart', 'Revenue');
        expect(getNameOfFolderContainingItemNamed(state, 'Data', 'Revenue')).toBeNull();
    });
});

describe('the current item of a tree', () => {
    // Box (open)
    // ├─ Inner (closed)
    // └─ Item
    // Alpha
    // Beta
    let tree = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Box');
    tree = addItem(focusItemNamed(tree, 'Schema', 'Box'), 'Schema', 'folder', 'Inner');
    tree = addItem(tree, 'Schema', 'composite', 'Item');
    tree = clickEmptySpaceOfTree(tree, 'Schema');
    tree = addItem(addItem(tree, 'Schema', 'composite', 'Alpha'), 'Schema', 'composite', 'Beta');

    const pressTreeNavigationKey = (state: ApplicationState, fromItemName: string, direction: TreeNavigationDirection) =>
        updateApplicationState(state, {
            type: 'treeNavigationKeyPressed',
            layer: 'Schema',
            fromItemId: getItemIdByName(state, 'Schema', fromItemName),
            direction,
        });

    it('is the one item that the Tab key stops on', () => {
        const getTabStopName = (state: ApplicationState) =>
            getItemNameById(state, 'Schema', getIdOfTreeItemReachableWithTabKey(state.treeByLayer.Schema) ?? null);
        expect(getTabStopName(focusItemNamed(tree, 'Schema', 'Alpha'))).toBe('Alpha');
        // With no current item, or one that is hidden in a closed folder, the stop is the first item shown
        expect(getTabStopName(clickEmptySpaceOfTree(tree, 'Schema'))).toBe('Box');
        const currentItemHidden = pressTreeNavigationKey(focusItemNamed(tree, 'Schema', 'Item'), 'Box', 'out-of-folder'); // closes Box
        expect(getCurrentItemName(currentItemHidden, 'Schema')).toBe('Item');
        expect(getTabStopName(currentItemHidden)).toBe('Box');
        expect(getTabStopName(INITIAL_APPLICATION_STATE)).toBeNull(); // an empty tree has no item to stop on
    });

    it('follows the focus, however it got there', () => {
        expect(getCurrentItemName(focusItemNamed(tree, 'Schema', 'Alpha'), 'Schema')).toBe('Alpha');
    });

    it('changes nothing when the focused item already has it', () => {
        const state = focusItemNamed(tree, 'Schema', 'Alpha');
        expect(focusItemNamed(state, 'Schema', 'Alpha')).toBe(state);
    });

    it('moves down and up through what is shown, taking the focus along', () => {
        expect(getVisibleItemNames(tree)).toEqual(['Box', 'Inner', 'Item', 'Alpha', 'Beta']);
        const down = pressTreeNavigationKey(tree, 'Item', 'next');
        expect(getCurrentItemName(down, 'Schema')).toBe('Alpha');
        expect(down.focusRequest).toEqual({ elementId: getTreeItemElementId(getItemIdByName(tree, 'Schema', 'Alpha')) });
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Item', 'previous'), 'Schema')).toBe('Inner');
    });

    it('stays put above the first item and below the last', () => {
        expect(pressTreeNavigationKey(tree, 'Box', 'previous')).toBe(tree);
        expect(pressTreeNavigationKey(tree, 'Beta', 'next')).toBe(tree);
    });

    it('jumps to the first and the last item', () => {
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Item', 'first'), 'Schema')).toBe('Box');
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Item', 'last'), 'Schema')).toBe('Beta');
    });

    it('"into-folder" opens a closed folder, and stays on it', () => {
        const state = pressTreeNavigationKey(tree, 'Inner', 'into-folder');
        expect(getItemByName(state, 'Schema', 'Inner')).toMatchObject({ isExpanded: true });
        expect(state.focusRequest).toBe(tree.focusRequest);
    });

    it('"into-folder" on an open folder goes to its first item', () => {
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Box', 'into-folder'), 'Schema')).toBe('Inner');
    });

    it('"into-folder" on an open folder with nothing in it, or on an entry, does nothing', () => {
        const open = pressTreeNavigationKey(tree, 'Inner', 'into-folder');
        expect(pressTreeNavigationKey(open, 'Inner', 'into-folder')).toBe(open);
        expect(pressTreeNavigationKey(tree, 'Alpha', 'into-folder')).toBe(tree);
    });

    it('"out-of-folder" closes an open folder', () => {
        expect(getVisibleItemNames(pressTreeNavigationKey(tree, 'Box', 'out-of-folder'))).toEqual(['Box', 'Alpha', 'Beta']);
    });

    it('"out-of-folder" on anything else goes to the folder it is in', () => {
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Item', 'out-of-folder'), 'Schema')).toBe('Box');
        expect(getCurrentItemName(pressTreeNavigationKey(tree, 'Inner', 'out-of-folder'), 'Schema')).toBe('Box');
    });

    it('"out-of-folder" on an item directly in the root of the tree does nothing', () => {
        expect(pressTreeNavigationKey(tree, 'Alpha', 'out-of-folder')).toBe(tree);
    });

    it('opens no tab and highlights nothing on its way', () => {
        const state = pressTreeNavigationKey(tree, 'Beta', 'previous');
        expect(getSelectedTabName(state)).toBe('Beta');
        expect(getHighlightedItemName(state, 'Schema')).toBe('Beta');
    });
});

describe('activating an item (a click, Enter or Space)', () => {
    let tree = addItem(addItem(INITIAL_APPLICATION_STATE, 'Schema', 'composite', 'Order'), 'Schema', 'enumeration', 'Status');
    tree = addItem(tree, 'Schema', 'folder', 'Box');

    it('highlights it, and only it', () => {
        expect(getHighlightedItemName(tree, 'Schema')).toBe('Status');
        expect(getHighlightedItemName(activateItemNamed(tree, 'Schema', 'Order'), 'Schema')).toBe('Order');
    });

    it('gives it the cursor and the focus', () => {
        const state = activateItemNamed(tree, 'Schema', 'Order');
        expect(getCurrentItemName(state, 'Schema')).toBe('Order');
        expect(state.focusRequest).toEqual({ elementId: getTreeItemElementId(getItemIdByName(tree, 'Schema', 'Order')) });
    });

    it('selects the tab of an entry that is open, and never gives it a second tab', () => {
        const state = activateItemNamed(activateItemNamed(tree, 'Schema', 'Order'), 'Schema', 'Order');
        expect(getSelectedTabName(state)).toBe('Order');
        expect(getOpenTabNames(state)).toEqual(['Order', 'Status']);
    });

    it('opens a tab for an entry that has none', () => {
        const saved = setSaveStateOfEntryNamed(tree, 'Schema', 'Order', 'saved'); // or closing its tab would remove it
        const closed = closeEntryTab(saved, getItemIdByName(saved, 'Schema', 'Order'));
        expect(getOpenTabNames(closed)).toEqual(['Status']);

        const reopened = activateItemNamed(closed, 'Schema', 'Order');
        expect(getOpenTabNames(reopened)).toEqual(['Status', 'Order']);
        expect(getSelectedTabName(reopened)).toBe('Order');
    });

    it('toggles a folder, which opens no tab and leaves the selected tab alone', () => {
        const open = activateItemNamed(tree, 'Schema', 'Box');
        expect(getItemByName(open, 'Schema', 'Box')).toMatchObject({ isExpanded: true });
        expect(getHighlightedItemName(open, 'Schema')).toBe('Box');
        expect(getSelectedTabName(open)).toBe('Status');
        expect(getOpenTabNames(open)).toEqual(['Order', 'Status']);
        expect(getItemByName(activateItemNamed(open, 'Schema', 'Box'), 'Schema', 'Box')).toMatchObject({ isExpanded: false });
    });
});

describe('entry tabs', () => {
    // Schema: Sales (open folder) with Order in it, and Status.   Data: Revenue.   Tabs: Order, Status, Revenue
    let state = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Sales');
    state = addItem(focusItemNamed(state, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
    state = addItem(clickEmptySpaceOfTree(state, 'Schema'), 'Schema', 'enumeration', 'Status');
    state = addItem(state, 'Data', 'chart', 'Revenue');
    const order = getItemIdByName(state, 'Schema', 'Order');
    const status = getItemIdByName(state, 'Schema', 'Status');
    const revenue = getItemIdByName(state, 'Data', 'Revenue');

    it("highlight the selected tab's entry in its tree, and nothing in the other tree", () => {
        expect(getHighlightedItemName(state, 'Data')).toBe('Revenue');
        expect(getHighlightedItemName(state, 'Schema')).toBeNull();
        const selected = clickEntryTab(state, status);
        expect(getHighlightedItemName(selected, 'Schema')).toBe('Status');
        expect(getHighlightedItemName(selected, 'Data')).toBeNull();
    });

    it("open the folders around the selected tab's entry, so that it can be seen", () => {
        const hidden = activateItemNamed(state, 'Schema', 'Sales'); // closes Sales
        expect(getVisibleItemNames(hidden)).toEqual(['Sales', 'Status']);
        expect(getVisibleItemNames(clickEntryTab(hidden, order))).toEqual(['Sales', 'Order', 'Status']);
    });

    it('do not move the focus when a tab is clicked', () => {
        expect(clickEntryTab(state, order).focusRequest).toBe(state.focusRequest);
    });

    it('move with the keys, wrapping around, and take the focus along', () => {
        const next = pressNavigationKeyOnEntryTab(state, revenue, 'next');
        expect(getSelectedTabName(next)).toBe('Order');
        expect(next.focusRequest).toEqual({ elementId: getEntryTabId(order) });
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, order, 'previous'))).toBe('Revenue');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, status, 'first'))).toBe('Order');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, status, 'last'))).toBe('Revenue');
        expect(getSelectedTabName(pressNavigationKeyOnEntryTab(state, status, 'previous'))).toBe('Order');
    });
});

describe('closing a tab', () => {
    // Sales (open folder) with Order, Status and Total in it, each with a tab; Total's is selected
    let state = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Sales');
    state = addItem(focusItemNamed(state, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
    state = addItem(state, 'Schema', 'enumeration', 'Status');
    state = addItem(state, 'Schema', 'composite', 'Total');
    // The ids are looked up in `state`, the starting point of every test below: an entry keeps its id for life
    const closeTabOfEntryNamed = (stateBefore: ApplicationState, name: string) =>
        closeEntryTab(stateBefore, getItemIdByName(state, 'Schema', name));
    const selectTabOfEntryNamed = (stateBefore: ApplicationState, name: string) =>
        clickEntryTab(stateBefore, getItemIdByName(state, 'Schema', name));

    it('removes the tab, and an entry that was never saved with it', () => {
        const closed = closeTabOfEntryNamed(state, 'Status');
        expect(getOpenTabNames(closed)).toEqual(['Order', 'Total']);
        expect(getVisibleItemNames(closed)).toEqual(['Sales', 'Order', 'Total']);
    });

    it('selects the tab to the right of a selected tab', () => {
        const closed = closeTabOfEntryNamed(selectTabOfEntryNamed(state, 'Status'), 'Status');
        expect(getSelectedTabName(closed)).toBe('Total');
        expect(getHighlightedItemName(closed, 'Schema')).toBe('Total');
    });

    it('selects the tab to the left when the selected tab was the last', () => {
        expect(getSelectedTabName(closeTabOfEntryNamed(state, 'Total'))).toBe('Status');
    });

    it('keeps the selection when another tab closes', () => {
        expect(getSelectedTabName(closeTabOfEntryNamed(state, 'Order'))).toBe('Total');
    });

    it('puts the focus on the selected tab', () => {
        const idOfTabOfStatus = getEntryTabId(getItemIdByName(state, 'Schema', 'Status'));
        expect(closeTabOfEntryNamed(state, 'Total').focusRequest).toEqual({ elementId: idOfTabOfStatus });
    });

    it('leaves no tab selected and nothing highlighted when the only tab closes, and focuses the message shown instead', () => {
        const closed = closeTabOfEntryNamed(closeTabOfEntryNamed(closeTabOfEntryNamed(state, 'Order'), 'Status'), 'Total');
        expect(getOpenTabNames(closed)).toEqual([]);
        expect(getSelectedTabName(closed)).toBeNull();
        expect(getHighlightedItemName(closed, 'Schema')).toBeNull();
        expect(closed.focusRequest).toEqual({ elementId: NO_ENTRY_OPEN_MESSAGE_ID });
    });

    it('keeps new items going into the folder the removed entry was in', () => {
        const closed = closeTabOfEntryNamed(focusItemNamed(state, 'Schema', 'Order'), 'Order');
        const withNewItem = addItem(closed, 'Schema', 'composite', 'Again');
        expect(getNameOfFolderContainingItemNamed(withNewItem, 'Schema', 'Again')).toBe('Sales');
    });

    it('lets the name of a removed entry be used again', () => {
        const closed = closeTabOfEntryNamed(state, 'Order');
        expect(getVisibleItemNames(addItem(closed, 'Schema', 'composite', 'Order'))).toContain('Order');
    });

    it('keeps an entry that was saved before, and drops its unsaved changes', () => {
        const closed = closeTabOfEntryNamed(setSaveStateOfEntryNamed(state, 'Schema', 'Status', 'modified'), 'Status');
        expect(getOpenTabNames(closed)).toEqual(['Order', 'Total']);
        expect(getItemByName(closed, 'Schema', 'Status')).toMatchObject({ saveState: 'saved' });
    });

    it('ignores an entry that has no tab', () => {
        const once = closeTabOfEntryNamed(state, 'Status');
        expect(closeTabOfEntryNamed(once, 'Status')).toBe(once);
    });
});

describe('drag and drop', () => {
    // Other (closed)
    // └─ deep item        (the name of the one in Outer, in another case)
    // Outer (open)
    // ├─ Inner (closed)
    // └─ Deep item
    // Root item
    let tree = addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Outer');
    tree = addItem(focusItemNamed(tree, 'Schema', 'Outer'), 'Schema', 'folder', 'Inner');
    tree = addItem(tree, 'Schema', 'composite', 'Deep item');
    tree = addItem(clickEmptySpaceOfTree(tree, 'Schema'), 'Schema', 'folder', 'Other');
    tree = addItem(focusItemNamed(tree, 'Schema', 'Other'), 'Schema', 'composite', 'deep item');
    tree = clickEmptySpaceOfTree(activateItemNamed(tree, 'Schema', 'Other'), 'Schema'); // closes Other
    tree = addItem(tree, 'Schema', 'composite', 'Root item');

    const getItemId = (itemName: string) => getItemIdByName(tree, 'Schema', itemName);
    // In these helpers a folder is given by its name; null stands for the root of the tree
    const getFolderId = (folderName: string | null) => folderName === null ? ROOT_OF_TREE : getItemId(folderName);

    // The steps of a drag, each as the action the page sends for it
    const startDraggingFrom = (state: ApplicationState, itemName: string) =>
        updateApplicationState(state, { type: 'itemDragStarted', layer: 'Schema', itemId: getItemId(itemName) });
    const startDragging = (itemName: string) => startDraggingFrom(tree, itemName);
    const dragOver = (state: ApplicationState, folderName: string | null) => updateApplicationState(state,
        { type: 'itemDraggedOverFolder', layer: 'Schema', destinationFolderId: getFolderId(folderName) });
    const restOnClosedFolder = (state: ApplicationState, folderName: string) => updateApplicationState(state,
        { type: 'itemDragRestedOnClosedFolder', layer: 'Schema', folderId: getItemId(folderName) });
    const dropOn = (state: ApplicationState, folderName: string | null) => updateApplicationState(state,
        { type: 'itemDroppedOnFolder', layer: 'Schema', destinationFolderId: getFolderId(folderName) });
    const dragOutOfTree = (state: ApplicationState) =>
        updateApplicationState(state, { type: 'itemDraggedOutOfTree', layer: 'Schema' });
    const endDrag = (state: ApplicationState, endedInsideTree: boolean) =>
        updateApplicationState(state, { type: 'itemDragEnded', layer: 'Schema', endedInsideTree });

    // What the tests look at: the Schema tree's drag, its refused drop, and the folder that is due to open
    const getItemDrag = (state: ApplicationState) => state.treeByLayer.Schema.itemDrag;
    const getRefusedDrop = (state: ApplicationState) => state.treeByLayer.Schema.refusedDrop;
    const getIdOfFolderDueToOpen = (state: ApplicationState) => getIdOfClosedFolderUnderDraggedItem(state.treeByLayer.Schema);
    const getDropTarget = (state: ApplicationState) => getDropTargetFolderId(state.treeByLayer.Schema);

    it('starts from the tree this describes', () => {
        expect(getVisibleItemNames(tree)).toEqual(['Other', 'Outer', 'Inner', 'Deep item', 'Root item']);
    });

    it('moves an item into the folder it is dropped on, at any depth', () => {
        const dropped = dropOn(startDragging('Root item'), 'Inner');
        expect(getNameOfFolderContainingItemNamed(dropped, 'Schema', 'Root item')).toBe('Inner');
    });

    it('moves an item to the root of the tree', () => {
        expect(getNameOfFolderContainingItemNamed(dropOn(startDragging('Deep item'), null), 'Schema', 'Deep item')).toBeNull();
    });

    it('moves a folder with everything in it', () => {
        const state = dropOn(startDragging('Outer'), 'Other');
        expect(getNameOfFolderContainingItemNamed(state, 'Schema', 'Outer')).toBe('Other');
        expect(getNameOfFolderContainingItemNamed(state, 'Schema', 'Inner')).toBe('Outer');
        expect(getNameOfFolderContainingItemNamed(state, 'Schema', 'Deep item')).toBe('Outer');
    });

    it('opens the folder, so the moved item can be seen, and gives the item the cursor and the focus', () => {
        const state = dropOn(startDragging('Root item'), 'Other');
        expect(getVisibleItemNames(state)).toEqual(['Other', 'deep item', 'Root item', 'Outer', 'Inner', 'Deep item']);
        expect(getCurrentItemName(state, 'Schema')).toBe('Root item');
        expect(state.focusRequest).toEqual({ elementId: getTreeItemElementId(getItemId('Root item')) });
        expect(getItemDrag(state)).toBeNull();
    });

    it('keeps the entry unsaved, its tab and its highlight: moving is not editing', () => {
        const state = dropOn(startDragging('Root item'), 'Outer');
        expect(getItemByName(state, 'Schema', 'Root item')).toMatchObject({ saveState: 'new' });
        expect(getOpenTabNames(state)).toEqual(getOpenTabNames(tree));
        expect(getHighlightedItemName(state, 'Schema')).toBe('Root item');
    });

    it('ignores a drop where the item cannot go', () => {
        const entry = startDragging('Deep item');
        expect(dropOn(entry, 'Outer')).toBe(entry); // where it already is
        expect(dropOn(entry, 'Other')).toBe(entry); // Other has an item of that name
        const folder = startDragging('Outer');
        expect(dropOn(folder, 'Inner')).toBe(folder); // into itself
    });

    it('ignores a pointer or a drop when nothing of this tree is being dragged', () => {
        expect(dropOn(tree, 'Outer')).toBe(tree);
        expect(dragOver(tree, 'Outer')).toBe(tree);
    });

    it('remembers the folder under the pointer', () => {
        expect(getItemDrag(dragOver(startDragging('Root item'), 'Inner')))
            .toEqual({ draggedItemId: getItemId('Root item'), destinationFolderIdUnderPointer: getItemId('Inner') });
        expect(getItemDrag(dragOver(startDragging('Deep item'), null))?.destinationFolderIdUnderPointer).toBe(ROOT_OF_TREE);
    });

    it('changes nothing while the pointer rests on the same folder', () => {
        const resting = dragOver(startDragging('Root item'), 'Inner');
        expect(dragOver(resting, 'Inner')).toBe(resting);
    });

    it('forgets the folder under the pointer when the pointer leaves the tree', () => {
        expect(getItemDrag(dragOutOfTree(dragOver(startDragging('Root item'), 'Inner'))))
            .toEqual({ draggedItemId: getItemId('Root item'), destinationFolderIdUnderPointer: POINTER_OUTSIDE_TREE });
    });

    it('explains a name clash under the folder that refuses the item', () => {
        expect(getRefusedDrop(dragOver(startDragging('Deep item'), 'Other')))
            .toEqual({ refusingFolderId: getItemId('Other'), explanation: '"Deep item" already exists in this folder.' });
    });

    it('says nothing for a folder that refuses for another reason', () => {
        expect(getRefusedDrop(dragOver(startDragging('Deep item'), 'Outer'))).toBeNull(); // where it already is
        expect(getRefusedDrop(dragOver(startDragging('Outer'), 'Inner'))).toBeNull(); // into itself
    });

    it('drops the explanation when the pointer moves on to a folder that takes the item', () => {
        expect(getRefusedDrop(dragOver(dragOver(startDragging('Deep item'), 'Other'), 'Inner'))).toBeNull();
    });

    it('keeps the explanation after the item is released on the folder that refuses it', () => {
        // Browsers report that the pointer left the tree just before they report the end of the drag
        const ended = endDrag(dragOutOfTree(dragOver(startDragging('Deep item'), 'Other')), true);
        expect(getItemDrag(ended)).toBeNull();
        expect(getRefusedDrop(ended)?.explanation).toBe('"Deep item" already exists in this folder.');
    });

    it('drops the explanation when the item is released outside the tree', () => {
        const releasedOutside = endDrag(dragOutOfTree(dragOver(startDragging('Deep item'), 'Other')), false);
        expect(getRefusedDrop(releasedOutside)).toBeNull();
    });

    it('drops the explanation as soon as the user does anything else', () => {
        const refused = endDrag(dragOver(startDragging('Deep item'), 'Other'), true);
        expect(getRefusedDrop(clickLayerTab(refused, 'Data'))).toBeNull();
        expect(getRefusedDrop(focusItemNamed(refused, 'Schema', 'Root item'))).toBeNull();
        expect(getRefusedDrop(startDraggingFrom(refused, 'Root item'))).toBeNull();
    });

    it('keeps the explanation through what happens without the user doing something new', () => {
        const refused = endDrag(dragOver(startDragging('Deep item'), 'Other'), true);
        // The browser laid the panels out again
        expect(getRefusedDrop(measurePanelWidths(refused, 300, 1000))).not.toBeNull();
        // A name was being typed when the drag started: the name input gives it up once the drag is over
        expect(getRefusedDrop(cancelNamingByLeavingNameInput(refused, 'Schema'))).not.toBeNull();
    });

    it('shows the explanation only while the dragged item is in the tree, and once the drag is over', () => {
        const getRefusedDropShown = (state: ApplicationState) => getRefusedDropToShow(state.treeByLayer.Schema);
        const overRefusingFolder = dragOver(startDragging('Deep item'), 'Other');
        expect(getRefusedDropShown(overRefusingFolder)).not.toBeNull();
        expect(getRefusedDropShown(dragOutOfTree(overRefusingFolder))).toBeNull();
        expect(getRefusedDropShown(dragOver(dragOutOfTree(overRefusingFolder), 'Other'))).not.toBeNull();
        expect(getRefusedDropShown(endDrag(dragOutOfTree(overRefusingFolder), true))).not.toBeNull();
        expect(getRefusedDropShown(tree)).toBeNull(); // no drag, and nothing was refused
    });

    it('ignores the end of a drag that a drop already ended', () => {
        const dropped = dropOn(startDragging('Root item'), 'Outer');
        expect(endDrag(dropped, true)).toBe(dropped);
    });

    describe('the drop target', () => {
        it('is the folder under the pointer when the item can go there, in the root of the tree too', () => {
            expect(getDropTarget(dragOver(startDragging('Root item'), 'Inner'))).toBe(getItemId('Inner'));
            expect(getDropTarget(dragOver(startDragging('Deep item'), null))).toBe(ROOT_OF_TREE);
        });

        it('is nowhere when the folder under the pointer refuses the item, for any reason', () => {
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

    describe('a closed folder under the pointer', () => {
        it('is due to open, even if it refuses the item', () => {
            expect(getIdOfFolderDueToOpen(dragOver(startDragging('Root item'), 'Inner'))).toBe(getItemId('Inner'));
            expect(getIdOfFolderDueToOpen(dragOver(startDragging('Deep item'), 'Other'))).toBe(getItemId('Other'));
        });

        it('is not due to open if it is open already, is the dragged folder, or is no folder', () => {
            expect(getIdOfFolderDueToOpen(dragOver(startDragging('Root item'), 'Outer'))).toBeNull();
            expect(getIdOfFolderDueToOpen(dragOver(startDragging('Inner'), 'Inner'))).toBeNull();
            expect(getIdOfFolderDueToOpen(dragOver(startDragging('Deep item'), null))).toBeNull();
            expect(getIdOfFolderDueToOpen(startDragging('Root item'))).toBeNull();
            expect(getIdOfFolderDueToOpen(tree)).toBeNull();
        });

        it('opens when the pointer is still on it after a moment', () => {
            const state = restOnClosedFolder(dragOver(startDragging('Root item'), 'Inner'), 'Inner');
            expect(getItemByName(state, 'Schema', 'Inner')).toMatchObject({ isExpanded: true });
        });

        it('stays closed when the pointer has moved on', () => {
            const moved = dragOver(dragOver(startDragging('Root item'), 'Inner'), 'Outer');
            expect(restOnClosedFolder(moved, 'Inner')).toBe(moved);
        });
    });
});

describe('resizing the navigation panel', () => {
    // A 1000px window where the stylesheet gave the navigation panel its default 384px
    const measured = measurePanelWidths(INITIAL_APPLICATION_STATE, 384, 1000);
    const pressKeyOnResizeHandle = (state: ApplicationState, widthChange: NavigationPanelWidthChange) =>
        updateApplicationState(state, { type: 'resizeHandleKeyPressed', widthChange });
    const dragResizeHandleTo = (state: ApplicationState, pointerX: number) =>
        updateApplicationState(state, { type: 'resizeHandleDragged', pointerX });
    const MINIMUM_WIDTH = MINIMUM_PANEL_WIDTH_IN_PIXELS;
    const KEY_STEP = NAVIGATION_PANEL_WIDTH_KEY_STEP_IN_PIXELS;

    it('leaves the width to the stylesheet until the user resizes', () => {
        expect(INITIAL_APPLICATION_STATE.requestedNavigationPanelWidth).toBeNull();
        expect(measured.requestedNavigationPanelWidth).toBeNull();
        expect(measured.measuredPanelWidths).toEqual({ navigationPanel: 384, bothPanels: 1000 });
    });

    it('changes nothing when a measure finds the same sizes', () => {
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
        const ended = updateApplicationState(dragged, { type: 'resizeHandleDragEnded' });
        expect(ended.resizeHandleDrag).toBeNull();
        expect(dragResizeHandleTo(ended, 600)).toBe(ended);
    });

    it('keeps both panels at their minimum width or more', () => {
        const started = startDraggingResizeHandle(measured, 390);
        expect(dragResizeHandleTo(started, -5000).requestedNavigationPanelWidth).toBe(MINIMUM_WIDTH);
        expect(dragResizeHandleTo(started, 5000).requestedNavigationPanelWidth).toBe(1000 - MINIMUM_WIDTH);
    });

    it('never goes below the minimum, even in a window too narrow for two panels', () => {
        const narrow = measurePanelWidths(INITIAL_APPLICATION_STATE, 160, 300);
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

    it('does nothing before the page is measured', () => {
        expect(pressKeyOnResizeHandle(INITIAL_APPLICATION_STATE, 'wider')).toBe(INITIAL_APPLICATION_STATE);
        expect(startDraggingResizeHandle(INITIAL_APPLICATION_STATE, 390)).toBe(INITIAL_APPLICATION_STATE);
    });
});

describe('update', () => {
    it('never changes the state it is given', () => {
        const state = addItem(addItem(INITIAL_APPLICATION_STATE, 'Schema', 'folder', 'Box'), 'Schema', 'composite', 'Order');
        const before = structuredClone(state);
        activateItemNamed(state, 'Schema', 'Box');
        closeEntryTab(state, getItemIdByName(state, 'Schema', 'Order'));
        applyActions(state,
            { type: 'itemDragStarted', layer: 'Schema', itemId: getItemIdByName(state, 'Schema', 'Order') },
            { type: 'itemDroppedOnFolder', layer: 'Schema', destinationFolderId: getItemIdByName(state, 'Schema', 'Box') });
        expect(state).toEqual(before);
    });
});
