// The rules about the tree items of a tree: order, names in a folder, new items, moves, unsaved changes.
// Pure functions, tested without a page. The trees are built, and read back, by the NAMES of the tree items
// (see build-tree-items-for-tests.ts).
import { describe, expect, it } from 'vitest';
import {
    buildTreeItemsById, entryToBuild, folderToBuild, getIdOfEntryNamed, getIdOfFolderNamed, getIdOfTreeItemNamed,
    getNamesInTree, getNamesOfTreeItems, getTreeItemNamed, toTreeItemName,
} from './build-tree-items-for-tests';
import {
    addOrReplaceTreeItem, canTreeItemMoveToFolder, closeFolder, createNewTreeItem, discardUnsavedChangesOfEntry,
    expandFoldersAroundTreeItem, getAccessibleTreeItemName, getDestinationFolderId, getEntryById, getFolderContents,
    getNameAlreadyExistsMessage, getReasonTreeItemCannotMoveToFolder, getTreeItemById, getVisibleTreeItemsFromTopToBottom,
    hasUnsavedChanges, isEntryRemovedWhenItsTabCloses, isNameUsedInFolder, isTreeItemInsideOrSameAs, moveTreeItemToFolder,
    NO_TAB, NO_TREE_ITEMS, openFolder, parseNameOfNewTreeItem, removeTreeItemAndItsContents, ROOT_FOLDER, type SaveState,
} from './tree-items';

// The tree that most tests use. Every folder is closed.
//
// Outer
// ├─ Inner
// │  └─ Deep
// └─ Nested
// Other
// Root item
const NESTED_TREE_ITEMS = buildTreeItemsById(
    folderToBuild('Outer'),
    folderToBuild('Inner', 'Outer'),
    entryToBuild('Deep', 'Inner'),
    entryToBuild('Nested', 'Outer'),
    folderToBuild('Other'),
    entryToBuild('Root item'),
);
const ID_OF_OUTER = getIdOfFolderNamed(NESTED_TREE_ITEMS, 'Outer');
const ID_OF_INNER = getIdOfFolderNamed(NESTED_TREE_ITEMS, 'Inner');
const ID_OF_OTHER = getIdOfFolderNamed(NESTED_TREE_ITEMS, 'Other');
const ID_OF_DEEP = getIdOfEntryNamed(NESTED_TREE_ITEMS, 'Deep');
const ID_OF_ROOT_ITEM = getIdOfEntryNamed(NESTED_TREE_ITEMS, 'Root item');

// ---------------------------------------------------------------------------------------------------------------------

describe('getAccessibleTreeItemName', () => {
    const getAccessibleNameOfEntryWithSaveState = (saveState: SaveState) =>
        getAccessibleTreeItemName(getTreeItemNamed(buildTreeItemsById(entryToBuild('Order', null, saveState)), 'Order'));

    it('gives the name and kind, and says when the tree item is unsaved', () => {
        expect(getAccessibleNameOfEntryWithSaveState('new')).toBe('Order, Composite, unsaved');
        expect(getAccessibleNameOfEntryWithSaveState('modified')).toBe('Order, Composite, unsaved');
        expect(getAccessibleNameOfEntryWithSaveState('saved')).toBe('Order, Composite');
    });

    it('never calls a folder unsaved: a folder has nothing to save', () => {
        const folder = getTreeItemNamed(NESTED_TREE_ITEMS, 'Other');
        expect(getAccessibleTreeItemName(folder)).toBe('Other, Folder');
        expect(hasUnsavedChanges(folder)).toBe(false);
    });
});

describe('getTreeItemById and getEntryById', () => {
    it('find a tree item at any depth', () => {
        expect(getTreeItemById(NESTED_TREE_ITEMS, ID_OF_DEEP).parentFolderId).toBe(ID_OF_INNER);
        expect(getEntryById(NESTED_TREE_ITEMS, ID_OF_DEEP).name).toBe('Deep');
    });

    it('fail for an id that is not in the tree, and say which ids the tree has', () => {
        expect(() => getTreeItemById(NESTED_TREE_ITEMS, 'folder-99'))
            .toThrow('No tree item "folder-99" in this tree, which has: folder-1, folder-2, entry-3, entry-4, folder-5, entry-6.');
        expect(() => getEntryById(NO_TREE_ITEMS, 'entry-99')).toThrow('No entry "entry-99" in this tree, which has: no tree item.');
    });
});

describe('getFolderContents', () => {
    it('separates folders from entries, and only looks directly inside the given folder', () => {
        const { folders, entries } = getFolderContents(NESTED_TREE_ITEMS, ID_OF_OUTER);
        expect(getNamesOfTreeItems(folders)).toEqual(['Inner']);
        expect(getNamesOfTreeItems(entries)).toEqual(['Nested']);
        expect(getNamesOfTreeItems(getFolderContents(NESTED_TREE_ITEMS, ROOT_FOLDER).folders)).toEqual(['Other', 'Outer']);
    });

    it('is nothing for a folder with nothing in it', () => {
        expect(getFolderContents(NESTED_TREE_ITEMS, ID_OF_OTHER)).toEqual({ folders: [], entries: [] });
    });

    it('sorts each group by name, ignoring case', () => {
        const treeItemsById = buildTreeItemsById(
            entryToBuild('beta'), entryToBuild('Alpha'), entryToBuild('gamma'), folderToBuild('zeta'), folderToBuild('Eta'));
        expect(getNamesOfTreeItems(getFolderContents(treeItemsById, ROOT_FOLDER).entries)).toEqual(['Alpha', 'beta', 'gamma']);
        expect(getNamesOfTreeItems(getFolderContents(treeItemsById, ROOT_FOLDER).folders)).toEqual(['Eta', 'zeta']);
    });

    it('sorts numbers in natural order', () => {
        const treeItemsById = buildTreeItemsById(entryToBuild('Item 10'), entryToBuild('item 2'), entryToBuild('Item 1'));
        expect(getNamesOfTreeItems(getFolderContents(treeItemsById, ROOT_FOLDER).entries)).toEqual(['Item 1', 'item 2', 'Item 10']);
    });

    it('gives the very same answer when asked twice about the same tree', () => {
        expect(getFolderContents(NESTED_TREE_ITEMS, ID_OF_OUTER)).toBe(getFolderContents(NESTED_TREE_ITEMS, ID_OF_OUTER));
    });
});

describe('getVisibleTreeItemsFromTopToBottom', () => {
    it('leaves out what is inside a closed folder', () => {
        expect(getNamesOfTreeItems(getVisibleTreeItemsFromTopToBottom(NESTED_TREE_ITEMS))).toEqual(['Other', 'Outer', 'Root item']);
    });

    it('lists what is inside an open folder right after it, at every level', () => {
        const withOuterAndInnerOpen = openFolder(openFolder(NESTED_TREE_ITEMS, ID_OF_OUTER), ID_OF_INNER);
        expect(getNamesOfTreeItems(getVisibleTreeItemsFromTopToBottom(withOuterAndInnerOpen)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
    });

    it('keeps an open folder inside a closed one hidden', () => {
        const withOnlyInnerOpen = openFolder(NESTED_TREE_ITEMS, ID_OF_INNER);
        expect(getNamesOfTreeItems(getVisibleTreeItemsFromTopToBottom(withOnlyInnerOpen))).toEqual(['Other', 'Outer', 'Root item']);
    });
});

describe('getDestinationFolderId', () => {
    it('is the root folder when aimed at no tree item, or at an item that is gone', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, null)).toBe(ROOT_FOLDER);
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, 'entry-99')).toBe(ROOT_FOLDER);
    });

    it('is the folder itself when aimed at a folder', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, ID_OF_INNER)).toBe(ID_OF_INNER);
    });

    it('is the folder that the entry is in when aimed at an entry: the root folder, for an entry directly in it', () => {
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, ID_OF_DEEP)).toBe(ID_OF_INNER);
        expect(getDestinationFolderId(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM)).toBe(ROOT_FOLDER);
    });
});

describe('isTreeItemInsideOrSameAs', () => {
    it('is true for the tree item itself and for anything inside it, however deep', () => {
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_OUTER)).toBe(true);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ID_OF_INNER, ID_OF_OUTER)).toBe(true);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ID_OF_DEEP, ID_OF_OUTER)).toBe(true);
    });

    it('is false for a folder around the tree item, another branch, and the root folder', () => {
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_INNER)).toBe(false);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ID_OF_OTHER, ID_OF_OUTER)).toBe(false);
        expect(isTreeItemInsideOrSameAs(NESTED_TREE_ITEMS, ROOT_FOLDER, ID_OF_OUTER)).toBe(false);
    });
});

describe('parseNameOfNewTreeItem', () => {
    const getErrorMessageForNameInRootFolder = (typedName: string) => {
        const parsingResult = parseNameOfNewTreeItem(NESTED_TREE_ITEMS, ROOT_FOLDER, typedName);
        return parsingResult.outcome === 'refused' ? parsingResult.errorMessage : 'The name was accepted.';
    };

    it('requires a name, and does not count the spaces around it', () => {
        expect(getErrorMessageForNameInRootFolder('')).toBe('Enter a name.');
        expect(getErrorMessageForNameInRootFolder('   ')).toBe('Enter a name.');
    });

    it('gives the name without the spaces around it, when the folder has no tree item of that name yet', () => {
        expect(parseNameOfNewTreeItem(NESTED_TREE_ITEMS, ROOT_FOLDER, '  New  ')).toEqual({ outcome: 'accepted', name: 'New' });
    });

    it('refuses a name already used in the folder, ignoring case, kind and the spaces around it', () => {
        expect(getErrorMessageForNameInRootFolder('root item')).toBe('"root item" already exists in this folder.');
        expect(getErrorMessageForNameInRootFolder('OTHER')).toBe('"OTHER" already exists in this folder.');
        expect(getErrorMessageForNameInRootFolder('  Root item  ')).toBe('"Root item" already exists in this folder.');
    });

    it('accepts a name used in another folder', () => {
        expect(parseNameOfNewTreeItem(NESTED_TREE_ITEMS, ID_OF_OUTER, 'Root item').outcome).toBe('accepted');
        expect(parseNameOfNewTreeItem(NESTED_TREE_ITEMS, ROOT_FOLDER, 'Nested').outcome).toBe('accepted');
    });
});

describe('isNameUsedInFolder and getNameAlreadyExistsMessage', () => {
    it('say whether a folder has a tree item of that name, and the sentence shown when it has', () => {
        expect(isNameUsedInFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, toTreeItemName('NESTED'))).toBe(true);
        expect(isNameUsedInFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, toTreeItemName('Deep'))).toBe(false);
        expect(getNameAlreadyExistsMessage(toTreeItemName('Nested'))).toBe('"Nested" already exists in this folder.');
    });
});

describe('getReasonTreeItemCannotMoveToFolder', () => {
    it('allows a move down, up, to the root folder, and sideways into another branch', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM, ID_OF_INNER)).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_DEEP, ID_OF_OUTER)).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_DEEP, ROOT_FOLDER)).toBeNull();
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_INNER, ID_OF_OTHER)).toBeNull();
    });

    it('refuses the folder the tree item is already in', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_DEEP, ID_OF_INNER)).toBe('already-in-that-folder');
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM, ROOT_FOLDER)).toBe('already-in-that-folder');
    });

    it('refuses to put a folder into itself or into anything inside it', () => {
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_OUTER)).toBe('folder-into-itself');
        expect(getReasonTreeItemCannotMoveToFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_INNER)).toBe('folder-into-itself');
    });

    it('refuses a folder that already has a tree item with that name, ignoring case', () => {
        const treeItemsById = buildTreeItemsById(folderToBuild('Other'), entryToBuild('ROOT ITEM', 'Other'), entryToBuild('Root item'));
        const reason = getReasonTreeItemCannotMoveToFolder(
            treeItemsById, getIdOfTreeItemNamed(treeItemsById, 'Root item'), getIdOfFolderNamed(treeItemsById, 'Other'));
        expect(reason).toBe('name-already-exists');
    });

    it('canTreeItemMoveToFolder says the same thing as a yes or a no', () => {
        expect(canTreeItemMoveToFolder(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM, ID_OF_INNER)).toBe(true);
        expect(canTreeItemMoveToFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_INNER)).toBe(false);
    });
});

describe('createNewTreeItem', () => {
    it('creates an entry that was never saved and has no tab, with an id made of its number', () => {
        expect(createNewTreeItem(1, 'composite', toTreeItemName('Order'), ID_OF_OUTER)).toEqual(
            { id: 'entry-1', name: 'Order', parentFolderId: ID_OF_OUTER, kind: 'composite', saveState: 'new', tab: NO_TAB });
    });

    it('creates a folder that is closed, and has no save state', () => {
        expect(createNewTreeItem(2, 'folder', toTreeItemName('Sales'), ROOT_FOLDER))
            .toEqual({ id: 'folder-2', name: 'Sales', parentFolderId: ROOT_FOLDER, kind: 'folder', isExpanded: false });
    });
});

describe('the functions that change the tree items', () => {
    it('never touch the tree items they are given', () => {
        const treeItemsBefore = structuredClone(NESTED_TREE_ITEMS);
        addOrReplaceTreeItem(NESTED_TREE_ITEMS, createNewTreeItem(7, 'composite', toTreeItemName('New'), ROOT_FOLDER));
        removeTreeItemAndItsContents(NESTED_TREE_ITEMS, ID_OF_OUTER);
        discardUnsavedChangesOfEntry(NESTED_TREE_ITEMS, ID_OF_DEEP);
        moveTreeItemToFolder(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM, ID_OF_OTHER);
        openFolder(NESTED_TREE_ITEMS, ID_OF_OUTER);
        expandFoldersAroundTreeItem(NESTED_TREE_ITEMS, ID_OF_DEEP);
        expect(NESTED_TREE_ITEMS).toEqual(treeItemsBefore);
    });

    it('addOrReplaceTreeItem adds a tree item, or replaces the one with the same id', () => {
        const newEntry = createNewTreeItem(7, 'composite', toTreeItemName('New'), ID_OF_OTHER);
        expect(getTreeItemById(addOrReplaceTreeItem(NESTED_TREE_ITEMS, newEntry), newEntry.id).parentFolderId).toBe(ID_OF_OTHER);

        const rootItemPutInOther = { ...getTreeItemById(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM), parentFolderId: ID_OF_OTHER };
        const withRootItemReplaced = addOrReplaceTreeItem(NESTED_TREE_ITEMS, rootItemPutInOther);
        expect(getTreeItemById(withRootItemReplaced, ID_OF_ROOT_ITEM).parentFolderId).toBe(ID_OF_OTHER);
        expect(getNamesInTree(withRootItemReplaced)).toEqual(getNamesInTree(NESTED_TREE_ITEMS));
    });

    it('removeTreeItemAndItsContents removes an entry', () => {
        expect(getNamesInTree(removeTreeItemAndItsContents(NESTED_TREE_ITEMS, ID_OF_ROOT_ITEM)))
            .toEqual(['Deep', 'Inner', 'Nested', 'Other', 'Outer']);
    });

    it('removeTreeItemAndItsContents removes a folder with everything in it', () => {
        expect(getNamesInTree(removeTreeItemAndItsContents(NESTED_TREE_ITEMS, ID_OF_OUTER))).toEqual(['Other', 'Root item']);
    });

    it('moveTreeItemToFolder puts the tree item in the folder, and a folder takes what it contains along', () => {
        const withOuterMoved = moveTreeItemToFolder(NESTED_TREE_ITEMS, ID_OF_OUTER, ID_OF_OTHER);
        expect(getTreeItemById(withOuterMoved, ID_OF_OUTER).parentFolderId).toBe(ID_OF_OTHER);
        expect(getTreeItemById(withOuterMoved, ID_OF_INNER).parentFolderId).toBe(ID_OF_OUTER);

        const withDeepMovedToRootFolder = moveTreeItemToFolder(NESTED_TREE_ITEMS, ID_OF_DEEP, ROOT_FOLDER);
        expect(getTreeItemById(withDeepMovedToRootFolder, ID_OF_DEEP).parentFolderId).toBe(ROOT_FOLDER);
    });

    it('openFolder opens a folder, and closeFolder closes it again', () => {
        const withOuterOpen = openFolder(NESTED_TREE_ITEMS, ID_OF_OUTER);
        expect(getTreeItemById(withOuterOpen, ID_OF_OUTER)).toMatchObject({ isExpanded: true });
        expect(getTreeItemById(closeFolder(withOuterOpen, ID_OF_OUTER), ID_OF_OUTER)).toMatchObject({ isExpanded: false });
    });

    it('openFolder and closeFolder return the same tree items when there is nothing to change', () => {
        expect(openFolder(NESTED_TREE_ITEMS, ROOT_FOLDER)).toBe(NESTED_TREE_ITEMS); // the root folder is always open
        expect(openFolder(NESTED_TREE_ITEMS, 'folder-99')).toBe(NESTED_TREE_ITEMS); // the tree has no such folder
        expect(closeFolder(NESTED_TREE_ITEMS, ID_OF_OUTER)).toBe(NESTED_TREE_ITEMS); // closed already
        expect(closeFolder(NESTED_TREE_ITEMS, 'folder-99')).toBe(NESTED_TREE_ITEMS);

        const withOuterOpen = openFolder(NESTED_TREE_ITEMS, ID_OF_OUTER);
        expect(openFolder(withOuterOpen, ID_OF_OUTER)).toBe(withOuterOpen); // open already
    });

    it('expandFoldersAroundTreeItem opens every folder around the tree item, and no other', () => {
        const withDeepRevealed = expandFoldersAroundTreeItem(NESTED_TREE_ITEMS, ID_OF_DEEP);
        expect(getNamesOfTreeItems(getVisibleTreeItemsFromTopToBottom(withDeepRevealed)))
            .toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Root item']);
        expect(getTreeItemById(withDeepRevealed, ID_OF_OTHER)).toMatchObject({ isExpanded: false });
    });
});

describe('discardUnsavedChangesOfEntry and isEntryRemovedWhenItsTabCloses', () => {
    const discardUnsavedChangesOfOnlyEntry = (saveState: SaveState) => {
        const treeItemsBefore = buildTreeItemsById(entryToBuild('Order', null, saveState));
        const idOfOrder = getIdOfEntryNamed(treeItemsBefore, 'Order');
        return {
            treeItemsBefore,
            treeItemsAfter: discardUnsavedChangesOfEntry(treeItemsBefore, idOfOrder),
            isRemovedWhenItsTabCloses: isEntryRemovedWhenItsTabCloses(getEntryById(treeItemsBefore, idOfOrder)),
        };
    };

    it('remove an entry that was never saved', () => {
        const { treeItemsAfter, isRemovedWhenItsTabCloses } = discardUnsavedChangesOfOnlyEntry('new');
        expect(getNamesInTree(treeItemsAfter)).toEqual([]);
        expect(isRemovedWhenItsTabCloses).toBe(true);
    });

    it('keep an entry that was saved and then modified, as it was saved', () => {
        const { treeItemsAfter, isRemovedWhenItsTabCloses } = discardUnsavedChangesOfOnlyEntry('modified');
        expect(getTreeItemNamed(treeItemsAfter, 'Order')).toMatchObject({ saveState: 'saved' });
        expect(isRemovedWhenItsTabCloses).toBe(false);
    });

    it('return the same tree items for an entry that has nothing to save', () => {
        const { treeItemsBefore, treeItemsAfter, isRemovedWhenItsTabCloses } = discardUnsavedChangesOfOnlyEntry('saved');
        expect(treeItemsAfter).toBe(treeItemsBefore);
        expect(isRemovedWhenItsTabCloses).toBe(false);
    });
});

describe('the helpers that find a tree item by name, for the tests', () => {
    it('say which names the tree has when it has no tree item of that name', () => {
        expect(() => getTreeItemNamed(NESTED_TREE_ITEMS, 'Missing')).toThrow(
            'The test asks for the tree item named "Missing", and the tree has: "Outer", "Inner", "Deep", "Nested", "Other", "Root item".');
        expect(() => getTreeItemNamed(NO_TREE_ITEMS, 'Missing')).toThrow('and the tree has: no tree item.');
    });

    it('say so when a folder is asked for and the name is the name of an entry, and the other way around', () => {
        expect(() => getIdOfFolderNamed(NESTED_TREE_ITEMS, 'Deep'))
            .toThrow('The test asks for the folder named "Deep", and "Deep" is an entry (entry-3).');
        expect(() => getIdOfEntryNamed(NESTED_TREE_ITEMS, 'Outer'))
            .toThrow('The test asks for the entry named "Outer", and "Outer" is a folder (folder-1).');
    });
});
