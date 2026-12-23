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
 * "changes" the tree (`addOrReplaceTreeItem`, `expandFolder`, ...) returns a NEW `TreeItemsById` and leaves
 * the one it received exactly as it was. This is what lets the rest of the code compare two states with `===`
 * to know whether anything changed.
 *
 * The rules about the names themselves are in tree-item-names.ts, and the rules about the tabs of the entries
 * in entry-tabs.ts.
 */
import type { Layer } from './layers';
import { TREE_ITEM_KIND_LABELS, type EntryKind, type TreeItemKind } from './tree-item-kinds';
import {
    areNamesTheSame, compareNamesForDisplayOrder, parseTypedName, type TreeItemName, type TypedNameParsingResult,
} from './tree-item-names';

// ---------------------------------------------------------------------------------------------------------------------
// The data
// ---------------------------------------------------------------------------------------------------------------------

/** The key of a property that exists for the compiler only: it is what makes `TreeItemNumber` a type of its own. */
declare const A_TREE_ITEM_NUMBER: unique symbol;

/**
 * The number of a tree item: 1 for the first tree item that was ever created, 2 for the second, and so on.
 * It is the number in the item's id ("folder-3", "entry-3").
 *
 * It is a type of its own, which a plain `number` is not assignable to, so that no other number (the number
 * of a tab, a width) can be given as the number of a tree item. The only ways to get one are
 * `FIRST_TREE_ITEM_NUMBER` and `getTreeItemNumberAfter`.
 */
export type TreeItemNumber = number & { readonly [A_TREE_ITEM_NUMBER]: true };

/** The number of the first tree item that is created. */
export const FIRST_TREE_ITEM_NUMBER = 1 as TreeItemNumber;

/** The number of the tree item that is created right after the one with this number. */
export function getTreeItemNumberAfter(treeItemNumber: TreeItemNumber): TreeItemNumber {
    return (treeItemNumber + 1) as TreeItemNumber;
}

/**
 * The id of a folder: "folder-3". The number is the one the folder was given when it was created
 * (see `createNewTreeItem`). The type keeps the id of a folder from being used where the id of an entry
 * is expected, and any other text from being used as an id at all.
 */
export type FolderId = `folder-${number}`;

/** The id of an entry: "entry-3". See `FolderId`. */
export type EntryId = `entry-${number}`;

/**
 * The id of a tree item, folder or entry. It is unique among the tree items of both layers, it is never
 * given again to another item, and it is also the id of the item's element in the page.
 */
export type TreeItemId = FolderId | EntryId;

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
 *   - it is always expanded, and it can't be renamed or removed.
 *
 * Each tree has its own root folder. A tree is always handled on its own (a `TreeItemsById` holds one tree),
 * so one value is enough to say "the root folder of this tree": `ROOT_FOLDER`, which is `null`.
 * It is the value of `parentFolderId` for a tree item that is directly in the root folder.
 * Written with a name instead of a bare `null`, so that the code says what it means.
 */
export const ROOT_FOLDER = null;

/** The folder a tree item is directly in: the id of a `Folder` of the same tree, or `ROOT_FOLDER`. */
export type ParentFolderId = FolderId | typeof ROOT_FOLDER;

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

/**
 * Stands for "this entry has no tab", in `Entry.tab`.
 * Written with a name instead of a bare `null`, so that the code says what it means.
 */
export const NO_TAB = null;

/** The keys of two properties that exist for the compiler only: they are what makes the two types below different. */
declare const A_TAB_OPENING_NUMBER: unique symbol;
declare const A_TAB_SELECTION_NUMBER: unique symbol;

/**
 * The number that says where a tab is in the row of tabs: the tabs are shown in the order of this number.
 * A type of its own, so that it can't be taken for the selection number of the tab, or for any other number.
 * Only entry-tabs.ts makes one.
 */
export type TabOpeningNumber = number & { readonly [A_TAB_OPENING_NUMBER]: true };

/**
 * The number that says how recently a tab was selected: the selected tab is the one with the highest.
 * A type of its own, for the same reason as `TabOpeningNumber`. Only entry-tabs.ts makes one.
 */
export type TabSelectionNumber = number & { readonly [A_TAB_SELECTION_NUMBER]: true };

/**
 * The tab of an entry that is open in the main panel. The rules about tabs are in entry-tabs.ts.
 *
 * The two numbers come from one count, shared by every tab of both trees, that only goes up.
 * Nothing else about the tabs is stored anywhere: which entries are open, in which order their tabs are,
 * and which tab is the selected one are all worked out from these two numbers.
 */
export interface EntryTab {
    /** The number drawn when the tab was opened. The tabs are shown in the order of this number. */
    readonly openingNumber: TabOpeningNumber;
    /**
     * The number drawn when the tab was selected last. The selected tab is the one with the highest:
     * so one tab is always selected while any is open, and never two.
     */
    readonly selectionNumber: TabSelectionNumber;
}

/** What every tree item has, whatever its kind. */
interface TreeItemBase {
    /** The name the user gave the tree item. */
    readonly name: TreeItemName;
    /** The folder this tree item is directly in. */
    readonly parentFolderId: ParentFolderId;
}

/**
 * A tree item that contains other items. Folders only organize entries, so they have nothing to save.
 * (The root folder of the tree is a folder too, but it is not a tree item: see `ROOT_FOLDER`.)
 */
export interface Folder extends TreeItemBase {
    readonly id: FolderId;
    readonly kind: 'folder';
    /** Whether the folder is expanded, showing what it contains, or collapsed, hiding it. */
    readonly isExpanded: boolean;
}

/** Any tree item that is not a folder. An entry opens in a tab of the main panel. */
export interface Entry extends TreeItemBase {
    readonly id: EntryId;
    readonly kind: EntryKind;
    readonly saveState: SaveState;
    /** The entry's tab in the main panel, or `NO_TAB` while the entry is not open. */
    readonly tab: EntryTab | typeof NO_TAB;
}

export type TreeItem = Folder | Entry;

/**
 * Every tree item of one tree, each stored under its own id. See "How a tree is stored" at the top of this file.
 *
 * The two lines say that what is stored under the id of a folder is a folder, and what is stored under
 * the id of an entry is an entry: looking up a `FolderId` gives a `Folder` (or nothing), with no check to write.
 */
export interface TreeItemsById {
    readonly [folderId: FolderId]: Folder;
    readonly [entryId: EntryId]: Entry;
}

/** A tree with no tree item in it. */
export const NO_TREE_ITEMS: TreeItemsById = {};

// ---------------------------------------------------------------------------------------------------------------------
// Questions about one tree item
// ---------------------------------------------------------------------------------------------------------------------

export function isFolder(treeItem: TreeItem): treeItem is Folder {
    return treeItem.kind === 'folder';
}

export function isEntry(treeItem: TreeItem): treeItem is Entry {
    return !isFolder(treeItem);
}

/** True for an entry that is new or modified. Always false for a folder: a folder has nothing to save. */
export function hasUnsavedChanges(treeItem: TreeItem): boolean {
    return isEntry(treeItem) && treeItem.saveState !== 'saved';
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
 * What a folder of a tree is called. A folder that is a tree item has the name the user gave it. The root
 * folder has no name of its own: it is called by the name of its tree's layer (see `ROOT_FOLDER`).
 *
 * So this is one of the two, and not any text: nothing else is the name of a folder.
 *
 * Not exported: no other file names this type. The callers of `getFolderName` put the name into a sentence.
 */
type FolderName = TreeItemName | Layer;

/**
 * What a folder of a tree is called: its own name, or for the root folder the name of the tree's layer,
 * which the root folder is named after (see `ROOT_FOLDER`).
 *
 * @param layerOfTree the layer whose tree this is.
 */
export function getFolderName(treeItemsById: TreeItemsById, layerOfTree: Layer, folderId: ParentFolderId): FolderName {
    return folderId === ROOT_FOLDER ? layerOfTree : getTreeItemById(treeItemsById, folderId).name;
}

/**
 * The tree item with this id. Throws when there is none.
 *
 * It throws rather than return `undefined` because an unknown id is a bug in the code, never something the user
 * did: the page only ever sends the ids of tree items it is showing. Failing at once makes such a bug easy to find.
 */
export function getTreeItemById(treeItemsById: TreeItemsById, treeItemId: TreeItemId): TreeItem {
    const treeItem = treeItemsById[treeItemId];
    if (!treeItem) {
        throw new Error(`No tree item "${treeItemId}" in this tree, which has: ${describeIdsOfTree(treeItemsById)}.`);
    }
    return treeItem;
}

/** The entry with this id. Throws when there is none, for the reason given on `getTreeItemById`. */
export function getEntryById(treeItemsById: TreeItemsById, entryId: EntryId): Entry {
    const entry = treeItemsById[entryId];
    if (!entry) {
        throw new Error(`No entry "${entryId}" in this tree, which has: ${describeIdsOfTree(treeItemsById)}.`);
    }
    return entry;
}

/** The ids of a tree, as a text for an error message: "folder-1, entry-2", or "no tree item" for an empty tree. */
function describeIdsOfTree(treeItemsById: TreeItemsById): string {
    return Object.keys(treeItemsById).join(', ') || 'no tree item';
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions about how tree items are arranged
// ---------------------------------------------------------------------------------------------------------------------

/** What is directly inside one folder, already in the order it is displayed. */
export interface FolderContents {
    readonly folders: readonly Folder[];
    readonly entries: readonly Entry[];
}

/** What a folder with nothing in it contains. */
const NO_FOLDER_CONTENTS: FolderContents = { folders: [], entries: [] };

/**
 * What every folder of a tree contains, for each tree that was asked about, so that it is worked out
 * once per tree and not once per folder and per question.
 *
 * A `TreeItemsById` is never changed after it is made (see the top of this file), so what was worked out
 * for it stays true for as long as it exists. It is a WeakMap, so that a tree that nothing uses any more
 * is forgotten together with what was worked out for it.
 *
 * This is the only thing in the file that is remembered between two calls. It changes no answer:
 * it only keeps a function from working the same answer out again.
 */
const contentsOfEveryFolderByTree = new WeakMap<TreeItemsById, ReadonlyMap<ParentFolderId, FolderContents>>();

/**
 * What every folder of the tree contains (the root folder included), by the folder's id.
 * A folder that contains nothing is not in the map.
 */
function getContentsOfEveryFolder(treeItemsById: TreeItemsById): ReadonlyMap<ParentFolderId, FolderContents> {
    const contentsWorkedOutBefore = contentsOfEveryFolderByTree.get(treeItemsById);
    if (contentsWorkedOutBefore) {
        return contentsWorkedOutBefore;
    }
    // Sorted once, all together: taking the items of one folder out of a sorted list leaves them sorted
    const treeItemsSortedByName = Object.values(treeItemsById)
        .toSorted((firstTreeItem, secondTreeItem) => compareNamesForDisplayOrder(firstTreeItem.name, secondTreeItem.name));

    // These two lists per folder are filled here and handed out as read-only: nothing changes them afterwards
    const contentsOfEveryFolder = new Map<ParentFolderId, { readonly folders: Folder[]; readonly entries: Entry[] }>();
    for (const treeItem of treeItemsSortedByName) {
        const contentsOfParentFolder = contentsOfEveryFolder.get(treeItem.parentFolderId) ?? { folders: [], entries: [] };
        contentsOfEveryFolder.set(treeItem.parentFolderId, contentsOfParentFolder);
        if (isFolder(treeItem)) {
            contentsOfParentFolder.folders.push(treeItem);
        } else {
            contentsOfParentFolder.entries.push(treeItem);
        }
    }
    contentsOfEveryFolderByTree.set(treeItemsById, contentsOfEveryFolder);
    return contentsOfEveryFolder;
}

/**
 * What is directly inside a folder (the root folder included), in display order:
 * the folders first, then the entries, each group sorted by name.
 * It does not look inside the folders it finds: see `getVisibleTreeItemsFromTopToBottom` for that.
 */
export function getFolderContents(treeItemsById: TreeItemsById, parentFolderId: ParentFolderId): FolderContents {
    return getContentsOfEveryFolder(treeItemsById).get(parentFolderId) ?? NO_FOLDER_CONTENTS;
}

/**
 * Every tree item the user can see right now, in one flat list from top to bottom.
 * What is inside a collapsed folder is left out, at every depth. What is inside an expanded folder comes
 * right after the folder itself.
 *
 * The arrow keys move through this list: "down" is the next element of it, "up" the previous one.
 *
 * @param parentFolderId where to start. Callers leave it out to get the whole tree; the function passes it
 *                       to itself to walk into each expanded folder.
 */
export function getVisibleTreeItemsFromTopToBottom(
    treeItemsById: TreeItemsById,
    parentFolderId: ParentFolderId = ROOT_FOLDER,
): readonly TreeItem[] {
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
 * a new tree item created while that item is the tree's current one, and a moved item dropped on that item's row.
 *
 *   - Aimed at a folder: it goes INTO that folder.
 *   - Aimed at an entry: it goes NEXT TO that entry, so into the folder the entry is in.
 *   - Aimed at no tree item (`null`), or at an item that no longer exists: it goes directly into the root folder.
 */
export function getDestinationFolderId(treeItemsById: TreeItemsById, targetTreeItemId: TreeItemId | null): ParentFolderId {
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
 * and to keep a dragged folder from expanding itself.
 *
 * @param treeItemId          the tree item to look for. `ROOT_FOLDER` is accepted, and is inside nothing.
 * @param possibleContainerId the tree item that may contain it.
 */
export function isTreeItemInsideOrSameAs(
    treeItemsById: TreeItemsById,
    treeItemId: TreeItemId | typeof ROOT_FOLDER,
    possibleContainerId: TreeItemId,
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
// The rules about names in a folder
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Whether a folder (the root folder included) already has a tree item with this name, whatever its kind.
 * Upper and lower case do not make two names: see `areNamesTheSame`.
 */
export function isNameUsedInFolder(treeItemsById: TreeItemsById, parentFolderId: ParentFolderId, name: TreeItemName): boolean {
    const { folders, entries } = getFolderContents(treeItemsById, parentFolderId);
    return [...folders, ...entries].some(treeItem => areNamesTheSame(treeItem.name, name));
}

/**
 * Makes the name of a new tree item of a folder out of the text that the user typed, or says why it is refused.
 *
 * The rules: a name is required (see `parseTypedName`), and two tree items in the same folder can't have
 * the same name, whatever their kinds. The same name in two different folders is fine.
 *
 * @param typedName the text of the name input, exactly as the user typed it.
 */
export function parseNameOfNewTreeItem(
    treeItemsById: TreeItemsById,
    parentFolderId: ParentFolderId,
    typedName: string,
): TypedNameParsingResult {
    const parsingResult = parseTypedName(typedName);
    if (parsingResult.outcome === 'accepted' && isNameUsedInFolder(treeItemsById, parentFolderId, parsingResult.name)) {
        return { outcome: 'refused', errorMessage: getNameAlreadyExistsMessage(parsingResult.name) };
    }
    return parsingResult;
}

/** The sentence shown when a folder already has a tree item with this name. */
export function getNameAlreadyExistsMessage(name: TreeItemName): string {
    return `"${name}" already exists in this folder.`;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about moving a tree item to another folder
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Why a tree item can't be moved into a folder.
 *
 *   - 'already-in-that-folder': the tree item is in that folder already, so there is nothing to do.
 *   - 'folder-into-itself':     the destination is the moved folder itself, or is inside it.
 *   - 'name-already-exists':    the destination already has a tree item with the same name.
 *
 * Only the last one is explained to the user. The first two are simply not offered as places to drop.
 */
export type ReasonTreeItemCannotMove = 'already-in-that-folder' | 'folder-into-itself' | 'name-already-exists';

/** Why the tree item can't be moved into the folder. Returns `null` when it can. */
export function getReasonTreeItemCannotMoveToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: TreeItemId,
    destinationFolderId: ParentFolderId,
): ReasonTreeItemCannotMove | null {
    const treeItem = getTreeItemById(treeItemsById, treeItemId);
    if (treeItem.parentFolderId === destinationFolderId) {
        return 'already-in-that-folder';
    }
    if (isTreeItemInsideOrSameAs(treeItemsById, destinationFolderId, treeItemId)) {
        return 'folder-into-itself';
    }
    return isNameUsedInFolder(treeItemsById, destinationFolderId, treeItem.name) ? 'name-already-exists' : null;
}

/**
 * Whether the tree item can be moved into the folder: whether none of the reasons of
 * `ReasonTreeItemCannotMove` applies.
 */
export function canTreeItemMoveToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: TreeItemId,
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
 *   - Its id is made of its number: "folder-3" for a folder, "entry-3" for an entry.
 *   - A new ENTRY has never been saved: its save state is 'new'. It has no tab yet.
 *   - A new FOLDER starts collapsed: it is empty, so expanding it would show nothing.
 *
 * The tree item is not in a tree yet: `addOrReplaceTreeItem` puts it in one.
 * This does not check that the name is free in that folder: callers get the name from `parseNameOfNewTreeItem`.
 *
 * @param treeItemNumber a number that no tree item of either layer was given before. The caller chooses it,
 *                       because the caller is the one that knows which numbers were given already
 *                       (see `nextTreeItemNumber` in the state).
 */
export function createNewTreeItem(
    treeItemNumber: TreeItemNumber,
    treeItemKind: TreeItemKind,
    name: TreeItemName,
    parentFolderId: ParentFolderId,
): TreeItem {
    return treeItemKind === 'folder'
        ? { id: `folder-${treeItemNumber}`, name, parentFolderId, kind: 'folder', isExpanded: false }
        : { id: `entry-${treeItemNumber}`, name, parentFolderId, kind: treeItemKind, saveState: 'new', tab: NO_TAB };
}

// ---------------------------------------------------------------------------------------------------------------------
// Changes. Each returns a new TreeItemsById; the one it was given stays as it was.
// ---------------------------------------------------------------------------------------------------------------------

/** The tree items plus this one. If an item with the same id is there already, this one takes its place. */
export function addOrReplaceTreeItem(treeItemsById: TreeItemsById, treeItem: TreeItem): TreeItemsById {
    // The two branches read the same. They are two because each stores under another type of id
    // (see `TreeItemsById`), and the compiler checks each on its own.
    return isFolder(treeItem)
        ? { ...treeItemsById, [treeItem.id]: treeItem }
        : { ...treeItemsById, [treeItem.id]: treeItem };
}

/** The tree items without this one. If it is a folder, everything inside it goes away with it, at every depth. */
export function removeTreeItemAndItsContents(treeItemsById: TreeItemsById, removedTreeItemId: TreeItemId): TreeItemsById {
    const remainingTreeItems = Object.values(treeItemsById)
        .filter(treeItem => !isTreeItemInsideOrSameAs(treeItemsById, treeItem.id, removedTreeItemId));

    const remainingFoldersById: { readonly [folderId: FolderId]: Folder } =
        Object.fromEntries(remainingTreeItems.filter(isFolder).map(folder => [folder.id, folder]));
    const remainingEntriesById: { readonly [entryId: EntryId]: Entry } =
        Object.fromEntries(remainingTreeItems.filter(isEntry).map(entry => [entry.id, entry]));
    return { ...remainingFoldersById, ...remainingEntriesById };
}

/**
 * What comes of asking for a tree item to be moved into a folder: the tree items with the item moved,
 * or the reason why the move is refused, in which case no tree was made.
 */
type TreeItemMoveResult =
    | { readonly outcome: 'moved'; readonly treeItemsById: TreeItemsById }
    | { readonly outcome: 'refused'; readonly reason: ReasonTreeItemCannotMove };

/**
 * Moves a tree item into another folder, IF THE RULES ALLOW IT (see `ReasonTreeItemCannotMove`): the caller
 * asks for the move, and is told what came of it. So a tree in which a folder is inside itself, or in which
 * two tree items of one folder have the same name, can't come out of a move.
 *
 * A folder takes everything inside it along, because what it contains points at the folder, not at where
 * the folder is.
 */
export function moveTreeItemToFolder(
    treeItemsById: TreeItemsById,
    treeItemId: TreeItemId,
    destinationFolderId: ParentFolderId,
): TreeItemMoveResult {
    const reasonTreeItemCannotMove = getReasonTreeItemCannotMoveToFolder(treeItemsById, treeItemId, destinationFolderId);
    if (reasonTreeItemCannotMove !== null) {
        return { outcome: 'refused', reason: reasonTreeItemCannotMove };
    }
    const movedTreeItem = { ...getTreeItemById(treeItemsById, treeItemId), parentFolderId: destinationFolderId };
    return { outcome: 'moved', treeItemsById: addOrReplaceTreeItem(treeItemsById, movedTreeItem) };
}

/**
 * The tree items, with one folder expanded, showing what it contains.
 *
 * Returns the very same object when there is nothing to change: the folder is expanded already,
 * the id is `ROOT_FOLDER` (the root folder is always expanded), or the tree has no folder with this id.
 * Callers rely on this to pass any destination without checking what it is first.
 */
export function expandFolder(treeItemsById: TreeItemsById, folderId: ParentFolderId): TreeItemsById {
    const folder = folderId === ROOT_FOLDER ? undefined : treeItemsById[folderId];
    return folder && !folder.isExpanded ? addOrReplaceTreeItem(treeItemsById, { ...folder, isExpanded: true }) : treeItemsById;
}

/**
 * The tree items, with one folder collapsed, hiding what it contains.
 * Returns the very same object when the folder is collapsed already, or when the tree has no folder with this id.
 */
export function collapseFolder(treeItemsById: TreeItemsById, folderId: FolderId): TreeItemsById {
    const folder = treeItemsById[folderId];
    return folder?.isExpanded ? addOrReplaceTreeItem(treeItemsById, { ...folder, isExpanded: false }) : treeItemsById;
}

/**
 * The tree items, with one folder the other way round: expanded if it was collapsed, and collapsed if it was
 * expanded. It is what activating a folder does (a click on it, or Enter or Space pressed on it).
 *
 * The caller says only THAT the folder is to be turned the other way round. Which way that is, is decided
 * here, where the folder is: no caller reads `isExpanded` to pick between `expandFolder` and `collapseFolder`.
 *
 * Returns the very same object when the tree has no folder with this id.
 */
export function toggleFolderExpansion(treeItemsById: TreeItemsById, folderId: FolderId): TreeItemsById {
    const folder = treeItemsById[folderId];
    if (folder === undefined) {
        return treeItemsById;
    }
    return addOrReplaceTreeItem(treeItemsById, { ...folder, isExpanded: !folder.isExpanded });
}

/**
 * The tree items, with every folder around one item expanded, so that the item can be seen in the tree.
 * The tree item itself is not expanded or collapsed, and no other folder is touched.
 */
export function expandFoldersAroundTreeItem(treeItemsById: TreeItemsById, treeItemId: TreeItemId): TreeItemsById {
    let treeItemsWithFoldersExpanded = treeItemsById;
    // Walk up from the tree item's folder to the root folder, expanding each folder on the way
    let folderId = getTreeItemById(treeItemsById, treeItemId).parentFolderId;
    while (folderId !== ROOT_FOLDER) {
        treeItemsWithFoldersExpanded = expandFolder(treeItemsWithFoldersExpanded, folderId);
        folderId = getTreeItemById(treeItemsById, folderId).parentFolderId;
    }
    return treeItemsWithFoldersExpanded;
}

/**
 * Whether closing the tab of an entry removes the entry from its tree: true for an entry that was never
 * saved. It is the first case of the rule that `discardUnsavedChangesOfEntry` applies, asked as a question,
 * for whoever must warn the user before the tab is closed.
 */
export function isEntryRemovedWhenItsTabCloses(entry: Entry): boolean {
    return entry.saveState === 'new';
}

/** What became of an entry when what was not saved in it was thrown away. */
type EntryAfterItsUnsavedChangesWereDiscarded = 'removed-from-tree' | 'still-in-tree';

/** What comes of throwing away what was not saved in an entry: the tree items afterwards, and what became of the entry. */
interface UnsavedChangesDiscardResult {
    readonly treeItemsById: TreeItemsById;
    /** Whoever asked is told, so that it does not have to look in the tree to find out what the rule decided. */
    readonly entryAfterwards: EntryAfterItsUnsavedChangesWereDiscarded;
}

/**
 * Throws away what was not saved in one entry. This is the rule that `SaveState` states:
 *
 *   - an entry that was never saved ('new') is removed from the tree altogether;
 *   - an entry that was saved before and changed since ('modified') goes back to how it was saved;
 *   - an entry with nothing to save ('saved') stays as it is. The very same tree items are returned then.
 *
 * (Nothing can be saved in the prototype yet, so today every entry is a 'new' one, and is removed.)
 */
export function discardUnsavedChangesOfEntry(treeItemsById: TreeItemsById, entryId: EntryId): UnsavedChangesDiscardResult {
    const entry = getEntryById(treeItemsById, entryId);
    switch (entry.saveState) {
        case 'saved':
            return { treeItemsById, entryAfterwards: 'still-in-tree' };
        case 'new':
            return { treeItemsById: removeTreeItemAndItsContents(treeItemsById, entryId), entryAfterwards: 'removed-from-tree' };
        case 'modified':
            return {
                treeItemsById: addOrReplaceTreeItem(treeItemsById, { ...entry, saveState: 'saved' }),
                entryAfterwards: 'still-in-tree',
            };
    }
}
