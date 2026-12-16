// The rules about the items of a tree: order, names, new items, moves, unsaved changes.
// Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import {
    addOrReplaceItem, canItemMoveToFolder, createNewItem, discardUnsavedChangesOfEntry, expandFoldersAroundItem,
    getAccessibleItemName, getDestinationFolderId, getFolderContents, getItemById, getNameErrorMessage,
    getReasonItemCannotMoveToFolder,
    getVisibleItemsFromTopToBottom, hasUnsavedChanges, isItemInsideOrSameAs, moveItemToFolder,
    removeItemAndItsContents, setFolderExpanded, ROOT_OF_TREE,
    type Entry, type Folder, type Item, type ItemsById, type ParentFolderId, type SaveState,
} from './item-tree';

// ---------------------------------------------------------------------------------------------------------------------
// Helpers that build items. An item's name is also its id, so that the tests read like the tree they build.
// ---------------------------------------------------------------------------------------------------------------------

function createFolder(name: string, parentFolderId: ParentFolderId = ROOT_OF_TREE, isExpanded = false): Folder {
    return { id: name, name, parentFolderId, kind: 'folder', isExpanded };
}

function createEntry(name: string, parentFolderId: ParentFolderId = ROOT_OF_TREE, saveState: SaveState = 'new'): Entry {
    return { id: name, name, parentFolderId, kind: 'composite', saveState };
}

function createItemsById(...items: Item[]): ItemsById {
    return Object.fromEntries(items.map(item => [item.id, item]));
}

function getIds(items: Item[]): string[] {
    return items.map(item => item.id);
}

// The tree that most tests use. Every folder is closed.
//
// Outer
// ├─ Inner
// │  └─ Deep
// └─ Nested
// Other
// Root item
const NESTED_ITEMS = createItemsById(
    createFolder('Outer'),
    createFolder('Inner', 'Outer'),
    createEntry('Deep', 'Inner'),
    createEntry('Nested', 'Outer'),
    createFolder('Other'),
    createEntry('Root item'),
);

// ---------------------------------------------------------------------------------------------------------------------

describe('getAccessibleItemName', () => {
    it('gives the name and kind, and says when the item is unsaved', () => {
        expect(getAccessibleItemName(createEntry('Order', ROOT_OF_TREE, 'new'))).toBe('Order, Composite, unsaved');
        expect(getAccessibleItemName(createEntry('Order', ROOT_OF_TREE, 'modified'))).toBe('Order, Composite, unsaved');
        expect(getAccessibleItemName(createEntry('Order', ROOT_OF_TREE, 'saved'))).toBe('Order, Composite');
    });

    it('never calls a folder unsaved: it has nothing to save', () => {
        expect(getAccessibleItemName(createFolder('Sales'))).toBe('Sales, Folder');
        expect(hasUnsavedChanges(createFolder('Sales'))).toBe(false);
    });
});

describe('getItemById', () => {
    it('finds an item at any depth', () => {
        expect(getItemById(NESTED_ITEMS, 'Deep').parentFolderId).toBe('Inner');
    });

    it('fails for an id that is not in the tree', () => {
        expect(() => getItemById(NESTED_ITEMS, 'Missing')).toThrow('No item "Missing" in this tree.');
    });
});

describe('getFolderContents', () => {
    it('separates folders from entries, and only looks directly inside the given folder', () => {
        const { folders, entries } = getFolderContents(NESTED_ITEMS, 'Outer');
        expect(getIds(folders)).toEqual(['Inner']);
        expect(getIds(entries)).toEqual(['Nested']);
        expect(getIds(getFolderContents(NESTED_ITEMS, ROOT_OF_TREE).folders)).toEqual(['Other', 'Outer']);
    });

    it('sorts each group by name, ignoring case', () => {
        const itemsById = createItemsById(
            createEntry('beta'), createEntry('Alpha'), createEntry('gamma'), createFolder('zeta'), createFolder('Eta'));
        expect(getIds(getFolderContents(itemsById, ROOT_OF_TREE).entries)).toEqual(['Alpha', 'beta', 'gamma']);
        expect(getIds(getFolderContents(itemsById, ROOT_OF_TREE).folders)).toEqual(['Eta', 'zeta']);
    });

    it('sorts numbers in natural order', () => {
        const itemsById = createItemsById(createEntry('Item 10'), createEntry('item 2'), createEntry('Item 1'));
        expect(getIds(getFolderContents(itemsById, ROOT_OF_TREE).entries)).toEqual(['Item 1', 'item 2', 'Item 10']);
    });
});

describe('getVisibleItemsFromTopToBottom', () => {
    it('leaves out what is inside a closed folder', () => {
        expect(getIds(getVisibleItemsFromTopToBottom(NESTED_ITEMS))).toEqual(['Other', 'Outer', 'Root item']);
    });

    it('lists what is inside an open folder right after it, at every level', () => {
        const withOuterAndInnerOpen = setFolderExpanded(setFolderExpanded(NESTED_ITEMS, 'Outer', true), 'Inner', true);
        expect(getIds(getVisibleItemsFromTopToBottom(withOuterAndInnerOpen)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
    });

    it('keeps an open folder inside a closed one hidden', () => {
        const withOnlyInnerOpen = setFolderExpanded(NESTED_ITEMS, 'Inner', true);
        expect(getIds(getVisibleItemsFromTopToBottom(withOnlyInnerOpen))).toEqual(['Other', 'Outer', 'Root item']);
    });
});

describe('getDestinationFolderId', () => {
    it('is the root of the tree when aimed at no item, or at an item that is gone', () => {
        expect(getDestinationFolderId(NESTED_ITEMS, null)).toBe(ROOT_OF_TREE);
        expect(getDestinationFolderId(NESTED_ITEMS, 'Missing')).toBe(ROOT_OF_TREE);
    });

    it('is the folder itself when aimed at a folder', () => {
        expect(getDestinationFolderId(NESTED_ITEMS, 'Inner')).toBe('Inner');
    });

    it('is the folder that the entry is in when aimed at an entry, or the root for an entry directly in the root', () => {
        expect(getDestinationFolderId(NESTED_ITEMS, 'Deep')).toBe('Inner');
        expect(getDestinationFolderId(NESTED_ITEMS, 'Root item')).toBe(ROOT_OF_TREE);
    });
});

describe('isItemInsideOrSameAs', () => {
    it('is true for the item itself and for anything inside it, however deep', () => {
        expect(isItemInsideOrSameAs(NESTED_ITEMS, 'Outer', 'Outer')).toBe(true);
        expect(isItemInsideOrSameAs(NESTED_ITEMS, 'Inner', 'Outer')).toBe(true);
        expect(isItemInsideOrSameAs(NESTED_ITEMS, 'Deep', 'Outer')).toBe(true);
    });

    it('is false for a folder around the item, another branch, and the root', () => {
        expect(isItemInsideOrSameAs(NESTED_ITEMS, 'Outer', 'Inner')).toBe(false);
        expect(isItemInsideOrSameAs(NESTED_ITEMS, 'Other', 'Outer')).toBe(false);
        expect(isItemInsideOrSameAs(NESTED_ITEMS, ROOT_OF_TREE, 'Outer')).toBe(false);
    });
});

describe('getNameErrorMessage', () => {
    it('requires a name', () => {
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, '')).toBe('Enter a name.');
    });

    it('does not count the spaces around the name', () => {
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, '   ')).toBe('Enter a name.');
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, '  New  ')).toBeNull();
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, '  Root item  ')).toBe('"Root item" already exists in this folder.');
    });

    it('accepts a name not yet used in the folder', () => {
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, 'New')).toBeNull();
    });

    it('refuses a name already used in the folder, ignoring case and kind', () => {
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, 'root item')).toBe('"root item" already exists in this folder.');
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, 'OTHER')).toBe('"OTHER" already exists in this folder.');
    });

    it('refuses a name that is the same letters typed another way, but not one with other accents', () => {
        const itemsById = createItemsById(createEntry('Café')); // é as one character
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'CAFÉ')).not.toBeNull(); // E followed by a combining accent
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'Cafe')).toBeNull();
    });

    it('accepts names that only resemble one already used', () => {
        // Each pair is "equal" for the browser's own comparison of text in some language, or in all of them
        const itemsById = createItemsById(createEntry('かな'), createEntry('Item 2'), createEntry('ab'));
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'カナ')).toBeNull(); // the same syllables in the other syllabary
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'Item ²')).toBeNull();
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'a​b')).toBeNull(); // an invisible character between the two
        expect(getNameErrorMessage(itemsById, ROOT_OF_TREE, 'ａｂ')).toBeNull(); // full-width letters
    });

    it('accepts a name used in another folder', () => {
        expect(getNameErrorMessage(NESTED_ITEMS, 'Outer', 'Root item')).toBeNull();
        expect(getNameErrorMessage(NESTED_ITEMS, ROOT_OF_TREE, 'Nested')).toBeNull();
    });
});

describe('getReasonItemCannotMoveToFolder', () => {
    it('allows a move down, up, to the root, and sideways into another branch', () => {
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Root item', 'Inner')).toBeNull();
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Deep', 'Outer')).toBeNull();
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Deep', ROOT_OF_TREE)).toBeNull();
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Inner', 'Other')).toBeNull();
    });

    it('refuses the folder the item is already in', () => {
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Deep', 'Inner')).toBe('already-in-that-folder');
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Root item', ROOT_OF_TREE)).toBe('already-in-that-folder');
    });

    it('refuses to put a folder into itself or into anything inside it', () => {
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Outer', 'Outer')).toBe('folder-into-itself');
        expect(getReasonItemCannotMoveToFolder(NESTED_ITEMS, 'Outer', 'Inner')).toBe('folder-into-itself');
    });

    it('refuses a folder that already has an item with that name, ignoring case', () => {
        const itemsById = addOrReplaceItem(NESTED_ITEMS, { ...createEntry('clash', 'Other'), name: 'ROOT ITEM' });
        expect(getReasonItemCannotMoveToFolder(itemsById, 'Root item', 'Other')).toBe('name-already-exists');
    });

    it('canItemMoveToFolder says the same thing as a yes or a no', () => {
        expect(canItemMoveToFolder(NESTED_ITEMS, 'Root item', 'Inner')).toBe(true);
        expect(canItemMoveToFolder(NESTED_ITEMS, 'Outer', 'Inner')).toBe(false);
    });
});

describe('createNewItem', () => {
    it('creates an entry that was never saved, under the name typed without the spaces around it', () => {
        expect(createNewItem('item-1', 'composite', '  Order  ', 'Outer'))
            .toEqual({ id: 'item-1', name: 'Order', parentFolderId: 'Outer', kind: 'composite', saveState: 'new' });
    });

    it('creates a folder that is closed, and has no save state', () => {
        expect(createNewItem('item-2', 'folder', 'Sales', ROOT_OF_TREE))
            .toEqual({ id: 'item-2', name: 'Sales', parentFolderId: ROOT_OF_TREE, kind: 'folder', isExpanded: false });
    });
});

describe('the functions that change the items', () => {
    it('never touch the items they are given', () => {
        const itemsBefore = structuredClone(NESTED_ITEMS);
        addOrReplaceItem(NESTED_ITEMS, createEntry('New'));
        removeItemAndItsContents(NESTED_ITEMS, 'Outer');
        discardUnsavedChangesOfEntry(NESTED_ITEMS, 'Deep');
        moveItemToFolder(NESTED_ITEMS, 'Root item', 'Other');
        setFolderExpanded(NESTED_ITEMS, 'Outer', true);
        expandFoldersAroundItem(NESTED_ITEMS, 'Deep');
        expect(NESTED_ITEMS).toEqual(itemsBefore);
    });

    it('addOrReplaceItem adds an item, or replaces the one with the same id', () => {
        const withNewItem = addOrReplaceItem(NESTED_ITEMS, createEntry('New', 'Other'));
        expect(getItemById(withNewItem, 'New').parentFolderId).toBe('Other');

        const withRootItemReplaced = addOrReplaceItem(NESTED_ITEMS, createEntry('Root item', 'Other'));
        expect(getItemById(withRootItemReplaced, 'Root item').parentFolderId).toBe('Other');
    });

    it('removeItemAndItsContents removes an entry', () => {
        expect(Object.keys(removeItemAndItsContents(NESTED_ITEMS, 'Root item')))
            .toEqual(['Outer', 'Inner', 'Deep', 'Nested', 'Other']);
    });

    it('removeItemAndItsContents removes a folder with everything in it', () => {
        expect(Object.keys(removeItemAndItsContents(NESTED_ITEMS, 'Outer'))).toEqual(['Other', 'Root item']);
    });

    it('moveItemToFolder puts the item in the folder, and a folder takes what it contains along', () => {
        const withOuterMoved = moveItemToFolder(NESTED_ITEMS, 'Outer', 'Other');
        expect(getItemById(withOuterMoved, 'Outer').parentFolderId).toBe('Other');
        expect(getItemById(withOuterMoved, 'Inner').parentFolderId).toBe('Outer');
        expect(getItemById(moveItemToFolder(NESTED_ITEMS, 'Deep', ROOT_OF_TREE), 'Deep').parentFolderId).toBe(ROOT_OF_TREE);
    });

    it('setFolderExpanded opens or closes a folder, and ignores entries and the root of the tree', () => {
        expect(getItemById(setFolderExpanded(NESTED_ITEMS, 'Outer', true), 'Outer')).toMatchObject({ isExpanded: true });
        expect(setFolderExpanded(NESTED_ITEMS, 'Root item', true)).toBe(NESTED_ITEMS);
        expect(setFolderExpanded(NESTED_ITEMS, ROOT_OF_TREE, true)).toBe(NESTED_ITEMS);
    });

    it('setFolderExpanded returns the same items when the folder is already that way', () => {
        expect(setFolderExpanded(NESTED_ITEMS, 'Outer', false)).toBe(NESTED_ITEMS);
    });

    it('expandFoldersAroundItem opens every folder around the item, and no other', () => {
        const withDeepRevealed = expandFoldersAroundItem(NESTED_ITEMS, 'Deep');
        expect(getIds(getVisibleItemsFromTopToBottom(withDeepRevealed)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
        expect(getItemById(withDeepRevealed, 'Other')).toMatchObject({ isExpanded: false });
    });

    it('discardUnsavedChangesOfEntry removes an entry that was never saved', () => {
        expect(Object.keys(discardUnsavedChangesOfEntry(NESTED_ITEMS, 'Root item')))
            .toEqual(['Outer', 'Inner', 'Deep', 'Nested', 'Other']);
    });

    it('discardUnsavedChangesOfEntry keeps an entry that was saved and then modified, as it was saved', () => {
        const itemsById = createItemsById(createEntry('Order', ROOT_OF_TREE, 'modified'));
        expect(getItemById(discardUnsavedChangesOfEntry(itemsById, 'Order'), 'Order')).toMatchObject({ saveState: 'saved' });
    });

    it('discardUnsavedChangesOfEntry returns the same items for a saved entry and for a folder', () => {
        const itemsById = createItemsById(createEntry('Order', ROOT_OF_TREE, 'saved'), createFolder('Sales'));
        expect(discardUnsavedChangesOfEntry(itemsById, 'Order')).toBe(itemsById);
        expect(discardUnsavedChangesOfEntry(itemsById, 'Sales')).toBe(itemsById);
    });
});
