/**
 * Builds trees for the unit tests of this folder, and finds tree items in them BY NAME.
 *
 * A test describes the tree it needs with names ("the entry Deep, in the folder Inner"), and reads results
 * back as names. The ids (`folder-1`, `entry-2`, ...) would make the tests hard to read, so
 * `getIdOfTreeItemNamed` and its two siblings turn a name into the id that a function under test asks for.
 *
 * The trees are built with the domain's own functions (`parseTypedName`, `createNewTreeItem`,
 * `addOrReplaceTreeItem`, `getTreeItemNumberAfter`), so a test can't start from a tree item that the
 * application could not have made.
 * There is one exception: nothing can be saved in the prototype yet, so a save state other than 'new'
 * is written into the entry after it is created.
 *
 * This file is for tests only: nothing of the application imports it.
 */
import { parseTypedName, type TreeItemName } from './tree-item-names';
import {
    addOrReplaceTreeItem, createNewTreeItem, FIRST_TREE_ITEM_NUMBER, getTreeItemNumberAfter, isEntry, isFolder, NO_TREE_ITEMS,
    ROOT_FOLDER,
    type EntryId, type FolderId, type SaveState, type TreeItem, type TreeItemId, type TreeItemNumber, type TreeItemsById,
} from './tree-items';

/** The name that a text is, for a text that the test knows to be a name. Throws when it is not one. */
export function toTreeItemName(text: string): TreeItemName {
    const parsingResult = parseTypedName(text);
    if (parsingResult.outcome === 'refused') {
        throw new Error(`The test uses "${text}" as the name of a tree item, and it is not one: ${parsingResult.errorMessage}`);
    }
    return parsingResult.name;
}

/**
 * The number of the tree item that is created at this position: 1 for the first, 2 for the second.
 * It is counted the way the application counts, from the first number on, so the test needs no cast.
 */
export function getNumberOfTreeItemCreatedAtPosition(position: number): TreeItemNumber {
    return position <= 1 ? FIRST_TREE_ITEM_NUMBER : getTreeItemNumberAfter(getNumberOfTreeItemCreatedAtPosition(position - 1));
}

/** A tree item for a test to build: what it is, its name, and the name of the folder it is in. */
export interface TreeItemToBuild {
    readonly kind: 'folder' | 'composite';
    readonly name: string;
    /** The name of the folder that the tree item is in, which must come earlier in the list; `null` for the root folder. */
    readonly nameOfParentFolder: string | null;
    /** The save state of an entry. A folder has none: the value is not read for a folder. */
    readonly saveState: SaveState;
}

/** A collapsed folder to build. @param nameOfParentFolder the folder it is in; left out, it is directly in the root folder. */
export function folderToBuild(name: string, nameOfParentFolder: string | null = null): TreeItemToBuild {
    return { kind: 'folder', name, nameOfParentFolder, saveState: 'new' };
}

/** An entry (a composite) to build. @param nameOfParentFolder the folder it is in; left out, it is directly in the root folder. */
export function entryToBuild(name: string, nameOfParentFolder: string | null = null, saveState: SaveState = 'new'): TreeItemToBuild {
    return { kind: 'composite', name, nameOfParentFolder, saveState };
}

/**
 * The tree made of these tree items. They are numbered in the order they are given: the first is
 * "folder-1" or "entry-1", the second "folder-2" or "entry-2", and so on.
 */
export function buildTreeItemsById(...treeItemsToBuild: readonly TreeItemToBuild[]): TreeItemsById {
    return treeItemsToBuild.reduce<TreeItemsById>((treeItemsById, treeItemToBuild, index) => {
        const parentFolderId = treeItemToBuild.nameOfParentFolder === null
            ? ROOT_FOLDER
            : getIdOfFolderNamed(treeItemsById, treeItemToBuild.nameOfParentFolder);
        const newTreeItem = createNewTreeItem(
            getNumberOfTreeItemCreatedAtPosition(index + 1), treeItemToBuild.kind, toTreeItemName(treeItemToBuild.name), parentFolderId);
        return addOrReplaceTreeItem(
            treeItemsById,
            isEntry(newTreeItem) ? { ...newTreeItem, saveState: treeItemToBuild.saveState } : newTreeItem,
        );
    }, NO_TREE_ITEMS);
}

/** The tree item of the tree that has exactly this name. Throws, saying which names the tree has, when there is none. */
export function getTreeItemNamed(treeItemsById: TreeItemsById, name: string): TreeItem {
    const treeItems = Object.values(treeItemsById);
    const treeItem = treeItems.find(possibleTreeItem => possibleTreeItem.name === name);
    if (!treeItem) {
        const namesInTree = treeItems.map(treeItemOfTree => `"${treeItemOfTree.name}"`).join(', ');
        throw new Error(`The test asks for the tree item named "${name}", and the tree has: ${namesInTree || 'no tree item'}.`);
    }
    return treeItem;
}

export function getIdOfTreeItemNamed(treeItemsById: TreeItemsById, name: string): TreeItemId {
    return getTreeItemNamed(treeItemsById, name).id;
}

/** The id of the folder with this name. Throws when the tree item of that name is an entry. */
export function getIdOfFolderNamed(treeItemsById: TreeItemsById, name: string): FolderId {
    const treeItem = getTreeItemNamed(treeItemsById, name);
    if (!isFolder(treeItem)) {
        throw new Error(`The test asks for the folder named "${name}", and "${name}" is an entry (${treeItem.id}).`);
    }
    return treeItem.id;
}

/** The id of the entry with this name. Throws when the tree item of that name is a folder. */
export function getIdOfEntryNamed(treeItemsById: TreeItemsById, name: string): EntryId {
    const treeItem = getTreeItemNamed(treeItemsById, name);
    if (!isEntry(treeItem)) {
        throw new Error(`The test asks for the entry named "${name}", and "${name}" is a folder (${treeItem.id}).`);
    }
    return treeItem.id;
}

/** The names of these tree items, in the order they are given. */
export function getNamesOfTreeItems(treeItems: readonly TreeItem[]): readonly string[] {
    return treeItems.map(treeItem => treeItem.name);
}

/** The names of every tree item of the tree, sorted, so that a test can say what a tree is left with. */
export function getNamesInTree(treeItemsById: TreeItemsById): readonly string[] {
    return getNamesOfTreeItems(Object.values(treeItemsById)).toSorted();
}
