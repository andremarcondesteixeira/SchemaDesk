/**
 * Everything the page shows, as one plain object. It is never changed in place:
 * update() (update.ts) returns a new state for each thing that happens, and the views (views/) draw it.
 */
import { LAYERS, type ItemKind, type Layer } from '../domain/item-kinds';
import { isFolder, isWithin, type Entry, type FolderId, type Items } from '../domain/item-tree';

/** The item being named, before it exists: what it is, where it goes, and what's wrong with the name tried last. */
export interface Naming {
    readonly kind: ItemKind;
    readonly folder: FolderId;
    readonly error: string | null;
}

export interface Drag {
    /** The id of the item being dragged */
    readonly item: string;
    /** The folder a drop would go into right now (null: the top of the tree); undefined while the pointer is outside the tree */
    readonly over: FolderId | undefined;
}

/** A folder that can't take the dragged item because of its name, and the explanation shown under it. */
export interface RefusedDrop {
    readonly folder: FolderId;
    readonly message: string;
}

export interface TreeState {
    readonly items: Items;
    /** The highlighted item: the selected tab's entry, or the item the user activated last */
    readonly selected: string | null;
    /** The item the user focused last. It's the tree's Tab stop, and decides which folder new items go into. */
    readonly cursor: string | null;
    readonly naming: Naming | null;
    readonly drag: Drag | null;
    /** Stays after the drag is over, until the user does something else, so that it can be read */
    readonly refusedDrop: RefusedDrop | null;
}

export interface AppState {
    /** The layer whose tab is selected in the navigation panel */
    readonly layer: Layer;
    readonly trees: Readonly<Record<Layer, TreeState>>;
    /** The ids of the entries that have a tab in the main panel, in tab order */
    readonly openEntries: readonly string[];
    /** The entry whose tab is selected */
    readonly selectedEntry: string | null;
    /** The width the user gave the navigation panel, in pixels. Null until they resize it: the stylesheet decides. */
    readonly navigationWidth: number | null;
    /**
     * Measured on the page (start.ts): how wide the navigation panel really is, and the width it shares
     * with the main panel. Not the same as what the user asked for when the window is too narrow for it.
     */
    readonly panels: { readonly navigation: number; readonly available: number } | null;
    /** While the resize handle is dragged: where the pointer was, and how wide the panel, when it started */
    readonly resizing: { readonly pointerX: number; readonly width: number } | null;
    /**
     * The element that the last update wants the keyboard focus on. A new object every time it is asked for,
     * so asking twice for the same element moves the focus twice.
     */
    readonly focus: { readonly elementId: string } | null;
    /** Numbers the items, so that each gets an id of its own */
    readonly nextItemNumber: number;
}

const EMPTY_TREE: TreeState = { items: {}, selected: null, cursor: null, naming: null, drag: null, refusedDrop: null };

export const INITIAL_STATE: AppState = {
    layer: 'Schema',
    trees: { Schema: EMPTY_TREE, Data: EMPTY_TREE },
    openEntries: [],
    selectedEntry: null,
    navigationWidth: null,
    panels: null,
    resizing: null,
    focus: null,
    nextItemNumber: 1,
};

/** The open entries themselves, in tab order. An entry lives in the tree of its layer. */
export function openEntries(state: AppState): Entry[] {
    return state.openEntries.map(id => {
        const item = LAYERS.map(layer => state.trees[layer].items[id]).find(found => found !== undefined);
        if (!item || isFolder(item)) {
            throw new Error(`The open entry "${id}" is in no tree.`);
        }
        return item;
    });
}

/**
 * The closed folder that a dragged item is resting on, if any. It opens after a moment (start.ts), so that
 * the folders inside it can be reached; even one that refuses the item, since the user may be heading further in.
 */
export function folderUnderDrag(tree: TreeState): string | null {
    const over = tree.drag?.over;
    const folder = over == null ? undefined : tree.items[over];
    if (!tree.drag || !folder || !isFolder(folder) || folder.expanded) {
        return null;
    }
    return isWithin(tree.items, folder.id, tree.drag.item) ? null : folder.id;
}
