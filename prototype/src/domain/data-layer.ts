/**
 * What the Data layer's tree holds: its folders and its entries, each with a type of its own.
 *
 * The Data layer holds the data itself. Its entries are collections and charts, and nothing else:
 * a `DataEntry` can't be a composite, and the id of a Data tree item ("data-folder-3", "data-entry-4")
 * can't be given where the id of a Schema tree item is expected. The Schema layer has its own file, written
 * the same way (schema-layer.ts): the two are kept apart on purpose, so that the compiler keeps the layers apart.
 *
 * The rules of the tree are the same for both layers, so they are written once, in tree-items.ts, which
 * these types are given to.
 *
 * This file is pure: it never touches the page.
 */
import type { FolderTree, ParentFolderIdIn, TreeEntry, TreeFolder, TreeItemNumber } from './tree-items';
import type { TreeItemName } from './tree-item-names';

/** The id of a folder of the Data tree: "data-folder-3". */
export type DataFolderId = `data-folder-${number}`;

/** The id of an entry of the Data tree: "data-entry-3". */
export type DataEntryId = `data-entry-${number}`;

/** The id of a tree item of the Data tree, folder or entry. It is also the id of the item's element in the page. */
export type DataTreeItemId = DataFolderId | DataEntryId;

/** The kinds of entry of the Data layer. */
export type DataEntryKind = 'collection' | 'chart';

/** The kinds of tree item that the Data tree can contain: a folder, or one of its kinds of entry. */
export type DataTreeItemKind = 'folder' | DataEntryKind;

/** A folder of the Data tree. */
export type DataLayerFolder = TreeFolder<DataFolderId>;

/** An entry of the Data tree: a collection or a chart. */
export interface DataEntry extends TreeEntry<DataFolderId> {
    readonly id: DataEntryId;
    readonly kind: DataEntryKind;
}

/** A tree item of the Data tree. */
export type DataTreeItem = DataLayerFolder | DataEntry;

/** The tree of the Data layer. */
export type DataTree = FolderTree<DataFolderId, DataEntry>;

/** The folder a tree item of the Data tree is directly in. */
export type DataParentFolderId = ParentFolderIdIn<DataFolderId>;

/**
 * What each kind of tree item of the Data layer is called: on the "+" buttons, in the accessible names
 * ("Orders, Collection"), and in the placeholder shown in an entry's tab.
 */
export const DATA_TREE_ITEM_KIND_LABELS: Readonly<Record<DataTreeItemKind, string>> = {
    folder: 'Folder',
    collection: 'Collection',
    chart: 'Chart',
};

/**
 * A new tree item of the Data tree, as it is right after the user named it.
 * Its id is made of its number: "data-folder-3" for a folder, "data-entry-3" for an entry.
 *
 * The tree item is not in the tree yet: `addOrReplaceTreeItem` (tree-items.ts) puts it there. This does not
 * check that the name is free in that folder: callers get the name from `parseNameOfNewTreeItem`.
 *
 * @param treeItemNumber a number that no tree item of either layer was given before. The caller chooses it,
 *                       because the caller is the one that knows which numbers were given already
 *                       (see `nextTreeItemNumber` in the state).
 */
export function createNewDataTreeItem(
    treeItemNumber: TreeItemNumber,
    treeItemKind: DataTreeItemKind,
    name: TreeItemName,
    parentFolderId: DataParentFolderId,
): DataTreeItem {
    return treeItemKind === 'folder'
        ? { id: `data-folder-${treeItemNumber}`, kind: 'folder', name, parentFolderId }
        : { id: `data-entry-${treeItemNumber}`, kind: treeItemKind, name, parentFolderId };
}
