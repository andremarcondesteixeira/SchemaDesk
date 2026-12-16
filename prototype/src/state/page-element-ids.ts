/**
 * The ids of the page's elements that something else refers to: update() names the element
 * the focus goes to, and ARIA attributes link tabs to their panels. An item's element has the item's own id.
 */
import type { ItemKind, Layer } from '../domain/item-kinds';

export const NAVIGATION_PANEL_ID = 'Left-Panel';
export const MAIN_PANEL_ID = 'Main-Panel';
export const NO_ENTRY_MESSAGE_ID = 'No-Entry-Open';

export const layerTabId = (layer: Layer) => `${layer}-Tab`;
export const treeId = (layer: Layer) => `${layer}-Tree`;
export const addButtonId = (layer: Layer, kind: ItemKind) => `${layer}-Add-${kind}`;
export const nameInputId = (layer: Layer) => `${layer}-Tree-new-item`;
export const entryTabId = (entryId: string) => `${entryId}-Tab`;

/** The panel a tab shows */
export const contentId = (tabId: string) => `${tabId}-Content`;
