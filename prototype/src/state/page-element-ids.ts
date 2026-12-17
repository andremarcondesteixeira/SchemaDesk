/**
 * The ids of the page's elements that some other part of the code refers to.
 *
 * WHY THE IDS ARE IN ONE PLACE
 *
 * An id is a promise between two parts of the code that never talk to each other directly:
 *
 *   - `updateApplicationState` asks for the keyboard focus by naming an element's id
 *     (`FocusRequest.elementId`), and a view gives that id to the element it builds;
 *   - a tab says which panel it controls, and a panel says which tab labels it, by id (ARIA attributes);
 *   - the services find the panels they measure by id.
 *
 * Both sides build the id with the same function from this file, so they can't disagree.
 *
 * The ids are also what the function that updates the page (src/dom/update-element-in-page.ts) uses to
 * recognize an element from one drawing to the next: an element that keeps its id is kept, not rebuilt.
 */
import type { TreeItemKind } from '../domain/tree-item-kinds';
import type { Layer } from '../domain/layers';

/** The element that the whole application is drawn into. It is the only element written in prototype.html. */
export const APPLICATION_ELEMENT_ID = 'app';

/** The left panel, with the layer tabs and the trees. */
export const NAVIGATION_PANEL_ID = 'Navigation-Panel';

/** The right panel, with one tab per open entry. */
export const MAIN_PANEL_ID = 'Main-Panel';

/** The "No entry open." message that the main panel shows while no tab is open. */
export const NO_ENTRY_OPEN_MESSAGE_ID = 'No-Entry-Open';

/** The tab of a layer, in the navigation panel: "Schema-Tab". */
export function getLayerTabId(layer: Layer): string {
    return `${layer}-Tab`;
}

/** The element around a layer's tree, which also holds the tree's messages: "Schema-Tree". */
export function getFolderTreeId(layer: Layer): string {
    return `${layer}-Tree`;
}

/** One of a layer's "+" buttons: "Schema-Add-composite". */
export function getAddTreeItemButtonId(layer: Layer, treeItemKind: TreeItemKind): string {
    return `${layer}-Add-${treeItemKind}`;
}

/** The input where the user types a new tree item's name. A tree has at most one at a time: "Schema-Tree-new-tree-item". */
export function getNewTreeItemNameInputId(layer: Layer): string {
    return `${layer}-Tree-new-tree-item`;
}

/** The message under the name input, saying what is wrong with the name: "Schema-Tree-new-tree-item-error". */
export function getNewTreeItemNameErrorId(layer: Layer): string {
    return `${getNewTreeItemNameInputId(layer)}-error`;
}

/**
 * The row that holds the name input: "Schema-Tree-new-tree-item-composite-row".
 *
 * The kind of tree item is part of the id on purpose. An element that keeps its id from one drawing to the next
 * is kept in the page, with whatever was typed in it. When the user presses another "+" button while naming,
 * the row gets another id, so it is a new element, and its input starts empty.
 */
export function getNewTreeItemNameInputRowId(layer: Layer, treeItemKind: TreeItemKind): string {
    return `${getNewTreeItemNameInputId(layer)}-${treeItemKind}-row`;
}

/** The element of a tree item in its tree. It is the item's own id, which is unique across both layers. */
export function getTreeItemElementId(treeItemId: string): string {
    return treeItemId;
}

/**
 * The explanation of a refused drop, in a layer's tree: "Schema-Refused-Drop-Explanation".
 * A tree shows one at most. It needs an id because it comes and goes in front of elements that stay
 * (see the rule at the top of src/dom/update-element-in-page.ts).
 */
export function getRefusedDropExplanationId(layer: Layer): string {
    return `${layer}-Refused-Drop-Explanation`;
}

/** The tab of an open entry, in the main panel: "tree-item-3-Tab". */
export function getEntryTabId(entryId: string): string {
    return `${entryId}-Tab`;
}

/** The element that holds an entry's tab together with the tab's close button: "tree-item-3-Tab-With-Close-Button". */
export function getEntryTabWithCloseButtonId(entryId: string): string {
    return `${getEntryTabId(entryId)}-With-Close-Button`;
}

/** The panel that a tab shows when it is selected. Works for layer tabs and entry tabs alike: "Schema-Tab-Content". */
export function getTabPanelId(tabId: string): string {
    return `${tabId}-Content`;
}
