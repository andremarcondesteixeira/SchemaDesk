import { describe, expect, it } from 'vitest';
import { addButtonId, entryTabId, layerTabId, nameInputId, NO_ENTRY_MESSAGE_ID } from './page-element-ids';
import type { ItemKind, Layer } from '../domain/item-kinds';
import { folderUnderDrag, INITIAL_STATE, openEntries, type AppState } from './application-state';
import { getItem, isFolder, visibleItems, withItem, type SaveState } from '../domain/item-tree';
import { MIN_PANEL_WIDTH, RESIZE_KEY_STEP, update, type Action, type CursorMove, type ResizeStep } from './update-application-state';

// ----- Helpers: the tests do what a user does, one action at a time -----

const after = (state: AppState, ...actions: Action[]) => actions.reduce(update, state);

/** Names a new item with a "+" button, as a user would; it goes where the cursor says. */
function add(state: AppState, layer: Layer, kind: ItemKind, name: string): AppState {
    return after(state, { type: 'namingStarted', layer, kind }, { type: 'nameSubmitted', layer, name });
}

function idOf(state: AppState, layer: Layer, name: string): string {
    const item = Object.values(state.trees[layer].items).find(found => found.name === name);
    if (!item) {
        throw new Error(`No item named "${name}" in ${layer}`);
    }
    return item.id;
}

const itemOf = (state: AppState, layer: Layer, name: string) => getItem(state.trees[layer].items, idOf(state, layer, name));

const focus = (state: AppState, layer: Layer, name: string) =>
    update(state, { type: 'itemFocused', layer, id: idOf(state, layer, name) });
const activate = (state: AppState, layer: Layer, name: string) =>
    update(state, { type: 'itemActivated', layer, id: idOf(state, layer, name) });
const clickEmptySpace = (state: AppState, layer: Layer) => update(state, { type: 'emptySpaceClicked', layer });

/** Saving doesn't exist yet, so the tests that need a saved or modified entry write it into the state. */
function withSaveState(state: AppState, layer: Layer, name: string, saveState: SaveState): AppState {
    const tree = state.trees[layer];
    const entry = itemOf(state, layer, name);
    if (isFolder(entry)) {
        throw new Error('Folders have nothing to save');
    }
    const items = withItem(tree.items, { ...entry, saveState });
    return { ...state, trees: { ...state.trees, [layer]: { ...tree, items } } };
}

/** The names the user sees in the tree, from top to bottom. */
const shown = (state: AppState, layer: Layer = 'Schema') => visibleItems(state.trees[layer].items).map(item => item.name);
const nameOf = (state: AppState, layer: Layer, id: string | null) => id === null ? null : getItem(state.trees[layer].items, id).name;
const folderOf = (state: AppState, layer: Layer, name: string) => nameOf(state, layer, itemOf(state, layer, name).parent);
const highlighted = (state: AppState, layer: Layer) => nameOf(state, layer, state.trees[layer].selected);
const cursor = (state: AppState, layer: Layer) => nameOf(state, layer, state.trees[layer].cursor);
const tabs = (state: AppState) => openEntries(state).map(entry => entry.name);
const selectedTab = (state: AppState) => openEntries(state).find(entry => entry.id === state.selectedEntry)?.name ?? null;

// ----- Tests -----

describe('layer tabs', () => {
    it('start on Schema', () => {
        expect(INITIAL_STATE.layer).toBe('Schema');
    });

    it('select the layer that was clicked, without moving the focus', () => {
        const state = update(INITIAL_STATE, { type: 'layerSelected', layer: 'Data' });
        expect(state.layer).toBe('Data');
        expect(state.focus).toBeNull();
    });

    it('move with the keys, wrapping around, and take the focus along', () => {
        const next = update(INITIAL_STATE, { type: 'layerTabMoved', move: 'next' });
        expect(next.layer).toBe('Data');
        expect(next.focus).toEqual({ elementId: layerTabId('Data') });
        expect(update(next, { type: 'layerTabMoved', move: 'next' }).layer).toBe('Schema');
        expect(update(INITIAL_STATE, { type: 'layerTabMoved', move: 'previous' }).layer).toBe('Data');
        expect(update(INITIAL_STATE, { type: 'layerTabMoved', move: 'last' }).layer).toBe('Data');
        expect(update(next, { type: 'layerTabMoved', move: 'first' }).layer).toBe('Schema');
    });
});

describe('naming a new item', () => {
    const naming = update(INITIAL_STATE, { type: 'namingStarted', layer: 'Schema', kind: 'composite' });

    it('refuses a kind the layer does not have', () => {
        expect(() => update(INITIAL_STATE, { type: 'namingStarted', layer: 'Data', kind: 'composite' }))
            .toThrow('The Data tree cannot contain items of kind "composite".');
    });

    it('shows the name input and focuses it, adding nothing yet', () => {
        expect(naming.trees.Schema.naming).toEqual({ kind: 'composite', folder: null, error: null });
        expect(naming.focus).toEqual({ elementId: nameInputId('Schema') });
        expect(shown(naming)).toEqual([]);
        expect(naming.trees.Data.naming).toBeNull();
    });

    it('adds the item under its trimmed name, and removes the input', () => {
        const state = update(naming, { type: 'nameSubmitted', layer: 'Schema', name: '  Order  ' });
        expect(shown(state)).toEqual(['Order']);
        expect(state.trees.Schema.naming).toBeNull();
    });

    it('returns the focus to the button, so the next item can be added right away', () => {
        const state = update(naming, { type: 'nameSubmitted', layer: 'Schema', name: 'Order' });
        expect(state.focus).toEqual({ elementId: addButtonId('Schema', 'composite') });
    });

    it('refuses an empty name and keeps the input, with the focus still in it', () => {
        const state = update(naming, { type: 'nameSubmitted', layer: 'Schema', name: '   ' });
        expect(state.trees.Schema.naming?.error).toBe('Enter a name.');
        expect(shown(state)).toEqual([]);
        expect(state.focus).toBe(naming.focus);
    });

    it('refuses a name already used in the folder, by an item of any kind', () => {
        const state = after(add(INITIAL_STATE, 'Schema', 'folder', 'Order'),
            { type: 'namingStarted', layer: 'Schema', kind: 'composite' },
            { type: 'nameSubmitted', layer: 'Schema', name: 'order' });
        expect(state.trees.Schema.naming?.error).toBe('"order" already exists in this folder.');
        expect(shown(state)).toEqual(['Order']);
    });

    it('clears the error as soon as the user types', () => {
        const refused = update(naming, { type: 'nameSubmitted', layer: 'Schema', name: '' });
        const state = update(refused, { type: 'nameEdited', layer: 'Schema' });
        expect(state.trees.Schema.naming).toEqual({ kind: 'composite', folder: null, error: null });
    });

    it('changes nothing when the user types and there is no error', () => {
        expect(update(naming, { type: 'nameEdited', layer: 'Schema' })).toBe(naming);
    });

    it('is given up on Escape, which returns the focus to the button', () => {
        const state = update(naming, { type: 'namingCancelled', layer: 'Schema', restoreFocus: true });
        expect(state.trees.Schema.naming).toBeNull();
        expect(state.focus).toEqual({ elementId: addButtonId('Schema', 'composite') });
    });

    it('is given up on a click elsewhere, which leaves the focus where the click put it', () => {
        const state = update(naming, { type: 'namingCancelled', layer: 'Schema', restoreFocus: false });
        expect(state.trees.Schema.naming).toBeNull();
        expect(state.focus).toBe(naming.focus);
    });

    it('ignores a cancel or a name that arrives when nothing is being named', () => {
        expect(update(INITIAL_STATE, { type: 'namingCancelled', layer: 'Schema', restoreFocus: true })).toBe(INITIAL_STATE);
        expect(update(INITIAL_STATE, { type: 'nameSubmitted', layer: 'Schema', name: 'Order' })).toBe(INITIAL_STATE);
    });

    it('switches kind when another "+" button is pressed', () => {
        const state = update(naming, { type: 'namingStarted', layer: 'Schema', kind: 'folder' });
        expect(state.trees.Schema.naming?.kind).toBe('folder');
    });

    it('gives every item an id of its own, across both layers', () => {
        const state = add(add(add(INITIAL_STATE, 'Schema', 'composite', 'A'), 'Data', 'chart', 'A'), 'Schema', 'folder', 'B');
        const ids = [idOf(state, 'Schema', 'A'), idOf(state, 'Data', 'A'), idOf(state, 'Schema', 'B')];
        expect(new Set(ids).size).toBe(3);
    });
});

describe('a new entry', () => {
    const state = add(INITIAL_STATE, 'Schema', 'composite', 'Order');

    it('starts unsaved', () => {
        expect(itemOf(state, 'Schema', 'Order')).toMatchObject({ saveState: 'new' });
    });

    it('opens in a tab, which is selected, and is highlighted in its tree', () => {
        expect(tabs(state)).toEqual(['Order']);
        expect(selectedTab(state)).toBe('Order');
        expect(highlighted(state, 'Schema')).toBe('Order');
    });

    it('gets its own tab next to the others, and the newest is selected', () => {
        const two = add(state, 'Data', 'chart', 'Sales');
        expect(tabs(two)).toEqual(['Order', 'Sales']);
        expect(selectedTab(two)).toBe('Sales');
    });
});

describe('a new folder', () => {
    const state = add(add(INITIAL_STATE, 'Schema', 'composite', 'Order'), 'Schema', 'folder', 'Sales');

    it('starts closed, and opens no tab', () => {
        expect(itemOf(state, 'Schema', 'Sales')).toMatchObject({ kind: 'folder', expanded: false });
        expect(tabs(state)).toEqual(['Order']);
    });

    it('leaves the highlight and the selected tab where they were', () => {
        expect(highlighted(state, 'Schema')).toBe('Order');
        expect(selectedTab(state)).toBe('Order');
    });
});

describe('which folder a new item goes into', () => {
    const withFolder = add(INITIAL_STATE, 'Schema', 'folder', 'Sales');

    it('is the top of the tree while the user has focused nothing', () => {
        expect(folderOf(add(withFolder, 'Schema', 'composite', 'Order'), 'Schema', 'Order')).toBeNull();
    });

    it('is the focused folder, which opens to show the input', () => {
        const naming = after(focus(withFolder, 'Schema', 'Sales'), { type: 'namingStarted', layer: 'Schema', kind: 'composite' });
        expect(naming.trees.Schema.naming?.folder).toBe(idOf(naming, 'Schema', 'Sales'));
        expect(itemOf(naming, 'Schema', 'Sales')).toMatchObject({ expanded: true });
    });

    it('is the folder of the focused entry', () => {
        let state = add(focus(withFolder, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
        state = add(focus(state, 'Schema', 'Order'), 'Schema', 'enumeration', 'Status');
        expect(folderOf(state, 'Schema', 'Status')).toBe('Sales');
    });

    it('stays the same for several items in a row', () => {
        let state = add(focus(withFolder, 'Schema', 'Sales'), 'Schema', 'composite', 'First');
        state = add(state, 'Schema', 'composite', 'Second');
        expect(shown(state)).toEqual(['Sales', 'First', 'Second']);
    });

    it('is the top again after a click on empty space, which also clears the highlight', () => {
        const state = clickEmptySpace(activate(withFolder, 'Schema', 'Sales'), 'Schema');
        expect(highlighted(state, 'Schema')).toBeNull();
        expect(folderOf(add(state, 'Schema', 'composite', 'Order'), 'Schema', 'Order')).toBeNull();
    });

    it('is decided by each layer for itself', () => {
        const state = add(focus(withFolder, 'Schema', 'Sales'), 'Data', 'chart', 'Revenue');
        expect(folderOf(state, 'Data', 'Revenue')).toBeNull();
    });
});

describe('the cursor', () => {
    // Box (open)
    // ├─ Inner (closed)
    // └─ Item
    // Alpha
    // Beta
    let tree = add(INITIAL_STATE, 'Schema', 'folder', 'Box');
    tree = add(focus(tree, 'Schema', 'Box'), 'Schema', 'folder', 'Inner');
    tree = add(tree, 'Schema', 'composite', 'Item');
    tree = clickEmptySpace(tree, 'Schema');
    tree = add(add(tree, 'Schema', 'composite', 'Alpha'), 'Schema', 'composite', 'Beta');

    const move = (state: AppState, from: string, direction: CursorMove) =>
        update(state, { type: 'cursorMoved', layer: 'Schema', from: idOf(state, 'Schema', from), move: direction });

    it('follows the focus, however it got there', () => {
        expect(cursor(focus(tree, 'Schema', 'Alpha'), 'Schema')).toBe('Alpha');
    });

    it('changes nothing when the focused item already has it', () => {
        const state = focus(tree, 'Schema', 'Alpha');
        expect(focus(state, 'Schema', 'Alpha')).toBe(state);
    });

    it('moves down and up through what is shown, taking the focus along', () => {
        expect(shown(tree)).toEqual(['Box', 'Inner', 'Item', 'Alpha', 'Beta']);
        const down = move(tree, 'Item', 'next');
        expect(cursor(down, 'Schema')).toBe('Alpha');
        expect(down.focus).toEqual({ elementId: idOf(tree, 'Schema', 'Alpha') });
        expect(cursor(move(tree, 'Item', 'previous'), 'Schema')).toBe('Inner');
    });

    it('stays put above the first item and below the last', () => {
        expect(move(tree, 'Box', 'previous')).toBe(tree);
        expect(move(tree, 'Beta', 'next')).toBe(tree);
    });

    it('jumps to the first and the last item', () => {
        expect(cursor(move(tree, 'Item', 'first'), 'Schema')).toBe('Box');
        expect(cursor(move(tree, 'Item', 'last'), 'Schema')).toBe('Beta');
    });

    it('"in" opens a closed folder, and stays on it', () => {
        const state = move(tree, 'Inner', 'in');
        expect(itemOf(state, 'Schema', 'Inner')).toMatchObject({ expanded: true });
        expect(state.focus).toBe(tree.focus);
    });

    it('"in" on an open folder goes to its first item', () => {
        expect(cursor(move(tree, 'Box', 'in'), 'Schema')).toBe('Inner');
    });

    it('"in" on an open folder with nothing in it, or on an entry, does nothing', () => {
        const open = move(tree, 'Inner', 'in');
        expect(move(open, 'Inner', 'in')).toBe(open);
        expect(move(tree, 'Alpha', 'in')).toBe(tree);
    });

    it('"out" closes an open folder', () => {
        expect(shown(move(tree, 'Box', 'out'))).toEqual(['Box', 'Alpha', 'Beta']);
    });

    it('"out" on anything else goes to the folder it is in', () => {
        expect(cursor(move(tree, 'Item', 'out'), 'Schema')).toBe('Box');
        expect(cursor(move(tree, 'Inner', 'out'), 'Schema')).toBe('Box');
    });

    it('"out" at the top of the tree does nothing', () => {
        expect(move(tree, 'Alpha', 'out')).toBe(tree);
    });

    it('opens no tab and highlights nothing on its way', () => {
        const state = move(tree, 'Beta', 'previous');
        expect(selectedTab(state)).toBe('Beta');
        expect(highlighted(state, 'Schema')).toBe('Beta');
    });
});

describe('activating an item (a click, Enter or Space)', () => {
    let tree = add(add(INITIAL_STATE, 'Schema', 'composite', 'Order'), 'Schema', 'enumeration', 'Status');
    tree = add(tree, 'Schema', 'folder', 'Box');

    it('highlights it, and only it', () => {
        expect(highlighted(tree, 'Schema')).toBe('Status');
        expect(highlighted(activate(tree, 'Schema', 'Order'), 'Schema')).toBe('Order');
    });

    it('gives it the cursor and the focus', () => {
        const state = activate(tree, 'Schema', 'Order');
        expect(cursor(state, 'Schema')).toBe('Order');
        expect(state.focus).toEqual({ elementId: idOf(tree, 'Schema', 'Order') });
    });

    it('selects the tab of an entry that is open, and never gives it a second tab', () => {
        const state = activate(activate(tree, 'Schema', 'Order'), 'Schema', 'Order');
        expect(selectedTab(state)).toBe('Order');
        expect(tabs(state)).toEqual(['Order', 'Status']);
    });

    it('opens a tab for an entry that has none', () => {
        const saved = withSaveState(tree, 'Schema', 'Order', 'saved'); // or closing its tab would remove it
        const closed = update(saved, { type: 'tabClosed', id: idOf(saved, 'Schema', 'Order') });
        expect(tabs(closed)).toEqual(['Status']);

        const reopened = activate(closed, 'Schema', 'Order');
        expect(tabs(reopened)).toEqual(['Status', 'Order']);
        expect(selectedTab(reopened)).toBe('Order');
    });

    it('toggles a folder, which opens no tab and leaves the selected tab alone', () => {
        const open = activate(tree, 'Schema', 'Box');
        expect(itemOf(open, 'Schema', 'Box')).toMatchObject({ expanded: true });
        expect(highlighted(open, 'Schema')).toBe('Box');
        expect(selectedTab(open)).toBe('Status');
        expect(tabs(open)).toEqual(['Order', 'Status']);
        expect(itemOf(activate(open, 'Schema', 'Box'), 'Schema', 'Box')).toMatchObject({ expanded: false });
    });
});

describe('entry tabs', () => {
    // Schema: Sales (open folder) with Order in it, and Status.   Data: Revenue.   Tabs: Order, Status, Revenue
    let state = add(INITIAL_STATE, 'Schema', 'folder', 'Sales');
    state = add(focus(state, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
    state = add(clickEmptySpace(state, 'Schema'), 'Schema', 'enumeration', 'Status');
    state = add(state, 'Data', 'chart', 'Revenue');
    const order = idOf(state, 'Schema', 'Order');
    const status = idOf(state, 'Schema', 'Status');
    const revenue = idOf(state, 'Data', 'Revenue');

    it("highlight the selected tab's entry in its tree, and nothing in the other tree", () => {
        expect(highlighted(state, 'Data')).toBe('Revenue');
        expect(highlighted(state, 'Schema')).toBeNull();
        const selected = update(state, { type: 'tabSelected', id: status });
        expect(highlighted(selected, 'Schema')).toBe('Status');
        expect(highlighted(selected, 'Data')).toBeNull();
    });

    it("open the folders around the selected tab's entry, so that it can be seen", () => {
        const hidden = activate(state, 'Schema', 'Sales'); // closes Sales
        expect(shown(hidden)).toEqual(['Sales', 'Status']);
        expect(shown(update(hidden, { type: 'tabSelected', id: order }))).toEqual(['Sales', 'Order', 'Status']);
    });

    it('do not move the focus when a tab is clicked', () => {
        expect(update(state, { type: 'tabSelected', id: order }).focus).toBe(state.focus);
    });

    it('move with the keys, wrapping around, and take the focus along', () => {
        const next = update(state, { type: 'tabMoved', from: revenue, move: 'next' });
        expect(selectedTab(next)).toBe('Order');
        expect(next.focus).toEqual({ elementId: entryTabId(order) });
        expect(selectedTab(update(state, { type: 'tabMoved', from: order, move: 'previous' }))).toBe('Revenue');
        expect(selectedTab(update(state, { type: 'tabMoved', from: status, move: 'first' }))).toBe('Order');
        expect(selectedTab(update(state, { type: 'tabMoved', from: status, move: 'last' }))).toBe('Revenue');
        expect(selectedTab(update(state, { type: 'tabMoved', from: status, move: 'previous' }))).toBe('Order');
    });
});

describe('closing a tab', () => {
    // Sales (open folder) with Order, Status and Total in it, each with a tab; Total's is selected
    let state = add(INITIAL_STATE, 'Schema', 'folder', 'Sales');
    state = add(focus(state, 'Schema', 'Sales'), 'Schema', 'composite', 'Order');
    state = add(state, 'Schema', 'enumeration', 'Status');
    state = add(state, 'Schema', 'composite', 'Total');
    const close = (from: AppState, name: string) => update(from, { type: 'tabClosed', id: idOf(state, 'Schema', name) });
    const select = (from: AppState, name: string) => update(from, { type: 'tabSelected', id: idOf(state, 'Schema', name) });

    it('removes the tab, and an entry that was never saved with it', () => {
        const closed = close(state, 'Status');
        expect(tabs(closed)).toEqual(['Order', 'Total']);
        expect(shown(closed)).toEqual(['Sales', 'Order', 'Total']);
    });

    it('selects the tab to the right of a selected tab', () => {
        const closed = close(select(state, 'Status'), 'Status');
        expect(selectedTab(closed)).toBe('Total');
        expect(highlighted(closed, 'Schema')).toBe('Total');
    });

    it('selects the tab to the left when the selected tab was the last', () => {
        expect(selectedTab(close(state, 'Total'))).toBe('Status');
    });

    it('keeps the selection when another tab closes', () => {
        expect(selectedTab(close(state, 'Order'))).toBe('Total');
    });

    it('puts the focus on the selected tab', () => {
        expect(close(state, 'Total').focus).toEqual({ elementId: entryTabId(idOf(state, 'Schema', 'Status')) });
    });

    it('leaves no tab selected and nothing highlighted when the only tab closes, and focuses the message shown instead', () => {
        const closed = close(close(close(state, 'Order'), 'Status'), 'Total');
        expect(tabs(closed)).toEqual([]);
        expect(selectedTab(closed)).toBeNull();
        expect(highlighted(closed, 'Schema')).toBeNull();
        expect(closed.focus).toEqual({ elementId: NO_ENTRY_MESSAGE_ID });
    });

    it('keeps new items going into the folder the removed entry was in', () => {
        const closed = close(focus(state, 'Schema', 'Order'), 'Order');
        expect(folderOf(add(closed, 'Schema', 'composite', 'Again'), 'Schema', 'Again')).toBe('Sales');
    });

    it('lets the name of a removed entry be used again', () => {
        expect(shown(add(close(state, 'Order'), 'Schema', 'composite', 'Order'))).toContain('Order');
    });

    it('keeps an entry that was saved before, and drops its unsaved changes', () => {
        const closed = close(withSaveState(state, 'Schema', 'Status', 'modified'), 'Status');
        expect(tabs(closed)).toEqual(['Order', 'Total']);
        expect(itemOf(closed, 'Schema', 'Status')).toMatchObject({ saveState: 'saved' });
    });

    it('ignores an entry that has no tab', () => {
        const once = close(state, 'Status');
        expect(close(once, 'Status')).toBe(once);
    });
});

describe('drag and drop', () => {
    // Other (closed)
    // └─ deep item        (the name of the one in Outer, in another case)
    // Outer (open)
    // ├─ Inner (closed)
    // └─ Deep item
    // Root item
    let tree = add(INITIAL_STATE, 'Schema', 'folder', 'Outer');
    tree = add(focus(tree, 'Schema', 'Outer'), 'Schema', 'folder', 'Inner');
    tree = add(tree, 'Schema', 'composite', 'Deep item');
    tree = add(clickEmptySpace(tree, 'Schema'), 'Schema', 'folder', 'Other');
    tree = add(focus(tree, 'Schema', 'Other'), 'Schema', 'composite', 'deep item');
    tree = clickEmptySpace(activate(tree, 'Schema', 'Other'), 'Schema'); // closes Other
    tree = add(tree, 'Schema', 'composite', 'Root item');

    const id = (name: string) => idOf(tree, 'Schema', name);
    const folderId = (name: string | null) => name === null ? null : id(name);
    const drag = (name: string) => update(tree, { type: 'dragStarted', layer: 'Schema', id: id(name) });
    const over = (state: AppState, folder: string | null) =>
        update(state, { type: 'dragMovedOver', layer: 'Schema', folder: folderId(folder) });
    const dropOn = (state: AppState, folder: string | null) =>
        update(state, { type: 'dragDropped', layer: 'Schema', folder: folderId(folder) });
    const leave = (state: AppState) => update(state, { type: 'dragLeftTree', layer: 'Schema' });
    const end = (state: AppState, insideTree: boolean) => update(state, { type: 'dragEnded', layer: 'Schema', insideTree });

    it('starts from the tree this describes', () => {
        expect(shown(tree)).toEqual(['Other', 'Outer', 'Inner', 'Deep item', 'Root item']);
    });

    it('moves an item into the folder it is dropped on, at any depth', () => {
        expect(folderOf(dropOn(drag('Root item'), 'Inner'), 'Schema', 'Root item')).toBe('Inner');
    });

    it('moves an item to the top of the tree', () => {
        expect(folderOf(dropOn(drag('Deep item'), null), 'Schema', 'Deep item')).toBeNull();
    });

    it('moves a folder with everything in it', () => {
        const state = dropOn(drag('Outer'), 'Other');
        expect(folderOf(state, 'Schema', 'Outer')).toBe('Other');
        expect(folderOf(state, 'Schema', 'Inner')).toBe('Outer');
        expect(folderOf(state, 'Schema', 'Deep item')).toBe('Outer');
    });

    it('opens the folder, so the moved item can be seen, and gives the item the cursor and the focus', () => {
        const state = dropOn(drag('Root item'), 'Other');
        expect(shown(state)).toEqual(['Other', 'deep item', 'Root item', 'Outer', 'Inner', 'Deep item']);
        expect(cursor(state, 'Schema')).toBe('Root item');
        expect(state.focus).toEqual({ elementId: id('Root item') });
        expect(state.trees.Schema.drag).toBeNull();
    });

    it('keeps the entry unsaved, its tab and its highlight: moving is not editing', () => {
        const state = dropOn(drag('Root item'), 'Outer');
        expect(itemOf(state, 'Schema', 'Root item')).toMatchObject({ saveState: 'new' });
        expect(tabs(state)).toEqual(tabs(tree));
        expect(highlighted(state, 'Schema')).toBe('Root item');
    });

    it('ignores a drop where the item cannot go', () => {
        const entry = drag('Deep item');
        expect(dropOn(entry, 'Outer')).toBe(entry); // where it already is
        expect(dropOn(entry, 'Other')).toBe(entry); // Other has an item of that name
        const folder = drag('Outer');
        expect(dropOn(folder, 'Inner')).toBe(folder); // into itself
    });

    it('ignores a pointer or a drop when nothing of this tree is being dragged', () => {
        expect(dropOn(tree, 'Outer')).toBe(tree);
        expect(over(tree, 'Outer')).toBe(tree);
    });

    it('remembers the folder under the pointer', () => {
        expect(over(drag('Root item'), 'Inner').trees.Schema.drag).toEqual({ item: id('Root item'), over: id('Inner') });
        expect(over(drag('Deep item'), null).trees.Schema.drag?.over).toBeNull();
    });

    it('changes nothing while the pointer rests on the same folder', () => {
        const resting = over(drag('Root item'), 'Inner');
        expect(over(resting, 'Inner')).toBe(resting);
    });

    it('forgets the folder under the pointer when the pointer leaves the tree', () => {
        expect(leave(over(drag('Root item'), 'Inner')).trees.Schema.drag).toEqual({ item: id('Root item'), over: undefined });
    });

    it('explains a name clash under the folder that refuses the item', () => {
        expect(over(drag('Deep item'), 'Other').trees.Schema.refusedDrop)
            .toEqual({ folder: id('Other'), message: '"Deep item" already exists in this folder.' });
    });

    it('says nothing for a folder that refuses for another reason', () => {
        expect(over(drag('Deep item'), 'Outer').trees.Schema.refusedDrop).toBeNull(); // where it already is
        expect(over(drag('Outer'), 'Inner').trees.Schema.refusedDrop).toBeNull(); // into itself
    });

    it('drops the explanation when the pointer moves on to a folder that takes the item', () => {
        expect(over(over(drag('Deep item'), 'Other'), 'Inner').trees.Schema.refusedDrop).toBeNull();
    });

    it('keeps the explanation after the item is released on the folder that refuses it', () => {
        // Browsers report that the pointer left the tree just before they report the end of the drag
        const ended = end(leave(over(drag('Deep item'), 'Other')), true);
        expect(ended.trees.Schema.drag).toBeNull();
        expect(ended.trees.Schema.refusedDrop?.message).toBe('"Deep item" already exists in this folder.');
    });

    it('drops the explanation when the item is released outside the tree', () => {
        expect(end(leave(over(drag('Deep item'), 'Other')), false).trees.Schema.refusedDrop).toBeNull();
    });

    it('drops the explanation as soon as the user does anything else', () => {
        const refused = end(over(drag('Deep item'), 'Other'), true);
        expect(update(refused, { type: 'layerSelected', layer: 'Data' }).trees.Schema.refusedDrop).toBeNull();
        expect(focus(refused, 'Schema', 'Root item').trees.Schema.refusedDrop).toBeNull();
        expect(update(refused, { type: 'dragStarted', layer: 'Schema', id: id('Root item') }).trees.Schema.refusedDrop).toBeNull();
    });

    it('ignores the end of a drag that a drop already ended', () => {
        const dropped = dropOn(drag('Root item'), 'Outer');
        expect(end(dropped, true)).toBe(dropped);
    });

    describe('a closed folder under the pointer', () => {
        it('is due to open, even if it refuses the item', () => {
            expect(folderUnderDrag(over(drag('Root item'), 'Inner').trees.Schema)).toBe(id('Inner'));
            expect(folderUnderDrag(over(drag('Deep item'), 'Other').trees.Schema)).toBe(id('Other'));
        });

        it('is not due to open if it is open already, is the dragged folder, or is no folder', () => {
            expect(folderUnderDrag(over(drag('Root item'), 'Outer').trees.Schema)).toBeNull();
            expect(folderUnderDrag(over(drag('Inner'), 'Inner').trees.Schema)).toBeNull();
            expect(folderUnderDrag(over(drag('Deep item'), null).trees.Schema)).toBeNull();
            expect(folderUnderDrag(drag('Root item').trees.Schema)).toBeNull();
            expect(folderUnderDrag(tree.trees.Schema)).toBeNull();
        });

        it('opens when the pointer is still on it after a moment', () => {
            const state = update(over(drag('Root item'), 'Inner'), { type: 'dragOpenedFolder', layer: 'Schema', id: id('Inner') });
            expect(itemOf(state, 'Schema', 'Inner')).toMatchObject({ expanded: true });
        });

        it('stays closed when the pointer has moved on', () => {
            const moved = over(over(drag('Root item'), 'Inner'), 'Outer');
            expect(update(moved, { type: 'dragOpenedFolder', layer: 'Schema', id: id('Inner') })).toBe(moved);
        });
    });
});

describe('resizing the navigation panel', () => {
    // A 1000px window where the stylesheet gave the navigation panel its default 384px
    const measured = update(INITIAL_STATE, { type: 'panelsMeasured', navigation: 384, available: 1000 });
    const key = (state: AppState, to: ResizeStep) => update(state, { type: 'resizeKeyPressed', to });
    const dragTo = (state: AppState, pointerX: number) => update(state, { type: 'resizeDragged', pointerX });

    it('leaves the width to the stylesheet until the user resizes', () => {
        expect(INITIAL_STATE.navigationWidth).toBeNull();
        expect(measured.navigationWidth).toBeNull();
        expect(measured.panels).toEqual({ navigation: 384, available: 1000 });
    });

    it('changes nothing when a measure finds the same sizes', () => {
        expect(update(measured, { type: 'panelsMeasured', navigation: 384, available: 1000 })).toBe(measured);
    });

    it('follows the pointer from where the drag of the handle started', () => {
        const started = update(measured, { type: 'resizeStarted', pointerX: 390 });
        expect(started.resizing).toEqual({ pointerX: 390, width: 384 });
        expect(dragTo(started, 490).navigationWidth).toBe(484);
        expect(dragTo(dragTo(started, 490), 290).navigationWidth).toBe(284);
    });

    it('stops following when the drag ends', () => {
        const ended = update(dragTo(update(measured, { type: 'resizeStarted', pointerX: 390 }), 490), { type: 'resizeEnded' });
        expect(ended.resizing).toBeNull();
        expect(dragTo(ended, 600)).toBe(ended);
    });

    it('keeps both panels at their minimum width or more', () => {
        const started = update(measured, { type: 'resizeStarted', pointerX: 390 });
        expect(dragTo(started, -5000).navigationWidth).toBe(MIN_PANEL_WIDTH);
        expect(dragTo(started, 5000).navigationWidth).toBe(1000 - MIN_PANEL_WIDTH);
    });

    it('never goes below the minimum, even in a window too narrow for two panels', () => {
        const narrow = update(INITIAL_STATE, { type: 'panelsMeasured', navigation: 160, available: 300 });
        expect(key(narrow, 'widest').navigationWidth).toBe(MIN_PANEL_WIDTH);
    });

    it('steps with the arrow keys, and jumps to either limit with Home and End', () => {
        expect(key(measured, 'wider').navigationWidth).toBe(384 + RESIZE_KEY_STEP);
        expect(key(measured, 'narrower').navigationWidth).toBe(384 - RESIZE_KEY_STEP);
        expect(key(measured, 'narrowest').navigationWidth).toBe(MIN_PANEL_WIDTH);
        expect(key(measured, 'widest').navigationWidth).toBe(1000 - MIN_PANEL_WIDTH);
    });

    it('steps from the width the panel really has, not from one a narrow window could not give', () => {
        const asked = key(measured, 'widest'); // 840px asked for
        const narrowed = update(asked, { type: 'panelsMeasured', navigation: 440, available: 600 });
        expect(key(narrowed, 'narrower').navigationWidth).toBe(440 - RESIZE_KEY_STEP);
    });

    it('does nothing before the page is measured', () => {
        expect(key(INITIAL_STATE, 'wider')).toBe(INITIAL_STATE);
        expect(update(INITIAL_STATE, { type: 'resizeStarted', pointerX: 390 })).toBe(INITIAL_STATE);
    });
});

describe('update', () => {
    it('never changes the state it is given', () => {
        const state = add(add(INITIAL_STATE, 'Schema', 'folder', 'Box'), 'Schema', 'composite', 'Order');
        const before = structuredClone(state);
        activate(state, 'Schema', 'Box');
        update(state, { type: 'tabClosed', id: idOf(state, 'Schema', 'Order') });
        after(state,
            { type: 'dragStarted', layer: 'Schema', id: idOf(state, 'Schema', 'Order') },
            { type: 'dragDropped', layer: 'Schema', folder: idOf(state, 'Schema', 'Box') });
        expect(state).toEqual(before);
    });
});
