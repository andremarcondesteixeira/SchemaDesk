// The rules about the tree items of a tree: order, names, new items, moves, unsaved changes.
// Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import {
    addOrReplaceTreeItem, canTreeItemMoveToFolder, createNewTreeItem, discardUnsavedChangesOfEntry, expandFoldersAroundTreeItem,
    getAccessibleTreeItemName, getDestinationFolderId, getFolderContents, getTreeItemById, getNameErrorMessage,
    getReasonTreeItemCannotMoveToFolder,
    getVisibleTreeItemsFromTopToBottom, hasUnsavedChanges, isTreeItemInsideOrSameAs, moveTreeItemToFolder,
    removeTreeItemAndItsContents, setFolderExpanded, ROOT_FOLDER,
    type Entry, type Folder, type TreeItem, type TreeItemsById, type ParentFolderId, type SaveState,
} from './tree-items';

// ---------------------------------------------------------------------------------------------------------------------
// Helpers that build tree items. An item's name is also its id, so that the tests read like the tree they build.
// ---------------------------------------------------------------------------------------------------------------------

function createFolder(name: string, parentFolderId: ParentFolderId = ROOT_FOLDER, isExpanded = false): Folder {
    return { id: name, name, parentFolderId, kind: 'folder', isExpanded };
}

function createEntry(name: string, parentFolderId: ParentFolderId = ROOT_FOLDER, saveState: SaveState = 'new'): Entry {
    return { id: name, name, parentFolderId, kind: 'composite', saveState };
}

function createTreeItemsById(...treeItems: TreeItem[]): TreeItemsById {
    return Object.fromEntries(treeItems.map(treeItem => [treeItem.id, treeItem]));
}

function getIds(treeItems: TreeItem[]): string[] {
    return treeItems.map(treeItem => treeItem.id);
}

// The tree that most tests use. Every folder is closed.
//
// Outer
// ├─ Inner
// │  └─ Deep
// └─ Nested
// Other
// Root tree item
const NESTED_TREE_ITEMS = createTreeItemsById(
    createFolder('Outer'),
    createFolder('Inner', 'Outer'),
    createEntry('Deep', 'Inner'),
    createEntry('Nested', 'Outer'),
    createFolder('Other'),
    createEntry('Root item'),
);

// ---------------------------------------------------------------------------------------------------------------------

describe('getAccessibleTreeItemName', () => {
    it('gives the name and kind, and says when the tree item is unsaved', () => {
        expect(getAccessibleTreeItemName(createEntry('Order', ROOT_FOLDER, 'new'))).toBe('Order, Composite, unsaved');
        expect(getAccessibleTreeItemName(createEntry('Order', ROOT_FOLDER, 'modified'))).toBe('Order, Composite, unsaved');
        expect(getAccessibleTreeItemName(createEntry('Order', ROOT_FOLDER, 'saved'))).toBe('Order, Composite');
    });

    it('never calls a folder unsaved: it has nothing to save', () => {
        expect(getAccessibleTreeItemName(createFolder('Sales'))).toBe('Sales, Folder');
        expect(hasUnsavedChanges(createFolder('Sales'))).toBe(false);
    });
});

describe('getTreeItemById', () => {
    it('finds a tree item at any depth', () => {
        expect(getTreeItemById(NESTED_TREE_ITEMS, 'Deep').parentFolderId).toBe('Inner');
    });

    it('fails for an id that is not in the tree', () => {
        expect(() => getTreeItemById(NESTED_TREE_ITEMS, 'Missing')).toThrow('No tree item "Missing" in this tree.');
    });
});

describe('getFolderContents', () => {
    it('separates folders from entries, and only looks directly inside the given folder', () => {
        const { folders, entries } = getFolderContents(NESTED_TREE_ITEMS, 'Outer');
        expect(getIds(folders)).toEqual(['Inner']);
        expect(getIds(entries)).toEqual(['Nested']);
        expect(getIds(getFolderContents(NESTED_TREE_ITEMS, ROOT_FOLDER).folders)).toEqual(['Other', 'Outer']);
    });

    it('sorts each group by name, ignoring case', () => {
        const treeItemsById = createTreeItemsById(
            createEntry('beta'), createEntry('Alpha'), createEntry('gamma'), createFolder('zeta'), createFolder('Eta'));
        expect(getIds(getFolderContents(treeItemsById, ROOT_FOLDER).entries)).toEqual(['Alpha', 'beta', 'gamma']);
        expect(getIds(getFolderContents(treeItemsById, ROOT_FOLDER).folders)).toEqual(['Eta', 'zeta']);
    });

    it('sorts numbers in natural order', () => {
        const treeItemsById = createTreeItemsById(createEntry('Item 10'), createEntry('item 2'), createEntry('Item 1'));
        expect(getIds(getFolderContents(treeItemsById, ROOT_FOLDER).entries)).toEqual(['Item 1', 'item 2', 'Item 10']);
    });
});

describe('getVisibleTreeItemsFromTopToBottom', () => {
    it('leaves out what is inside a closed folder', () => {
        expect(getIds(getVisibleTreeItemsFromTopToBottom(NESTED_TREE_ITEMS))).toEqual(['Other', 'Outer', 'Root item']);
    });

    it('lists what is inside an open folder right after it, at every level', () => {
        const withOuterAndInnerOpen = setFolderExpanded(setFolderExpanded(NESTED_TREE_ITEMS, 'Outer', true), 'Inner', true);
        expect(getIds(getVisibleTreeItemsFromTopToBottom(withOuterAndInnerOpen)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
    });

    it('keeps an open folder inside a closed one hidden', () => {
        const withOnlyInnerOpen = setFolderExpanded(NESTED_TREE_ITEMS, 'Inner', true);
        expect(getIds(getVisibleTreeItemsFromTopToBottom(withOnlyInnerOpen))).toEqual(['Other', 'Outer', 'Root item']);
    });
});

describe('getDestinationFolderId', () => {
    it('is the root folder when aimed at no tree item, or at an item that is gone', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, null)).toBe(ROOT_FOLDER);
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, 'Missing')).toBe(ROOT_FOLDER);
    });

    it('is the folder itself when aimed at a folder', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, 'Inner')).toBe('Inner');
    });

    it('is the folder that the entry is in when aimed at an entry, or the root folder for an entry directly in the root folder', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, 'Deep')).toBe('Inner');
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, 'Root item')).toBe(ROOT_FOLDER);
    });
});

describe('isTreeItemInsideOrSameAs', () => {
    it('is true for the tree item itself and for anything inside it, however deep', () => {
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, 'Outer', 'Outer')).toBe(true);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, 'Inner', 'Outer')).toBe(true);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, 'Deep', 'Outer')).toBe(true);
    });

    it('is false for a folder around the tree item, another branch, and the root folder', () => {
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, 'Outer', 'Inner')).toBe(false);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, 'Other', 'Outer')).toBe(false);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ROOT_FOLDER, 'Outer')).toBe(false);
    });
});

describe('getNameErrorMessage', () => {
    it('requires a name', () => {
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, '')).toBe('Enter a name.');
    });

    it('does not count the spaces around the name', () => {
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, '   ')).toBe('Enter a name.');
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, '  New  ')).toBeNull();
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, '  Root item  ')).toBe('"Root item" already exists in this folder.');
    });

    it('accepts a name not yet used in the folder', () => {
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, 'New')).toBeNull();
    });

    it('refuses a name already used in the folder, ignoring case and kind', () => {
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, 'root item')).toBe('"root item" already exists in this folder.');
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, 'OTHER')).toBe('"OTHER" already exists in this folder.');
    });

    it('refuses a name that is the same letters typed another way, but not one with other accents', () => {
        const treeItemsById = createTreeItemsById(createEntry('Café')); // é as one character
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'CAFÉ')).not.toBeNull(); // E followed by a combining accent
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'Cafe')).toBeNull();
    });

    it('accepts names that only resemble one already used', () => {
        // Each pair is "equal" for the browser's own comparison of text in some language, or in all of them
        const treeItemsById = createTreeItemsById(createEntry('かな'), createEntry('Item 2'), createEntry('ab'));
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'カナ')).toBeNull(); // the same syllables in the other syllabary
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'Item ²')).toBeNull();
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'a​b')).toBeNull(); // an invisible character between the two
        expect(getNameErrorMessage(treeItemsById, ROOT_FOLDER, 'ａｂ')).toBeNull(); // full-width letters
    });

    it('accepts a name used in another folder', () => {
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, 'Outer', 'Root item')).toBeNull();
        expect(getNameErrorMessage(NESTED_TREE_ITEMS, ROOT_FOLDER, 'Nested')).toBeNull();
    });
});

describe('getReasonTreeItemCannotMoveToFolder', () => {
    it('allows a move down, up, to the root folder, and sideways into another branch', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Root item', 'Inner')).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Deep', 'Outer')).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Deep', ROOT_FOLDER)).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Inner', 'Other')).toBeNull();
    });

    it('refuses the folder the tree item is already in', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Deep', 'Inner')).toBe('already-in-that-folder');
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Root item', ROOT_FOLDER)).toBe('already-in-that-folder');
    });

    it('refuses to put a folder into itself or into anything inside it', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Outer', 'Outer')).toBe('folder-into-itself');
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, 'Outer', 'Inner')).toBe('folder-into-itself');
    });

    it('refuses a folder that already has a tree item with that name, ignoring case', () => {
        const treeItemsById = addOrReplaceTreeItem(NESTED_TREE_ITEMS, { ...createEntry('clash', 'Other'), name: 'ROOT ITEM' });
        expect(getReasonTreeItemCannotMoveToFolder(treeItemsById, 'Root item', 'Other')).toBe('name-already-exists');
    });

    it('canTreeItemMoveToFolder says the same thing as a yes or a no', () => {
        expect(canTreeItemMoveToFolder(NESTED_TREE_ITEMS, 'Root item', 'Inner')).toBe(true);
        expect(canTreeItemMoveToFolder(NESTED_TREE_ITEMS, 'Outer', 'Inner')).toBe(false);
    });
});

describe('createNewTreeItem', () => {
    it('creates an entry that was never saved, under the name typed without the spaces around it', () => {
        expect(createNewTreeItem('tree-item-1', 'composite', '  Order  ', 'Outer'))
            .toEqual({ id: 'tree-item-1', name: 'Order', parentFolderId: 'Outer', kind: 'composite', saveState: 'new' });
    });

    it('creates a folder that is closed, and has no save state', () => {
        expect(createNewTreeItem('tree-item-2', 'folder', 'Sales', ROOT_FOLDER))
            .toEqual({ id: 'tree-item-2', name: 'Sales', parentFolderId: ROOT_FOLDER, kind: 'folder', isExpanded: false });
    });
});

describe('the functions that change the tree items', () => {
    it('never touch the tree items they are given', () => {
        const treeItemsBefore = structuredClone(NESTED_TREE_ITEMS);
        addOrReplaceTreeItem(NESTED_TREE_ITEMS, createEntry('New'));
        removeTreeItemAndItsContents(NESTED_TREE_ITEMS, 'Outer');
        discardUnsavedChangesOfEntry(NESTED_TREE_ITEMS, 'Deep');
        moveTreeItemToFolder(NESTED_TREE_ITEMS, 'Root item', 'Other');
        setFolderExpanded(NESTED_TREE_ITEMS, 'Outer', true);
        expandFoldersAroundTreeItem(NESTED_TREE_ITEMS, 'Deep');
        expect(NESTED_TREE_ITEMS).toEqual(treeItemsBefore);
    });

    it('addOrReplaceTreeItem adds a tree item, or replaces the one with the same id', () => {
        const withNewTreeItem = addOrReplaceTreeItem(NESTED_TREE_ITEMS, createEntry('New', 'Other'));
        expect(getTreeItemById(withNewTreeItem, 'New').parentFolderId).toBe('Other');

        const withRootTreeItemReplaced = addOrReplaceTreeItem(NESTED_TREE_ITEMS, createEntry('Root item', 'Other'));
        expect(getTreeItemById(withRootTreeItemReplaced, 'Root item').parentFolderId).toBe('Other');
    });

    it('removeTreeItemAndItsContents removes an entry', () => {
        expect(Object.keys(removeTreeItemAndItsContents(NESTED_TREE_ITEMS, 'Root item')))
            .toEqual(['Outer', 'Inner', 'Deep', 'Nested', 'Other']);
    });

    it('removeTreeItemAndItsContents removes a folder with everything in it', () => {
        expect(Object.keys(removeTreeItemAndItsContents(NESTED_TREE_ITEMS, 'Outer'))).toEqual(['Other', 'Root item']);
    });

    it('moveTreeItemToFolder puts the tree item in the folder, and a folder takes what it contains along', () => {
        const withOuterMoved = moveTreeItemToFolder(NESTED_TREE_ITEMS, 'Outer', 'Other');
        expect(getTreeItemById(withOuterMoved, 'Outer').parentFolderId).toBe('Other');
        expect(getTreeItemById(withOuterMoved, 'Inner').parentFolderId).toBe('Outer');
        expect(getTreeItemById(moveTreeItemToFolder(NESTED_TREE_ITEMS, 'Deep', ROOT_FOLDER), 'Deep').parentFolderId).toBe(ROOT_FOLDER);
    });

    it('setFolderExpanded opens or closes a folder, and ignores entries and the root folder', () => {
        expect(getTreeItemById(setFolderExpanded(NESTED_TREE_ITEMS, 'Outer', true), 'Outer')).toMatchObject({ isExpanded: true });
        expect(setFolderExpanded(NESTED_TREE_ITEMS, 'Root item', true)).toBe(NESTED_TREE_ITEMS);
        expect(setFolderExpanded(NESTED_TREE_ITEMS, ROOT_FOLDER, true)).toBe(NESTED_TREE_ITEMS);
    });

    it('setFolderExpanded returns the same tree items when the folder is already that way', () => {
        expect(setFolderExpanded(NESTED_TREE_ITEMS, 'Outer', false)).toBe(NESTED_TREE_ITEMS);
    });

    it('expandFoldersAroundTreeItem opens every folder around the tree item, and no other', () => {
        const withDeepRevealed = expandFoldersAroundTreeItem(NESTED_TREE_ITEMS, 'Deep');
        expect(getIds(getVisibleTreeItemsFromTopToBottom(withDeepRevealed)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
        expect(getTreeItemById(withDeepRevealed, 'Other')).toMatchObject({ isExpanded: false });
    });

    it('discardUnsavedChangesOfEntry removes an entry that was never saved', () => {
        expect(Object.keys(discardUnsavedChangesOfEntry(NESTED_TREE_ITEMS, 'Root item')))
            .toEqual(['Outer', 'Inner', 'Deep', 'Nested', 'Other']);
    });

    it('discardUnsavedChangesOfEntry keeps an entry that was saved and then modified, as it was saved', () => {
        const treeItemsById = createTreeItemsById(createEntry('Order', ROOT_FOLDER, 'modified'));
        expect(getTreeItemById(discardUnsavedChangesOfEntry(treeItemsById, 'Order'), 'Order')).toMatchObject({ saveState: 'saved' });
    });

    it('discardUnsavedChangesOfEntry returns the same tree items for a saved entry and for a folder', () => {
        const treeItemsById = createTreeItemsById(createEntry('Order', ROOT_FOLDER, 'saved'), createFolder('Sales'));
        expect(discardUnsavedChangesOfEntry(treeItemsById, 'Order')).toBe(treeItemsById);
        expect(discardUnsavedChangesOfEntry(treeItemsById, 'Sales')).toBe(treeItemsById);
    });
});
