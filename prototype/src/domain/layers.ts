/**
 * The layers of SchemaDesk.
 *
 * A LAYER is one of the two halves of the application: "Schema" (how the data is shaped)
 * and "Data" (the data itself). Each layer has its own tab in the navigation panel,
 * its own row of "+" buttons, and its own tree of tree items.
 *
 * This file is pure data: it has no logic and it never touches the page.
 */
import type { TreeItemKind } from './tree-item-kinds';

/** Every layer, in the order of their tabs in the navigation panel. */
export const LAYERS = ['Schema', 'Data'] as const;

/**
 * The name of a layer. The name is also the text shown on the layer's tab, and the name of the root folder
 * of the layer's tree: the folder that everything in the tree is inside (see `ROOT_FOLDER` in tree-items.ts).
 */
export type Layer = (typeof LAYERS)[number];

/**
 * The kinds of tree item that the tree of each layer can contain. A composite belongs to the Schema layer
 * and a chart to the Data layer; a folder can be in either.
 *
 * The types below are built from this one, so that a layer is never paired with a kind it does not have:
 * `{ layer: 'Schema', treeItemKind: 'chart' }` does not compile.
 *
 * (`extends Readonly<Record<Layer, TreeItemKind>>` makes the compiler check this list itself: every layer
 * must be in it, and every kind named in it must be a `TreeItemKind`.)
 */
export interface TreeItemKindByLayer extends Readonly<Record<Layer, TreeItemKind>> {
    readonly Schema: 'enumeration' | 'composite' | 'folder';
    readonly Data: 'folder' | 'collection' | 'chart';
}

/** A layer together with one of the kinds of tree item that its tree can contain. */
export interface LayerAndTreeItemKindOf<SomeLayer extends Layer> {
    readonly layer: SomeLayer;
    readonly treeItemKind: TreeItemKindByLayer[SomeLayer];
}

/**
 * A layer together with one of ITS kinds of tree item, for any layer:
 * `{ layer: 'Schema', treeItemKind: 'composite' }` or `{ layer: 'Data', treeItemKind: 'chart' }`,
 * and never a Schema layer with a chart.
 */
export type LayerAndTreeItemKind = { readonly [SomeLayer in Layer]: LayerAndTreeItemKindOf<SomeLayer> }[Layer];

/** What is different from one layer to the other. */
export interface LayerDefinition<SomeLayer extends Layer> {
    /**
     * The new tree items that the user can add to this layer's tree: one per "+" button, in the order of
     * the buttons. Each names its layer again, next to its kind, so that whoever takes one from this list
     * holds a pair that the compiler knows to be allowed.
     */
    readonly newTreeItemsThatCanBeAdded: readonly LayerAndTreeItemKindOf<SomeLayer>[];
    /** The message shown in place of the tree while the layer has no tree item at all. */
    readonly emptyTreeMessage: string;
}

/** What is different from one layer to the other, for each layer. */
export const LAYER_DEFINITIONS: { readonly [SomeLayer in Layer]: LayerDefinition<SomeLayer> } = {
    Schema: {
        newTreeItemsThatCanBeAdded: [
            { layer: 'Schema', treeItemKind: 'enumeration' },
            { layer: 'Schema', treeItemKind: 'composite' },
            { layer: 'Schema', treeItemKind: 'folder' },
        ],
        emptyTreeMessage: 'No schema items yet.',
    },
    Data: {
        newTreeItemsThatCanBeAdded: [
            { layer: 'Data', treeItemKind: 'folder' },
            { layer: 'Data', treeItemKind: 'collection' },
            { layer: 'Data', treeItemKind: 'chart' },
        ],
        emptyTreeMessage: 'No data items yet.',
    },
} as const;
