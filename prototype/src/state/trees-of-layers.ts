/**
 * The tree of each layer, as the code that works on either tree is given it: `SCHEMA_TREE` and `DATA_TREE`.
 *
 * WHY THESE TWO OBJECTS EXIST
 *
 * The update functions and the views of a tree are written once, for either layer's tree (see "One tree,
 * written once" in src/domain/tree-items.ts). They are given the types of a tree, and never a layer as a type.
 * But they still need to do a few things that are different for each layer: find the tree's state in the
 * application's state, put a changed one back, create a tree item with an id of the layer, add the layer's
 * name to an action. Each of the two objects below does those things for its own layer, with its own types,
 * and the code that works on either tree is handed one of them:
 *
 *     activateTreeItem(state, SCHEMA_TREE, treeItemId)    // treeItemId can only be the id of a Schema tree item
 *
 * Each object is written out in full, once per layer: there is no layer parameter to fill in.
 *
 * This file is pure: it never touches the page.
 */
import {
    createNewDataTreeItem, DATA_TREE_ITEM_KIND_LABELS, type DataEntry, type DataFolderId,
} from '../domain/data-layer';
import type { Layer } from '../domain/layers';
import {
    createNewSchemaTreeItem, SCHEMA_TREE_ITEM_KIND_LABELS, type SchemaEntry, type SchemaFolderId,
} from '../domain/schema-layer';
import type {
    FolderIdOfAnyTree, ParentFolderIdIn, TreeEntry, TreeItemIn, TreeItemKindIn, TreeItemNumber,
} from '../domain/tree-items';
import type { TreeItemName } from '../domain/tree-item-names';
import type { Action, DataLayerAction, SchemaLayerAction, TreeAction } from './actions';
import type { ApplicationState, TreeState } from './application-state';

/** One layer's tree, for the code that works on either tree. See the top of this file. */
export interface TreeOfLayer<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    /** The name of the layer. It is the name of the tree's root folder, and is part of the ids of the tree's elements. */
    readonly layer: Layer;
    /** The state of this tree, in the application's state. */
    readonly getTreeState: (state: ApplicationState) => TreeState<FolderIdOfTree, EntryOfTree>;
    /**
     * The application's state, with some properties of this tree's state replaced. The properties that are not
     * named keep their value, and the other layer's tree is not touched:
     *
     *     SCHEMA_TREE.changeTreeState(state, { currentTreeItemId: null })
     */
    readonly changeTreeState: (
        state: ApplicationState,
        changedProperties: Partial<TreeState<FolderIdOfTree, EntryOfTree>>,
    ) => ApplicationState;
    /** A new tree item of this tree, with an id of its layer: see `createNewSchemaTreeItem` and `createNewDataTreeItem`. */
    readonly createNewTreeItem: (
        treeItemNumber: TreeItemNumber,
        treeItemKind: TreeItemKindIn<EntryOfTree>,
        name: TreeItemName,
        parentFolderId: ParentFolderIdIn<FolderIdOfTree>,
    ) => TreeItemIn<FolderIdOfTree, EntryOfTree>;
    /** An action about this tree, with the name of its layer added: what the views of a tree dispatch. */
    readonly toLayerAction: (treeAction: TreeAction<FolderIdOfTree, EntryOfTree>) => Action;
    /** What each kind of tree item of this tree is called on screen ("Composite"). */
    readonly treeItemKindLabels: Readonly<Record<TreeItemKindIn<EntryOfTree>, string>>;
    /** The kinds of tree item that the user can add to this tree: one "+" button for each, in the order of the buttons. */
    readonly treeItemKindsThatCanBeAdded: readonly TreeItemKindIn<EntryOfTree>[];
    /** The message shown in place of the tree while it has no tree item at all. */
    readonly emptyTreeMessage: string;
}

/** The tree of the Schema layer. */
export const SCHEMA_TREE: TreeOfLayer<SchemaFolderId, SchemaEntry> = {
    layer: 'Schema',
    getTreeState: state => state.schemaTreeState,
    changeTreeState: (state, changedProperties) =>
        ({ ...state, schemaTreeState: { ...state.schemaTreeState, ...changedProperties } }),
    createNewTreeItem: createNewSchemaTreeItem,
    toLayerAction: (treeAction): SchemaLayerAction => ({ ...treeAction, layer: 'Schema' }),
    treeItemKindLabels: SCHEMA_TREE_ITEM_KIND_LABELS,
    treeItemKindsThatCanBeAdded: ['enumeration', 'composite', 'folder'],
    emptyTreeMessage: 'No schema items yet.',
};

/** The tree of the Data layer. */
export const DATA_TREE: TreeOfLayer<DataFolderId, DataEntry> = {
    layer: 'Data',
    getTreeState: state => state.dataTreeState,
    changeTreeState: (state, changedProperties) =>
        ({ ...state, dataTreeState: { ...state.dataTreeState, ...changedProperties } }),
    createNewTreeItem: createNewDataTreeItem,
    toLayerAction: (treeAction): DataLayerAction => ({ ...treeAction, layer: 'Data' }),
    treeItemKindLabels: DATA_TREE_ITEM_KIND_LABELS,
    treeItemKindsThatCanBeAdded: ['folder', 'collection', 'chart'],
    emptyTreeMessage: 'No data items yet.',
};
