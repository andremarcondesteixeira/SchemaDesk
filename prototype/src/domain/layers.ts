/**
 * The layers of SchemaDesk.
 *
 * A LAYER is one of the two halves of the application: "Schema" (how the data is shaped)
 * and "Data" (the data itself). Each layer has its own tab in the navigation panel,
 * its own row of "+" buttons, and its own tree of tree items.
 *
 * This file only names the layers. What each layer's tree holds has a file per layer, with types of its own:
 * schema-layer.ts and data-layer.ts.
 *
 * This file is pure data: it has no logic and it never touches the page.
 */

/** Every layer, in the order of their tabs in the navigation panel. */
export const LAYERS = ['Schema', 'Data'] as const;

/**
 * The name of a layer. The name is also the text shown on the layer's tab, and the name of the root folder
 * of the layer's tree: the folder that everything in the tree is inside (see `ROOT_FOLDER` in tree-items.ts).
 *
 * It is only a name. Nothing of a layer's tree is typed by it: each layer has its own types.
 */
export type Layer = (typeof LAYERS)[number];
