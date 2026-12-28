/**
 * A tree of tree items, and every rule about it: how its items are ordered, which names are allowed in a
 * folder, what can be moved where.
 *
 * ONE TREE, WRITTEN ONCE, FOR EITHER LAYER
 *
 * The Schema layer and the Data layer each have a tree, and the two trees follow the same rules. So the tree
 * is written once here, as `FolderTree<FolderIdOfTree, EntryOfTree>`, and each layer gives it its own types:
 *
 *     SchemaTree = FolderTree<SchemaFolderId, SchemaEntry>      (schema-layer.ts)
 *     DataTree   = FolderTree<DataFolderId, DataEntry>          (data-layer.ts)
 *
 * The two type parameters are the types of what the tree holds, never the layer: no type of this file
 * names a layer. Since the ids of the two layers are different types ("schema-folder-3", "data-folder-3"),
 * a function of this file that is given the Schema tree only takes the ids of the Schema tree: a Data folder
 * can't be put in the Schema tree, and a chart can't be either (a `SchemaEntry` is never a chart).
 *
 * WHAT IS NOT HERE
 *
 * Only what the tree IS. How it is shown is the business of the GUI (src/state/, src/views/): which folders
 * are expanded, which entries are open in a tab, which entries are drafts that were never saved.
 *
 * HOW A TREE IS STORED
 *
 * A tree is not stored as folders that contain lists of children. It is stored flat: the folders by their id,
 * and the entries by their id (`FolderTree`). Each tree item says which folder it is in (`parentFolderId`).
 * What a folder contains is worked out by looking for the tree items whose `parentFolderId` is that folder's id.
 * Stored this way, moving a tree item is changing one property, and finding an item never needs a search.
 *
 * EVERYTHING HERE IS PURE
 *
 * No function in this file changes an object it was given, and none touches the page. A function that
 * "changes" the tree (`addOrReplaceTreeItem`, `moveTreeItemToFolder`, ...) returns a NEW tree and leaves the
 * one it received exactly as it was. This is what lets the rest of the code compare two states with `===`
 * to know whether anything changed.
 *
 * The rules about the names themselves are in tree-item-names.ts.
 */
import type { Layer } from './layers';
import {
    areNamesTheSame, compareNamesForDisplayOrder, parseTypedName, type TreeItemName, type TypedNameParsingResult,
} from './tree-item-names';

// ---------------------------------------------------------------------------------------------------------------------
// The numbers of the tree items
// ---------------------------------------------------------------------------------------------------------------------

/** The key of a property that exists for the compiler only: it is what makes `TreeItemNumber` a type of its own. */
declare const A_TREE_ITEM_NUMBER: unique symbol;

/**
 * The number of a tree item: 1 for the first tree item that was ever created, 2 for the second, and so on.
 * It is the number at the end of the item's id ("schema-folder-3", "data-entry-3").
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

// ---------------------------------------------------------------------------------------------------------------------
// The data
// ---------------------------------------------------------------------------------------------------------------------

/**
 * How the id of a folder of any tree is written: its layer's word, "folder", and its number ("schema-folder-3").
 * It is what a type of folder id must be like to be used by this file; each layer has its own
 * (`SchemaFolderId`, `DataFolderId`), and the id of one layer is never the id of the other.
 */
export type FolderIdOfAnyTree = `${string}-folder-${number}`;

/** How the id of an entry of any tree is written: "schema-entry-3". See `FolderIdOfAnyTree`. */
export type EntryIdOfAnyTree = `${string}-entry-${number}`;

/**
 * The root folder of a tree: the folder that contains everything in the tree. Every tree item is inside it,
 * directly or through the folders it is in.
 *
 * IT IS A FOLDER. Tree items are added to it and moved into it and out of it, and two items that are directly
 * in it can't have the same name, exactly as in any other folder. Its name is the name of its layer:
 * the root folder of the Schema layer is "Schema", the root folder of the Data layer is "Data" (see layers.ts).
 *
 * IT IS NOT A TREE ITEM, and that is all that sets it apart from the other folders:
 *   - it is not in the tree's `foldersById`, and it has no row of its own in the tree;
 *   - it is in no folder itself, so it can't be moved;
 *   - it is always expanded, and it can't be renamed or removed.
 *
 * Each tree has its own root folder. A tree is always handled on its own, so one value is enough to say
 * "the root folder of this tree": `ROOT_FOLDER`, which is `null`. It is the value of `parentFolderId` for a
 * tree item that is directly in the root folder. Written with a name instead of a bare `null`, so that the
 * code says what it means.
 */
export const ROOT_FOLDER = null;

/** The folder a tree item is directly in: a folder of the same tree, or `ROOT_FOLDER`. */
export type ParentFolderIdIn<FolderIdOfTree extends FolderIdOfAnyTree> = FolderIdOfTree | typeof ROOT_FOLDER;

/**
 * A tree item that contains other items. A folder only organizes entries.
 * (The root folder of the tree is a folder too, but it is not a tree item: see `ROOT_FOLDER`.)
 *
 * Each layer has its own folders: `SchemaLayerFolder` is `TreeFolder<SchemaFolderId>`, and `DataLayerFolder`
 * is `TreeFolder<DataFolderId>`. They are two types, because their ids are.
 */
export interface TreeFolder<FolderIdOfTree extends FolderIdOfAnyTree> {
    readonly id: FolderIdOfTree;
    readonly kind: 'folder';
    /** The name the user gave the folder. */
    readonly name: TreeItemName;
    /** The folder this folder is directly in. */
    readonly parentFolderId: ParentFolderIdIn<FolderIdOfTree>;
}

/**
 * What an entry of a tree has, whatever its layer: every tree item that is not a folder is an entry.
 * Each layer writes out its own type of entry on top of it (`SchemaEntry`, `DataEntry`), with its own
 * type of id and its own kinds.
 */
export interface TreeEntry<FolderIdOfTree extends FolderIdOfAnyTree> {
    readonly id: EntryIdOfAnyTree;
    /** What sort of entry it is. Each layer has its own kinds: a `SchemaEntry` is a composite or an enumeration. */
    readonly kind: string;
    /** The name the user gave the entry. */
    readonly name: TreeItemName;
    /** The folder this entry is directly in. */
    readonly parentFolderId: ParentFolderIdIn<FolderIdOfTree>;
}

/**
 * The kinds of tree item that a tree can contain: a folder, or one of the kinds of its entries.
 * For the Schema tree: 'folder', 'composite' or 'enumeration' (`SchemaTreeItemKind`).
 */
export type TreeItemKindIn<EntryOfTree extends { readonly kind: string }> = 'folder' | EntryOfTree['kind'];

/** A tree item of a tree: one of its folders, or one of its entries. */
export type TreeItemIn<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> =
    | TreeFolder<FolderIdOfTree>
    | EntryOfTree;

/** The id of a tree item of a tree: the id of one of its folders, or of one of its entries. */
export type TreeItemIdIn<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> =
    | FolderIdOfTree
    | EntryOfTree['id'];

/**
 * A tree: every tree item of it, each stored under its own id. See "How a tree is stored" at the top of this file.
 *
 * The folders and the entries are kept apart, each under its own type of id: so looking up the id of a folder
 * gives a folder (or nothing), and looking up the id of an entry gives an entry, with no check to write.
 */
export interface FolderTree<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    readonly foldersById: ReadonlyMap<FolderIdOfTree, TreeFolder<FolderIdOfTree>>;
    readonly entriesById: ReadonlyMap<EntryOfTree['id'], EntryOfTree>;
}

/** A tree with no tree item in it. */
export function createEmptyFolderTree<
    FolderIdOfTree extends FolderIdOfAnyTree,
    EntryOfTree extends TreeEntry<FolderIdOfTree>,
>(): FolderTree<FolderIdOfTree, EntryOfTree> {
    return { foldersById: new Map(), entriesById: new Map() };
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions about one tree item
// ---------------------------------------------------------------------------------------------------------------------

export function isFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree>,
): treeItem is TreeFolder<FolderIdOfTree> {
    return treeItem.kind === 'folder';
}

export function isEntry<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree>,
): treeItem is EntryOfTree {
    return treeItem.kind !== 'folder';
}

/**
 * How the end of the id of a folder is written, whatever its layer: "-folder-" and a number.
 * The id of an entry ends with "-entry-" and a number (see `EntryIdOfAnyTree`), so it never matches.
 */
const END_OF_FOLDER_ID = /-folder-\d+$/;

/**
 * Whether the id of a tree item is the id of a folder. TypeScript then knows which of the two maps of the tree
 * it is looked up in. It reads the id itself: the id of a folder ends with "-folder-" and its number.
 */
function isFolderId<FolderIdOfTree extends FolderIdOfAnyTree, EntryIdOfTree extends EntryIdOfAnyTree>(
    treeItemId: FolderIdOfTree | EntryIdOfTree,
): treeItemId is FolderIdOfTree {
    return END_OF_FOLDER_ID.test(treeItemId);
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
 * @param layerOfTree the name of the layer whose tree this is.
 */
export function getFolderName<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    layerOfTree: Layer,
    folderId: ParentFolderIdIn<FolderIdOfTree>,
): FolderName {
    return folderId === ROOT_FOLDER ? layerOfTree : getTreeItemById(tree, folderId).name;
}

/**
 * The tree item with this id. Throws when there is none.
 *
 * It throws rather than return `undefined` because an unknown id is a bug in the code, never something the user
 * did: the page only ever sends the ids of tree items it is showing. Failing at once makes such a bug easy to find.
 */
export function getTreeItemById<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): TreeItemIn<FolderIdOfTree, EntryOfTree> {
    const treeItem = findTreeItemById(tree, treeItemId);
    if (!treeItem) {
        throw new Error(`No tree item "${treeItemId}" in this tree, which has: ${describeIdsOfTree(tree)}.`);
    }
    return treeItem;
}

/** The entry with this id. Throws when there is none, for the reason given on `getTreeItemById`. */
export function getEntryById<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
): EntryOfTree {
    const entry = tree.entriesById.get(entryId);
    if (!entry) {
        throw new Error(`No entry "${entryId}" in this tree, which has: ${describeIdsOfTree(tree)}.`);
    }
    return entry;
}

/**
 * The tree item with this id, or `undefined` when the tree has none: for the questions about a tree item that
 * may be gone (`getDestinationFolderId`). Everywhere else, `getTreeItemById` says that the item must be there.
 */
function findTreeItemById<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): TreeItemIn<FolderIdOfTree, EntryOfTree> | undefined {
    return isFolderId(treeItemId) ? tree.foldersById.get(treeItemId) : tree.entriesById.get(treeItemId);
}

/** Every tree item of the tree, folders and entries, in no particular order. */
export function getEveryTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
): readonly TreeItemIn<FolderIdOfTree, EntryOfTree>[] {
    return [...tree.foldersById.values(), ...tree.entriesById.values()];
}

/**
 * The ids of a tree, as a text for an error message: "schema-folder-1, schema-entry-2",
 * or "no tree item" for an empty tree.
 */
function describeIdsOfTree<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
): string {
    return getEveryTreeItem(tree).map(treeItem => treeItem.id).join(', ') || 'no tree item';
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions about how tree items are arranged
// ---------------------------------------------------------------------------------------------------------------------

/** What is directly inside one folder, already in the order it is displayed. */
export interface FolderContents<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    readonly folders: readonly TreeFolder<FolderIdOfTree>[];
    readonly entries: readonly EntryOfTree[];
}

/**
 * What every folder of a tree contains, for each tree that was asked about, so that it is worked out
 * once per tree and not once per folder and per question.
 *
 * A tree is never changed after it is made (see the top of this file), so what was worked out for it
 * stays true for as long as it exists. It is a WeakMap, so that a tree that nothing uses any more is
 * forgotten together with what was worked out for it.
 *
 * This is the only thing in the file that is remembered between two calls. It changes no answer:
 * it only keeps a function from working the same answer out again. Its key and value types say "any tree":
 * one map serves the trees of both layers, and `getContentsOfEveryFolder` hands back what it stored for a tree
 * only for that very tree.
 */
const contentsOfEveryFolderByTree = new WeakMap<object, ReadonlyMap<unknown, unknown>>();

/**
 * What every folder of the tree contains (the root folder included), by the folder's id.
 * A folder that contains nothing is not in the map.
 */
function getContentsOfEveryFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
): ReadonlyMap<ParentFolderIdIn<FolderIdOfTree>, FolderContents<FolderIdOfTree, EntryOfTree>> {
    const contentsWorkedOutBefore = contentsOfEveryFolderByTree.get(tree);
    if (contentsWorkedOutBefore) {
        // Stored by this function for this very tree, a few lines below: the types are the ones it stored
        return contentsWorkedOutBefore as ReadonlyMap<ParentFolderIdIn<FolderIdOfTree>, FolderContents<FolderIdOfTree, EntryOfTree>>;
    }
    const byName = (firstTreeItem: { readonly name: TreeItemName }, secondTreeItem: { readonly name: TreeItemName }) =>
        compareNamesForDisplayOrder(firstTreeItem.name, secondTreeItem.name);

    // These two lists per folder are filled here and handed out as read-only: nothing changes them afterwards
    const contentsOfEveryFolder = new Map<
        ParentFolderIdIn<FolderIdOfTree>,
        { readonly folders: TreeFolder<FolderIdOfTree>[]; readonly entries: EntryOfTree[] }
    >();
    const getContentsOfParentFolder = (parentFolderId: ParentFolderIdIn<FolderIdOfTree>) => {
        const contentsOfParentFolder = contentsOfEveryFolder.get(parentFolderId) ?? { folders: [], entries: [] };
        contentsOfEveryFolder.set(parentFolderId, contentsOfParentFolder);
        return contentsOfParentFolder;
    };
    // Sorted once, all together: taking the items of one folder out of a sorted list leaves them sorted
    for (const folder of [...tree.foldersById.values()].toSorted(byName)) {
        getContentsOfParentFolder(folder.parentFolderId).folders.push(folder);
    }
    for (const entry of [...tree.entriesById.values()].toSorted(byName)) {
        getContentsOfParentFolder(entry.parentFolderId).entries.push(entry);
    }
    contentsOfEveryFolderByTree.set(tree, contentsOfEveryFolder);
    return contentsOfEveryFolder;
}

/**
 * What is directly inside a folder (the root folder included), in display order:
 * the folders first, then the entries, each group sorted by name.
 * It does not look inside the folders it finds.
 */
export function getFolderContents<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    parentFolderId: ParentFolderIdIn<FolderIdOfTree>,
): FolderContents<FolderIdOfTree, EntryOfTree> {
    return getContentsOfEveryFolder(tree).get(parentFolderId) ?? { folders: [], entries: [] };
}

/** Whether the tree has no tree item at all. */
export function isFolderTreeEmpty<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
): boolean {
    return tree.foldersById.size === 0 && tree.entriesById.size === 0;
}

/**
 * The folder that receives something aimed at a given tree item. Two things are "aimed at an item":
 * a new tree item created while that item is the tree's current one, and a moved item dropped on that item's row.
 *
 *   - Aimed at a folder: it goes INTO that folder.
 *   - Aimed at an entry: it goes NEXT TO that entry, so into the folder the entry is in.
 *   - Aimed at no tree item (`null`), or at an item that no longer exists: it goes directly into the root folder.
 */
export function getDestinationFolderId<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    targetTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> | null,
): ParentFolderIdIn<FolderIdOfTree> {
    const targetTreeItem = targetTreeItemId === null ? undefined : findTreeItemById(tree, targetTreeItemId);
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
export function isTreeItemInsideOrSameAs<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> | typeof ROOT_FOLDER,
    possibleContainerId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): boolean {
    // Walk up from the tree item, one folder at a time, until the container is met or the root folder is reached
    let currentId = treeItemId;
    while (currentId !== ROOT_FOLDER) {
        if (currentId === possibleContainerId) {
            return true;
        }
        currentId = getTreeItemById(tree, currentId).parentFolderId;
    }
    return false;
}

/**
 * The ids of every folder around a tree item, from the folder it is directly in up to the folder that is
 * directly in the root folder. Empty for a tree item that is directly in the root folder.
 * The GUI expands these to show where a tree item is.
 */
export function getIdsOfFoldersAroundTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): readonly FolderIdOfTree[] {
    const idsOfFoldersAround: FolderIdOfTree[] = [];
    // Walk up from the tree item's folder to the root folder
    let folderId = getTreeItemById(tree, treeItemId).parentFolderId;
    while (folderId !== ROOT_FOLDER) {
        idsOfFoldersAround.push(folderId);
        folderId = getTreeItemById(tree, folderId).parentFolderId;
    }
    return idsOfFoldersAround;
}

// ---------------------------------------------------------------------------------------------------------------------
// The rules about names in a folder
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Whether a folder (the root folder included) already has a tree item with this name, whatever its kind.
 * Upper and lower case do not make two names: see `areNamesTheSame`.
 */
export function isNameUsedInFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    parentFolderId: ParentFolderIdIn<FolderIdOfTree>,
    name: TreeItemName,
): boolean {
    const { folders, entries } = getFolderContents(tree, parentFolderId);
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
export function parseNameOfNewTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    parentFolderId: ParentFolderIdIn<FolderIdOfTree>,
    typedName: string,
): TypedNameParsingResult {
    const parsingResult = parseTypedName(typedName);
    if (parsingResult.outcome === 'accepted' && isNameUsedInFolder(tree, parentFolderId, parsingResult.name)) {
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
export function getReasonTreeItemCannotMoveToFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): ReasonTreeItemCannotMove | null {
    const treeItem = getTreeItemById(tree, treeItemId);
    if (treeItem.parentFolderId === destinationFolderId) {
        return 'already-in-that-folder';
    }
    if (isTreeItemInsideOrSameAs(tree, destinationFolderId, treeItemId)) {
        return 'folder-into-itself';
    }
    return isNameUsedInFolder(tree, destinationFolderId, treeItem.name) ? 'name-already-exists' : null;
}

/**
 * Whether the tree item can be moved into the folder: whether none of the reasons of
 * `ReasonTreeItemCannotMove` applies.
 */
export function canTreeItemMoveToFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): boolean {
    return getReasonTreeItemCannotMoveToFolder(tree, treeItemId, destinationFolderId) === null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Changes. Each returns a new tree; the one it was given stays as it was.
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The tree plus this tree item. If an item with the same id is there already, this one takes its place.
 *
 * The item is not checked against the rules of the tree: a new item gets its name from
 * `parseNameOfNewTreeItem`, and a moved one goes through `moveTreeItemToFolder`, which apply them.
 */
export function addOrReplaceTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree>,
): FolderTree<FolderIdOfTree, EntryOfTree> {
    return isFolder(treeItem)
        ? { ...tree, foldersById: new Map(tree.foldersById).set(treeItem.id, treeItem) }
        : { ...tree, entriesById: new Map(tree.entriesById).set(treeItem.id, treeItem) };
}

/** The tree without this tree item. If it is a folder, everything inside it goes away with it, at every depth. */
export function removeTreeItemAndItsContents<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    removedTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): FolderTree<FolderIdOfTree, EntryOfTree> {
    const isKept = (treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree>) =>
        !isTreeItemInsideOrSameAs(tree, treeItem.id, removedTreeItemId);
    return {
        foldersById: new Map([...tree.foldersById].filter(([, folder]) => isKept(folder))),
        entriesById: new Map([...tree.entriesById].filter(([, entry]) => isKept(entry))),
    };
}

/**
 * What comes of asking for a tree item to be moved into a folder: the tree with the item moved,
 * or the reason why the move is refused, in which case no tree was made.
 */
type TreeItemMoveResult<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> =
    | { readonly outcome: 'moved'; readonly tree: FolderTree<FolderIdOfTree, EntryOfTree> }
    | { readonly outcome: 'refused'; readonly reason: ReasonTreeItemCannotMove };

/**
 * Moves a tree item into another folder, IF THE RULES ALLOW IT (see `ReasonTreeItemCannotMove`): the caller
 * asks for the move, and is told what came of it. So a tree in which a folder is inside itself, or in which
 * two tree items of one folder have the same name, can't come out of a move.
 *
 * A folder takes everything inside it along, because what it contains points at the folder, not at where
 * the folder is.
 */
export function moveTreeItemToFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    tree: FolderTree<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
    destinationFolderId: ParentFolderIdIn<FolderIdOfTree>,
): TreeItemMoveResult<FolderIdOfTree, EntryOfTree> {
    const reasonTreeItemCannotMove = getReasonTreeItemCannotMoveToFolder(tree, treeItemId, destinationFolderId);
    if (reasonTreeItemCannotMove !== null) {
        return { outcome: 'refused', reason: reasonTreeItemCannotMove };
    }
    const treeItem = getTreeItemById(tree, treeItemId);
    // The two branches read the same. They are two because each is a tree item of another type,
    // and the compiler checks each on its own.
    const movedTreeItem: TreeItemIn<FolderIdOfTree, EntryOfTree> = isFolder(treeItem)
        ? { ...treeItem, parentFolderId: destinationFolderId }
        : { ...treeItem, parentFolderId: destinationFolderId };
    return { outcome: 'moved', tree: addOrReplaceTreeItem(tree, movedTreeItem) };
}
