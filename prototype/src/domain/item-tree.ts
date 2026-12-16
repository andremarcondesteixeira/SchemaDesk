/**
 * The items of one tree, and every rule about them: how they are ordered, which names are allowed,
 * what a new item is like, what can be moved where, what happens to what was not saved.
 *
 * HOW A TREE IS STORED
 *
 * A tree is not stored as folders that contain lists of children. It is stored flat: one object holding every
 * item of the tree by its id (`ItemsById`). Each item says which folder it is in (`parentFolderId`).
 * What a folder contains is worked out by looking for the items whose `parentFolderId` is that folder's id.
 * Stored this way, moving an item is changing one property, and finding an item never needs a search.
 *
 * EVERYTHING HERE IS PURE
 *
 * No function in this file changes an object it was given, and none touches the page. A function that
 * "changes" the tree (`addOrReplaceItem`, `moveItemToFolder`, ...) returns a NEW `ItemsById` and leaves
 * the one it received exactly as it was. This is what lets the rest of the code compare two states with `===`
 * to know whether anything changed.
 */
import { ITEM_KIND_LABELS, type EntryKind, type ItemKind } from './item-kinds';

// ---------------------------------------------------------------------------------------------------------------------
// The data
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The root folder of a tree: the folder that contains everything in the tree. Every item is inside it,
 * directly or through the folders it is in.
 *
 * IT IS A FOLDER. Items are added to it and moved into it and out of it, and two items that are directly
 * in it can't have the same name, exactly as in any other folder. Its name is the name of its layer:
 * the root folder of the Schema layer is "Schema", the root folder of the Data layer is "Data" (see layers.ts).
 *
 * IT IS NOT AN ITEM, and that is all that sets it apart from the folders of type `Folder`:
 *   - it is not in `ItemsById`, and it has no row of its own in the tree;
 *   - it is in no folder itself, so it can't be moved;
 *   - it is always open, and it can't be renamed or removed.
 *
 * Each tree has its own root folder. A tree is always handled on its own (an `ItemsById` holds one tree),
 * so one value is enough to say "the root folder of this tree": `ROOT_FOLDER`, which is `null`.
 * It is the value of `parentFolderId` for an item that is directly in the root folder.
 * Written with a name instead of a bare `null`, so that the code says what it means.
 */
export const ROOT_FOLDER = null;

/** The folder an item is directly in: the id of a `Folder` of the same tree, or `ROOT_FOLDER`. */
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

/** What every item has, whatever its kind. */
interface ItemBase {
    /** Unique among all the items of both layers, and never reused. Also the id of the item's element in the page. */
    readonly id: string;
    /** The name the user typed, without the spaces around it. */
    readonly name: string;
    /** The folder this item is directly in. */
    readonly parentFolderId: ParentFolderId;
}

/**
 * An item that contains other items. Folders only organize entries, so they have nothing to save.
 * (The root folder of the tree is a folder too, but it is not an item: see `ROOT_FOLDER`.)
 */
export interface Folder extends ItemBase {
    readonly kind: 'folder';
    /** Whether the folder is open, showing what it contains. */
    readonly isExpanded: boolean;
}

/** Any item that is not a folder. An entry opens in a tab of the main panel. */
export interface Entry extends ItemBase {
    readonly kind: EntryKind;
    readonly saveState: SaveState;
}

export type Item = Folder | Entry;

/** Every item of one tree, each stored under its own id. See "How a tree is stored" at the top of this file. */
export type ItemsById = Readonly<Record<string, Item>>;

// ---------------------------------------------------------------------------------------------------------------------
// Questions about one item
// ---------------------------------------------------------------------------------------------------------------------

export function isFolder(item: Item): item is Folder {
    return item.kind === 'folder';
}

/** True for an entry that is new or modified. Always false for a folder: a folder has nothing to save. */
export function hasUnsavedChanges(item: Item): boolean {
    return !isFolder(item) && item.saveState !== 'saved';
}

/**
 * The name that assistive technology (a screen reader) announces for an item, wherever the item is shown:
 * "Order, Composite", or "Order, Composite, unsaved" for an entry with unsaved changes.
 * The tree row and the entry's tab use the same text, so that they are recognized as the same thing.
 */
export function getAccessibleItemName(item: Item): string {
    const nameAndKind = `${item.name}, ${ITEM_KIND_LABELS[item.kind]}`;
    return hasUnsavedChanges(item) ? `${nameAndKind}, unsaved` : nameAndKind;
}

/**
 * The item with this id. Throws when there is none.
 *
 * It throws rather than return `undefined` because an unknown id is a bug in the code, never something the user
 * did: the page only ever sends the ids of items it is showing. Failing at once makes such a bug easy to find.
 */
export function getItemById(itemsById: ItemsById, itemId: string): Item {
    const item = itemsById[itemId];
    if (!item) {
        throw new Error(`No item "${itemId}" in this tree.`);
    }
    return item;
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions about how items are arranged
// ---------------------------------------------------------------------------------------------------------------------

/** What is directly inside one folder, already in the order it is displayed. */
export interface FolderContents {
    readonly folders: Folder[];
    readonly entries: Entry[];
}

/**
 * Puts names in the order people expect: "item 2" before "Item 10" (numbers are compared as numbers),
 * and upper and lower case mixed together rather than all capitals first.
 */
const nameSortingCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * What is directly inside a folder (the root folder included), in display order:
 * the folders first, then the entries, each group sorted by name.
 * It does not look inside the folders it finds: see `getVisibleItemsFromTopToBottom` for that.
 */
export function getFolderContents(itemsById: ItemsById, parentFolderId: ParentFolderId): FolderContents {
    const itemsInFolder = Object.values(itemsById)
        .filter(item => item.parentFolderId === parentFolderId)
        .toSorted((firstItem, secondItem) => nameSortingCollator.compare(firstItem.name, secondItem.name));
    return {
        folders: itemsInFolder.filter(isFolder),
        entries: itemsInFolder.filter((item): item is Entry => !isFolder(item)),
    };
}

/**
 * Every item the user can see right now, in one flat list from top to bottom.
 * What is inside a closed folder is left out, at every depth. What is inside an open folder comes
 * right after the folder itself.
 *
 * The arrow keys move through this list: "down" is the next element of it, "up" the previous one.
 *
 * @param parentFolderId where to start. Callers leave it out to get the whole tree; the function passes it
 *                       to itself to walk into each open folder.
 */
export function getVisibleItemsFromTopToBottom(itemsById: ItemsById, parentFolderId: ParentFolderId = ROOT_FOLDER): Item[] {
    const { folders, entries } = getFolderContents(itemsById, parentFolderId);
    return [
        ...folders.flatMap(folder => [
            folder,
            ...(folder.isExpanded ? getVisibleItemsFromTopToBottom(itemsById, folder.id) : []),
        ]),
        ...entries,
    ];
}

/**
 * The folder that receives something aimed at a given item. Two things are "aimed at an item":
 * a new item created while that item is the tree's current one, and a dragged item dropped on that item's row.
 *
 *   - Aimed at a folder: it goes INTO that folder.
 *   - Aimed at an entry: it goes NEXT TO that entry, so into the folder the entry is in.
 *   - Aimed at no item (`null`), or at an item that no longer exists: it goes directly into the root folder.
 */
export function getDestinationFolderId(itemsById: ItemsById, targetItemId: string | null): ParentFolderId {
    const targetItem = targetItemId === null ? undefined : itemsById[targetItemId];
    if (!targetItem) {
        return ROOT_FOLDER;
    }
    return isFolder(targetItem) ? targetItem.id : targetItem.parentFolderId;
}

/**
 * Whether the first item IS the second item, or is somewhere inside it, however many folders deep.
 *
 * Used to refuse moving a folder into itself, to find everything that goes away with a removed folder,
 * and to keep a dragged folder from opening itself.
 *
 * @param itemId              the item to look for. `ROOT_FOLDER` is accepted, and is inside nothing.
 * @param possibleContainerId the item that may contain it.
 */
export function isItemInsideOrSameAs(itemsById: ItemsById, itemId: ParentFolderId, possibleContainerId: string): boolean {
    // Walk up from the item, one folder at a time, until the container is met or the root folder is reached
    let currentId = itemId;
    while (currentId !== ROOT_FOLDER) {
        if (currentId === possibleContainerId) {
            return true;
        }
        currentId = getItemById(itemsById, currentId).parentFolderId;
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
 * The name an item is stored under, for a name as the user typed it: the same text, without the spaces
 * around it. " Order " and "Order" are one name, and a name made of spaces alone is no name at all.
 *
 * Every function of this file that is given a typed name starts by calling this, so that the code
 * that handles the name input never has to know the rule.
 */
function getNameWithoutSpacesAround(typedName: string): string {
    return typedName.trim();
}

/**
 * Why a name can't be given to an item in a folder, as a sentence to show the user.
 * Returns `null` when the name is fine.
 *
 * The rules: a name is required, and two items in the same folder can't have the same name,
 * whatever their kinds. The same name in two different folders is fine.
 *
 * @param typedName the name to check, exactly as the user typed it. The spaces around it do not count.
 */
export function getNameErrorMessage(itemsById: ItemsById, parentFolderId: ParentFolderId, typedName: string): string | null {
    const name = getNameWithoutSpacesAround(typedName);
    if (!name) {
        return 'Enter a name.';
    }
    const isNameAlreadyUsedInFolder = Object.values(itemsById).some(item =>
        item.parentFolderId === parentFolderId && areNamesTheSame(item.name, name));
    return isNameAlreadyUsedInFolder ? getNameAlreadyExistsMessage(name) : null;
}

/** The sentence shown when a folder already has an item with this name. */
export function getNameAlreadyExistsMessage(name: string): string {
    return `"${name}" already exists in this folder.`;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about moving an item to another folder
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Why an item can't be moved into a folder.
 *
 *   - 'already-in-that-folder': the item is in that folder already, so there is nothing to do.
 *   - 'folder-into-itself':     the destination is the dragged folder itself, or is inside it.
 *   - 'name-already-exists':    the destination already has an item with the same name.
 *
 * Only the last one is explained to the user. The first two are simply not offered as places to drop.
 */
export type ReasonItemCannotMove = 'already-in-that-folder' | 'folder-into-itself' | 'name-already-exists';

/** Why the item can't be moved into the folder. Returns `null` when it can. */
export function getReasonItemCannotMoveToFolder(
    itemsById: ItemsById,
    itemId: string,
    destinationFolderId: ParentFolderId,
): ReasonItemCannotMove | null {
    const item = getItemById(itemsById, itemId);
    if (item.parentFolderId === destinationFolderId) {
        return 'already-in-that-folder';
    }
    if (isItemInsideOrSameAs(itemsById, destinationFolderId, itemId)) {
        return 'folder-into-itself';
    }
    return getNameErrorMessage(itemsById, destinationFolderId, item.name) === null ? null : 'name-already-exists';
}

export function canItemMoveToFolder(itemsById: ItemsById, itemId: string, destinationFolderId: ParentFolderId): boolean {
    return getReasonItemCannotMoveToFolder(itemsById, itemId, destinationFolderId) === null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about a new item
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A new item, as it is right after the user named it.
 *
 *   - Its name is the name that was typed, without the spaces around it.
 *   - A new ENTRY has never been saved: its save state is 'new'.
 *   - A new FOLDER starts closed: it is empty, so opening it would show nothing.
 *
 * The item is not in a tree yet: `addOrReplaceItem` puts it in one.
 * This does not check that the name is allowed in that folder: callers ask `getNameErrorMessage` first.
 *
 * @param id        unique among the items of both layers. The caller chooses it, because the caller is
 *                  the one that knows which ids were given already (see `nextItemNumber` in the state).
 * @param typedName the name exactly as the user typed it.
 */
export function createNewItem(id: string, itemKind: ItemKind, typedName: string, parentFolderId: ParentFolderId): Item {
    const name = getNameWithoutSpacesAround(typedName);
    return itemKind === 'folder'
        ? { id, name, parentFolderId, kind: 'folder', isExpanded: false }
        : { id, name, parentFolderId, kind: itemKind, saveState: 'new' };
}

// ---------------------------------------------------------------------------------------------------------------------
// Changes. Each returns a new ItemsById; the one it was given stays as it was.
// ---------------------------------------------------------------------------------------------------------------------

/** The items plus this one. If an item with the same id is there already, this one takes its place. */
export function addOrReplaceItem(itemsById: ItemsById, item: Item): ItemsById {
    return { ...itemsById, [item.id]: item };
}

/** The items without this one. If it is a folder, everything inside it goes away with it, at every depth. */
export function removeItemAndItsContents(itemsById: ItemsById, removedItemId: string): ItemsById {
    const remainingItems = Object.entries(itemsById)
        .filter(([itemId]) => !isItemInsideOrSameAs(itemsById, itemId, removedItemId));
    return Object.fromEntries(remainingItems);
}

/**
 * The items, with the item now in another folder. A folder takes everything inside it along,
 * because what it contains points at the folder, not at where the folder is.
 *
 * This does not check that the move is allowed: callers ask `canItemMoveToFolder` first.
 */
export function moveItemToFolder(itemsById: ItemsById, itemId: string, destinationFolderId: ParentFolderId): ItemsById {
    return addOrReplaceItem(itemsById, { ...getItemById(itemsById, itemId), parentFolderId: destinationFolderId });
}

/**
 * The items, with one folder open or closed.
 *
 * Returns the very same object when there is nothing to change: the folder is already that way,
 * the id is `ROOT_FOLDER` (the root folder is always open), or the id is not a folder's.
 * Callers rely on this to pass any destination without checking what it is first.
 */
export function setFolderExpanded(itemsById: ItemsById, folderId: ParentFolderId, isExpanded: boolean): ItemsById {
    const item = folderId === ROOT_FOLDER ? undefined : itemsById[folderId];
    if (!item || !isFolder(item) || item.isExpanded === isExpanded) {
        return itemsById;
    }
    return addOrReplaceItem(itemsById, { ...item, isExpanded });
}

/**
 * The items, with every folder around one item open, so that the item can be seen in the tree.
 * The item itself is not opened or closed, and no other folder is touched.
 */
export function expandFoldersAroundItem(itemsById: ItemsById, itemId: string): ItemsById {
    let itemsWithFoldersExpanded = itemsById;
    // Walk up from the item's folder to the root folder, opening each folder on the way
    let folderId = getItemById(itemsById, itemId).parentFolderId;
    while (folderId !== ROOT_FOLDER) {
        itemsWithFoldersExpanded = setFolderExpanded(itemsWithFoldersExpanded, folderId, true);
        folderId = getItemById(itemsById, folderId).parentFolderId;
    }
    return itemsWithFoldersExpanded;
}

/**
 * The items, after what was not saved in one entry is thrown away. This is the rule that `SaveState` states:
 *
 *   - an entry that was never saved ('new') is removed from the tree altogether;
 *   - an entry that was saved before and changed since ('modified') goes back to how it was saved;
 *   - an entry with nothing to save ('saved') stays as it is, and so does a folder, which never has
 *     anything to save. The very same object is returned then.
 *
 * (Nothing can be saved in the prototype yet, so today every entry is a 'new' one, and is removed.)
 */
export function discardUnsavedChangesOfEntry(itemsById: ItemsById, entryId: string): ItemsById {
    const entry = getItemById(itemsById, entryId);
    if (isFolder(entry) || entry.saveState === 'saved') {
        return itemsById;
    }
    return entry.saveState === 'new'
        ? removeItemAndItsContents(itemsById, entryId)
        : addOrReplaceItem(itemsById, { ...entry, saveState: 'saved' });
}
