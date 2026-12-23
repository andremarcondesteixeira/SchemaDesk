/**
 * The kinds of tree item a tree can contain.
 *
 * Vocabulary used everywhere in the code:
 *
 *   - A TREE ITEM is anything shown as a row in a tree.
 *   - A FOLDER is a tree item that only organizes other items. It can be expanded and collapsed.
 *     It is never opened in a tab and has nothing to save.
 *   - An ENTRY is any tree item that is not a folder: a composite, an enumeration, a collection or a chart.
 *     An entry opens in a tab of the main panel, and can have unsaved changes.
 *
 * Which kinds each layer's tree can contain is in layers.ts.
 *
 * This file is pure data: it has no logic and it never touches the page.
 */

/** The kinds of entry. Composites and enumerations belong to the Schema layer; collections and charts to Data. */
export type EntryKind = 'composite' | 'enumeration' | 'collection' | 'chart';

/** Every kind of tree item: a folder, or one of the kinds of entry. */
export type TreeItemKind = 'folder' | EntryKind;

/**
 * What each kind of tree item is called on screen: on the "+" buttons, in the accessible names
 * ("Order, Composite"), and in the placeholder shown in an entry's tab.
 *
 * The icon of a kind is not here: it is the <symbol id="icon-<kind>"> at the top of prototype.html.
 */
export const TREE_ITEM_KIND_LABELS: Readonly<Record<TreeItemKind, string>> = {
    folder: 'Folder',
    composite: 'Composite',
    enumeration: 'Enumeration',
    collection: 'Collection',
    chart: 'Chart',
};
