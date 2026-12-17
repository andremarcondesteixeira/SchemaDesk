/**
 * The tree items of one tree, and every rule about them: how they are ordered, which names are allowed,
 * what a new tree item is like, what can be moved where, what happens to what was not saved.
 *
 * HOW A TREE IS STORED
 *
 * A tree is not stored as folders that contain lists of children. It is stored flat: one object holding every
 * tree item of the tree by its id (`TreeItemsById`). Each item says which folder it is in (`parentFolderId`).
 * What a folder contains is worked out by looking for the tree items whose `parentFolderId` is that folder's id.
 * Stored this way, moving a tree item is changing one property, and finding an item never needs a search.
 *
 * EVERYTHING HERE IS PURE
 *
 * No function in this file changes an object it was given, and none touches the page. A function that
 * "changes" the tree (`addOrReplaceTreeItem`, `moveTreeItemToFolder`, ...) returns a NEW `TreeItemsById` and leaves
 * the one it received exactly as it was. This is what lets the rest of the code compare two states with `===`
 * to know whether anything changed.
 */
import { TREE_ITEM_KIND_LABELS, type EntryKind, type TreeItemKind } from './tree-item-kinds';

// ---------------------------------------------------------------------------------------------------------------------
// The data
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The root folder of a tree: the folder that contains everything in the tree. Every tree item is inside it,
 * directly or through the folders it is in.
 *
 * IT IS A FOLDER. Tree items are added to it and moved into it and out of it, and two items that are directly
 * in it can't have the same name, exactly as in any other folder. Its name is the name of its layer:
 * the root folder of the Schema layer is "Schema", the root folder of the Data layer is "Data" (see layers.ts).
 *
 * IT IS NOT A TREE ITEM, and that is all that sets it apart from the folders of type `Folder`:
 *   - it is not in `TreeItemsById`, and it has no row of its own in the tree;
 *   - it is in no folder itself, so it can't be moved;
 *   - it is always open, and it can't be renamed or removed.
 *
 * Each tree has its own root folder. A tree is always handled on its own (a `TreeItemsById` holds one tree),
 * so one value is enough to say "the root folder of this tree": `ROOT_FOLDER`, which is `null`.
 * It is the value of `parentFolderId` for a tree item that is directly in the root folder.
 * Written with a name instead of a bare `null`, so that the code says what it means.
 */
export const ROOT_FOLDER = null;

/** The folder a tree item is directly in: the id of a `Folder` of the same tree, or `ROOT_FOLDER`. */
export type ParentFolderId = string | typeof ROOT_FOLDER;

/**
 * Whether an entry has something that is not saved yet.
 *
 *   - 'new':      created and never saved. Closing its tab removes it from the tree.
 *   - 'modified': saved at some point, then changed. Closing its tab drops the changes and keeps the entry.
 *   - 'saved':    nothing to save.
 *
 * Saving does not exist in the prototype yet, so today every entry stays 'new'.
 */
export type SaveState = 'new' | 'modified' | 'saved';

/** What every tree item has, whatever its kind. */
interface TreeItemBase {
    /** Unique among all the tree items of both layers, and never reused. Also the id of the item's element in the page. */
    readonly id: string;
    /** The name the user typed, without the spaces around it. */
    readonly name: string;
    /** The folder this tree item is directly in. */
    readonly parentFolderId: ParentFolderId;
}

/**
 * A tree item that contains other items. Folders only organize entries, so they have nothing to save.
 * (The root folder of the tree is a folder too, but it is not a tree item: see `ROOT_FOLDER`.)
 */
export interface Folder extends TreeItemBase {
    readonly kind: 'folder';
    /** Whether the folder is open, showing what it contains. */
    readonly isExpanded: boolean;
}

/** Any tree item that is not a folder. An entry opens in a tab of the main panel. */
export interface Entry extends TreeItemBase {
    readonly kind: EntryKind;
    readonly saveState: SaveState;
}

export type TreeItem = Folder | Entry;

/** Every tree item of one tree, each stored under its own id. See "How a tree is stored" at the top of this file. */
export type TreeItemsById = Readonly<Record<string, TreeItem>>;

// ---------------------------------------------------------------------------------------------------------------------
// Questions about one tree item
// ---------------------------------------------------------------------------------------------------------------------

export function isFolder(treeItem: TreeItem): treeItem is Folder {
    return treeItem.kind === 'folder';
}

/** True for an entry that is new or modified. Always false for a folder: a folder has nothing to save. */
export function hasUnsavedChanges(treeItem: TreeItem): boolean {
    return !isFolder(treeItem) && treeItem.saveState !== 'saved';
}

/**
 * The name that assistive technology (a screen reader) announces for a tree item, wherever the item is shown:
 * "Order, Composite", or "Order, Composite, unsaved" for an entry with unsaved changes.
 * The tree row and the entry's tab use the same text, so that they are recognized as the same thing.
 */
export function getAccessibleTreeItemName(treeItem: TreeItem): string {
    const nameAndKind = `${treeItem.name}, ${TREE_ITEM_KIND_LABELS[treeItem.kind]}`;
    return hasUnsavedChanges(treeItem) ? `${nameAndKind}, unsaved` : nameAndKind;
}

/**
 * The tree item with this id. Throws when there is none.
 *
 * It throws rather than return `undefined` because an unknown id is a bug in the code, never something the user
 * did: the page only ever sends the ids of tree items it is showing. Failing at once makes such a bug easy to find.
 */
export function getTreeItemById(treeItemsById: TreeItemsById, treeItemId: string): TreeItem {
    const treeItem = treeItemsById[treeItemId];
    if (!treeItem) {
        throw new Error(`No tree item "${treeItemId}" in this tree.`);
    }
    return treeItem;
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions about how tree items are arranged
// ---------------------------------------------------------------------------------------------------------------------

/** What is directly inside one folder, already in the order it is displayed. */
export interface FolderContents {
    readonly folders: Folder[];
    readonly entries: Entry[];
}

/**
 * Puts names in the order people expect: "tree item 2" before "Item 10" (numbers are compared as numbers),
 * and upper and lower case mixed together rather than all capitals first.
 */
const nameSortingCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * What is directly inside a folder (the root folder included), in display order:
 * the folders first, then the entries, each group sorted by name.
 * It does not look inside the folders it finds: see `getVisibleTreeItemsFromTopToBottom` for that.
 */
export function getFolderContents(treeItemsById: TreeItemsById, parentFolderId: ParentFolderId): FolderContents {
    const treeItemsInFolder = Object.values(treeItemsById)
        .filter(treeItem => treeItem.parentFolderId === parentFolderId)
        .toSorted((firstTreeItem, secondTreeItem) => nameSortingCollator.compare(firstTreeItem.name, secondTreeItem.name));
    return {
        folders: treeItemsInFolder.filter(isFolder),
        entries: treeItemsInFolder.filter((treeItem): treeItem is Entry => !isFolder(treeItem)),
    };
}

/**
 * Every tree item the user can see right now, in one flat list from top to bottom.
 * What is inside a closed folder is left out, at every depth. What is inside an open folder comes
 * right after the folder itself.
 *
 * The arrow keys move through this list: "down" is the next element of it, "up" the previous one.
 *
 * @param parentFolderId where to start. Callers leave it out to get the whole tree; the function passes it
 *                       to itself to walk into each open folder.
 */
export function getVisibleTreeItemsFromTopToBottom(
    treeItemsById: TreeItemsById,
    parentFolderId: ParentFolderId = ROOT_FOLDER,
): TreeItem[] {
    const { folders, entries } = getFolderContents(treeItemsById, parentFolderId);
    return [
        ...folders.flatMap(folder => [
            folder,
            ...(folder.isExpanded ? getVisibleTreeItemsFromTopToBottom(treeItemsById, folder.id) : []),
        ]),
        ...entries,
    ];
}

/**
 * The folder that receives something aimed at a given tree item. Two things are "aimed at an item":
 * a new tree item created while that item is the tree's current one, and a dragged item dropped on that item's row.
 *
 *   - Aimed at a folder: it goes INTO that folder.
 *   - Aimed at an entry: it goes NEXT TO that entry, so into the folder the entry is in.
 *   - Aimed at no tree item (`null`), or at an item that no longer exists: it goes directly into the root folder.
 */
export function getDestinationFolderId(treeItemsById: TreeItemsById, targetTreeItemId: string | null): ParentFolderId {
    const targetTreeItem = targetTreeItemId === null ? undefined : treeItemsById[targetTreeItemId];
    if (!targetTreeItem) {
        return ROOT_FOLDER;
    }
    return isFolder(targetTreeItem) ? targetTreeItem.id : targetTreeItem.parentFolderId;
}

/**
 * Whether the first tree item IS the second item, or is somewhere inside it, however many folders deep.
 *
 * Used to refuse moving a folder into itself, to find everything that goes away with a removed folder,
 * and to keep a dragged folder from opening itself.
 *
 * @param treeItemId              the tree item to look for. `ROOT_FOLDER` is accepted, and is inside nothing.
 * @param possibleContainerId the tree item that may contain it.
 */
export function isTreeItemInsideOrSameAs(
    treeItemsById: TreeItemsById,
    treeItemId: ParentFolderId,
    possibleContainerId: string,
): boolean {
    // Walk up from the tree item, one folder at a time, until the container is met or the root folder is reached
    let currentId = treeItemId;
    while (currentId !== ROOT_FOLDER) {
        if (currentId === possibleContainerId) {
            return true;
        }
        currentId = getTreeItemById(treeItemsById, currentId).parentFolderId;
    }
    return false;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about names
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Whether two names are "the same name": whether they differ at most by upper and lower case.
 * "order" and "Order" are the same name; "Cafe" and "Café" are two names.
 *
 * Two things are done to each name before the two are compared:
 *
 *   - `toLowerCase()` removes the difference between upper and lower case.
 *   - `normalize('NFC')` gives every letter a single way of being stored. The same letter can be stored
 *     in two ways (é as one character, or as e followed by a separate accent character); what the user
 *     typed and sees is the same name either way, so it must count as the same name here.
 *
 * Everything else makes two names different, on purpose. The browser's own comparison of text
 * (`Intl.Collator`) is not used here: it also treats as equal some characters that only resemble each other
 * (the two Japanese syllabaries, "2" and "²"), and what it treats as equal changes with the language
 * of the browser, so a name could be accepted on one computer and refused on another.
 */
function areNamesTheSame(firstName: string, secondName: string): boolean {
    const getFormToCompare = (name: string) => name.toLowerCase().normalize('NFC');
    return getFormToCompare(firstName) === getFormToCompare(secondName);
}

/**
 * The name a tree item is stored under, for a name as the user typed it: the same text, without the spaces
 * around it. " Order " and "Order" are one name, and a name made of spaces alone is no name at all.
 *
 * Every function of this file that is given a typed name starts by calling this, so that the code
 * that handles the name input never has to know the rule.
 */
function getNameWithoutSpacesAround(typedName: string): string {
    return typedName.trim();
}

/**
 * Why a name can't be given to a tree item in a folder, as a sentence to show the user.
 * Returns `null` when the name is fine.
 *
 * The rules: a name is required, and two tree items in the same folder can't have the same name,
 * whatever their kinds. The same name in two different folders is fine.
 *
 * @param typedName the name to check, exactly as the user typed it. The spaces around it do not count.
 */
export function getNameErrorMessage(
    treeItemsById: TreeItemsById,
    parentFolderId: ParentFolderId,
    typedName: string,
): string | null {
    const name = getNameWithoutSpacesAround(typedName);
    if (!name) {
        return 'Enter a name.';
    }
    const isNameAlreadyUsedInFolder = Object.values(treeItemsById).some(treeItem =>
        treeItem.parentFolderId === parentFolderId && areNamesTheSame(treeItem.name, name));
    return isNameAlreadyUsedInFolder ? getNameAlreadyExistsMessage(name) : null;
}

/** The sentence shown when a folder already has a tree item with this name. */
export function getNameAlreadyExistsMessage(name: string): string {
    return `"${name}" already exists in this folder.`;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about moving a tree item to another folder
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Why a tree item can't be moved into a folder.
 *
 *   - 'already-in-that-folder': the tree item is in that folder already, so there is nothing to do.
 *   - 'folder-into-itself':     the destination is the dragged folder itself, or is inside it.
 *   - 'name-already-exists':    the destination already has a tree item with the same name.
 *
 * Only the last one is explained to the user. The first two are simply not offered as places to drop.
 */
export type ReasonTreeItemCannotMove = 'already-in-that-folder' | 'folder-into-itself' | 'name-already-exists';

/** Why the tree item can't be moved into the folder. Returns `null` when it can. */
export function getReasonTreeItemCannotMoveToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: string,
    destinationFolderId: ParentFolderId,
): ReasonTreeItemCannotMove | null {
    const treeItem = getTreeItemById(treeItemsById, treeItemId);
    if (treeItem.parentFolderId === destinationFolderId) {
        return 'already-in-that-folder';
    }
    if (isTreeItemInsideOrSameAs(treeItemsById, destinationFolderId, treeItemId)) {
        return 'folder-into-itself';
    }
    return getNameErrorMessage(treeItemsById, destinationFolderId, treeItem.name) === null ? null : 'name-already-exists';
}

export function canTreeItemMoveToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: string,
    destinationFolderId: ParentFolderId,
): boolean {
    return getReasonTreeItemCannotMoveToFolder(treeItemsById, treeItemId, destinationFolderId) === null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about a new tree item
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A new tree item, as it is right after the user named it.
 *
 *   - Its name is the name that was typed, without the spaces around it.
 *   - A new ENTRY has never been saved: its save state is 'new'.
 *   - A new FOLDER starts closed: it is empty, so opening it would show nothing.
 *
 * The tree item is not in a tree yet: `addOrReplaceTreeItem` puts it in one.
 * This does not check that the name is allowed in that folder: callers ask `getNameErrorMessage` first.
 *
 * @param id        unique among the tree items of both layers. The caller chooses it, because the caller is
 *                  the one that knows which ids were given already (see `nextTreeItemNumber` in the state).
 * @param typedName the name exactly as the user typed it.
 */
export function createNewTreeItem(
    id: string,
    treeItemKind: TreeItemKind,
    typedName: string,
    parentFolderId: ParentFolderId,
): TreeItem {
    const name = getNameWithoutSpacesAround(typedName);
    return treeItemKind === 'folder'
        ? { id, name, parentFolderId, kind: 'folder', isExpanded: false }
        : { id, name, parentFolderId, kind: treeItemKind, saveState: 'new' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Changes. Each returns a new TreeItemsById; the one it was given stays as it was.
// ---------------------------------------------------------------------------------------------------------------------

/** The tree items plus this one. If an item with the same id is there already, this one takes its place. */
export function addOrReplaceTreeItem(treeItemsById: TreeItemsById, treeItem: TreeItem): TreeItemsById {
    return { ...treeItemsById, [treeItem.id]: treeItem };
}

/** The tree items without this one. If it is a folder, everything inside it goes away with it, at every depth. */
export function removeTreeItemAndItsContents(treeItemsById: TreeItemsById, removedTreeItemId: string): TreeItemsById {
    const remainingTreeItems = Object.entries(treeItemsById)
        .filter(([treeItemId]) => !isTreeItemInsideOrSameAs(treeItemsById, treeItemId, removedTreeItemId));
    return Object.fromEntries(remainingTreeItems);
}

/**
 * The tree items, with the item now in another folder. A folder takes everything inside it along,
 * because what it contains points at the folder, not at where the folder is.
 *
 * This does not check that the move is allowed: callers ask `canTreeItemMoveToFolder` first.
 */
export function moveTreeItemToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: string,
    destinationFolderId: ParentFolderId,
): TreeItemsById {
    const movedTreeItem = { ...getTreeItemById(treeItemsById, treeItemId), parentFolderId: destinationFolderId };
    return addOrReplaceTreeItem(treeItemsById, movedTreeItem);
}

/**
 * The tree items, with one folder open or closed.
 *
 * Returns the very same object when there is nothing to change: the folder is already that way,
 * the id is `ROOT_FOLDER` (the root folder is always open), or the id is not a folder's.
 * Callers rely on this to pass any destination without checking what it is first.
 */
export function setFolderExpanded(treeItemsById: TreeItemsById, folderId: ParentFolderId, isExpanded: boolean): TreeItemsById {
    const treeItem = folderId === ROOT_FOLDER ? undefined : treeItemsById[folderId];
    if (!treeItem || !isFolder(treeItem) || treeItem.isExpanded === isExpanded) {
        return treeItemsById;
    }
    return addOrReplaceTreeItem(treeItemsById, { ...treeItem, isExpanded });
}

/**
 * The tree items, with every folder around one item open, so that the item can be seen in the tree.
 * The tree item itself is not opened or closed, and no other folder is touched.
 */
export function expandFoldersAroundTreeItem(treeItemsById: TreeItemsById, treeItemId: string): TreeItemsById {
    let treeItemsWithFoldersExpanded = treeItemsById;
    // Walk up from the tree item's folder to the root folder, opening each folder on the way
    let folderId = getTreeItemById(treeItemsById, treeItemId).parentFolderId;
    while (folderId !== ROOT_FOLDER) {
        treeItemsWithFoldersExpanded = setFolderExpanded(treeItemsWithFoldersExpanded, folderId, true);
        folderId = getTreeItemById(treeItemsById, folderId).parentFolderId;
    }
    return treeItemsWithFoldersExpanded;
}

/**
 * The tree items, after what was not saved in one entry is thrown away. This is the rule that `SaveState` states:
 *
 *   - an entry that was never saved ('new') is removed from the tree altogether;
 *   - an entry that was saved before and changed since ('modified') goes back to how it was saved;
 *   - an entry with nothing to save ('saved') stays as it is, and so does a folder, which never has
 *     anything to save. The very same object is returned then.
 *
 * (Nothing can be saved in the prototype yet, so today every entry is a 'new' one, and is removed.)
 */
export function discardUnsavedChangesOfEntry(treeItemsById: TreeItemsById, entryId: string): TreeItemsById {
    const entry = getTreeItemById(treeItemsById, entryId);
    if (isFolder(entry) || entry.saveState === 'saved') {
        return treeItemsById;
    }
    return entry.saveState === 'new'
        ? removeTreeItemAndItsContents(treeItemsById, entryId)
        : addOrReplaceTreeItem(treeItemsById, { ...entry, saveState: 'saved' });
}
