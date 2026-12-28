/**
 * What the Schema layer's tree holds: its folders and its entries, each with a type of its own.
 *
 * The Schema layer says how the data is shaped. Its entries are composites and enumerations, and nothing else:
 * a `SchemaEntry` can't be a chart, and the id of a Schema tree item ("schema-folder-3", "schema-entry-4")
 * can't be given where the id of a Data tree item is expected. The Data layer has its own file, written the
 * same way (data-layer.ts): the two are kept apart on purpose, so that the compiler keeps the layers apart.
 *
 * The rules of the tree are the same for both layers, so they are written once, in tree-items.ts, which
 * these types are given to.
 *
 * This file is pure: it never touches the page.
 */
import type { FolderTree, ParentFolderIdIn, TreeEntry, TreeFolder, TreeItemNumber } from './tree-items';
import type { TreeItemName } from './tree-item-names';

/** The id of a folder of the Schema tree: "schema-folder-3". */
export type SchemaFolderId = `schema-folder-${number}`;

/** The id of an entry of the Schema tree: "schema-entry-3". */
export type SchemaEntryId = `schema-entry-${number}`;

/** The id of a tree item of the Schema tree, folder or entry. It is also the id of the item's element in the page. */
export type SchemaTreeItemId = SchemaFolderId | SchemaEntryId;

/** The kinds of entry of the Schema layer. */
export type SchemaEntryKind = 'composite' | 'enumeration';

/** The kinds of tree item that the Schema tree can contain: a folder, or one of its kinds of entry. */
export type SchemaTreeItemKind = 'folder' | SchemaEntryKind;

/** A folder of the Schema tree. */
export type SchemaLayerFolder = TreeFolder<SchemaFolderId>;

/** An entry of the Schema tree: a composite or an enumeration. */
export interface SchemaEntry extends TreeEntry<SchemaFolderId> {
    readonly id: SchemaEntryId;
    readonly kind: SchemaEntryKind;
}

/** A tree item of the Schema tree. */
export type SchemaTreeItem = SchemaLayerFolder | SchemaEntry;

/** The tree of the Schema layer. */
export type SchemaTree = FolderTree<SchemaFolderId, SchemaEntry>;

/** The folder a tree item of the Schema tree is directly in. */
export type SchemaParentFolderId = ParentFolderIdIn<SchemaFolderId>;

/**
 * What each kind of tree item of the Schema layer is called: on the "+" buttons, in the accessible names
 * ("Order, Composite"), and in the placeholder shown in an entry's tab.
 */
export const SCHEMA_TREE_ITEM_KIND_LABELS: Readonly<Record<SchemaTreeItemKind, string>> = {
    folder: 'Folder',
    composite: 'Composite',
    enumeration: 'Enumeration',
};

/**
 * A new tree item of the Schema tree, as it is right after the user named it.
 * Its id is made of its number: "schema-folder-3" for a folder, "schema-entry-3" for an entry.
 *
 * The tree item is not in the tree yet: `addOrReplaceTreeItem` (tree-items.ts) puts it there. This does not
 * check that the name is free in that folder: callers get the name from `parseNameOfNewTreeItem`.
 *
 * @param treeItemNumber a number that no tree item of either layer was given before. The caller chooses it,
 *                       because the caller is the one that knows which numbers were given already
 *                       (see `nextTreeItemNumber` in the state).
 */
export function createNewSchemaTreeItem(
    treeItemNumber: TreeItemNumber,
    treeItemKind: SchemaTreeItemKind,
    name: TreeItemName,
    parentFolderId: SchemaParentFolderId,
): SchemaTreeItem {
    return treeItemKind === 'folder'
        ? { id: `schema-folder-${treeItemNumber}`, kind: 'folder', name, parentFolderId }
        : { id: `schema-entry-${treeItemNumber}`, kind: treeItemKind, name, parentFolderId };
}
