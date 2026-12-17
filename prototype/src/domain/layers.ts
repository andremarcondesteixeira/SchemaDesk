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

/** What is different from one layer to the other. */
export interface LayerDefinition {
    /** The kinds of tree item that this layer's tree can contain, in the order of the layer's "+" buttons. */
    readonly treeItemKindsThatCanBeAdded: readonly TreeItemKind[];
    /** The message shown in place of the tree while the layer has no tree item at all. */
    readonly emptyTreeMessage: string;
}

export const LAYER_DEFINITIONS: Record<Layer, LayerDefinition> = {
    Schema: {
        treeItemKindsThatCanBeAdded: ['enumeration', 'composite', 'folder'],
        emptyTreeMessage: 'No schema items yet.',
    },
    Data: {
        treeItemKindsThatCanBeAdded: ['folder', 'collection', 'chart'],
        emptyTreeMessage: 'No data items yet.',
    },
};
