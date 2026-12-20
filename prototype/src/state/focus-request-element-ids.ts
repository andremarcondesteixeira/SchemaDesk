/**
 * The ids of the elements that the state can ask the keyboard focus for.
 *
 * WHY THESE IDS ARE IN THE STATE FOLDER, AND NO OTHERS
 *
 * An id belongs to the page, and the page is the views' business. So the id of an element is defined
 * in the view that draws the element (src/views/), with one exception: the ids of this file.
 *
 * The exception comes from the keyboard focus. Where the focus goes after an action is a rule about how
 * the page behaves, so an update function decides it (src/state/updates/). An update function can't
 * touch the page: it names the element that should get the focus, by its id, in the state
 * (`FocusRequest.elementId`), and the keyboard focus service moves the focus there once the page is drawn.
 *
 * So for these elements, and for these only, two parts of the code that never talk to each other must
 * agree on an id: the update function that asks for the focus, and the view that draws the element.
 * Both build the id with the same function from this file, so they can't disagree. And the file is here,
 * not in src/views/, because the state folder imports nothing from the views (see "Which folder may use
 * which" in prototype/README.md), while the views may import from the state folder.
 *
 * THE RULE: an id is in this file only if an update function asks for the focus on its element.
 * Every other id is in the file of the view that draws its element.
 *
 * THE TREE ITEMS HAVE NOTHING HERE, ALTHOUGH THEY GET THE FOCUS
 *
 * The element of a tree item has the item's own id as its id ("tree-item-3"), which is unique across both
 * layers. There is nothing to build, so there is no function for it: the update function that asks for
 * the focus on a tree item passes the item's id as it is, and the folder tree view gives the same id to
 * the item's element. (A function for it could only return what it was given.)
 */
import type { TreeItemKind } from '../domain/tree-item-kinds';
import type { Layer } from '../domain/layers';

/**
 * The "No entry open." message that the main panel shows while no tab is open.
 * It gets the focus when the last tab is closed (see `closeEntryTab`).
 */
export const NO_ENTRY_OPEN_MESSAGE_ID = 'No-Entry-Open';

/** The tab of a layer, in the navigation panel: "Schema-Tab". It gets the focus when a key selects it. */
export function getLayerTabId(layer: Layer): string {
    return `${layer}-Tab`;
}

/**
 * One of a layer's "+" buttons: "Schema-Add-composite".
 * It gets the focus back when the tree item it added has its name, or when the user gives up with Escape.
 */
export function getAddTreeItemButtonId(layer: Layer, treeItemKind: TreeItemKind): string {
    return `${layer}-Add-${treeItemKind}`;
}

/**
 * The input where the user types a new tree item's name. A tree has at most one at a time: "Schema-Tree-new-tree-item".
 * It gets the focus when a "+" button is pressed.
 */
export function getNewTreeItemNameInputId(layer: Layer): string {
    return `${layer}-Tree-new-tree-item`;
}

/**
 * The tab of an open entry, in the main panel: "tree-item-3-Tab".
 * It gets the focus when a key selects it, and when the tab next to it is closed.
 */
export function getEntryTabId(entryId: string): string {
    return `${entryId}-Tab`;
}
