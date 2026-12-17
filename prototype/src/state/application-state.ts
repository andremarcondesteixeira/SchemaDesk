/**
 * The shape of the application's state, and the state the application starts with.
 *
 * THE STATE IS EVERYTHING THE PAGE SHOWS
 *
 * One plain object describes all of it: the items of each tree, which folders are open, which tabs are open,
 * what is being dragged, how wide the panels are. The views (src/views/) draw the page from this object and
 * from nothing else, so two equal states always give the same page.
 *
 * THE STATE IS NEVER CHANGED IN PLACE
 *
 * Every property is `readonly`. When something happens, `updateApplicationState`
 * (update-application-state.ts) builds a NEW state object and the old one is left as it was.
 *
 * This file only has types and the starting value. It has no logic:
 *   - how the state changes is in update-application-state.ts and the files in updates/;
 *   - values worked out from the state are in state-selectors.ts.
 */
import type { ItemKind } from '../domain/item-kinds';
import type { Layer } from '../domain/layers';
import type { ItemsById, ParentFolderId } from '../domain/item-tree';

// ---------------------------------------------------------------------------------------------------------------------
// The state of one tree
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A new item whose name the user is typing. The item does not exist yet: it is added to the tree when
 * the user presses Enter with a name that is allowed. Until then the tree shows an input row in its place.
 *
 * The text being typed is NOT here: it stays in the page's <input> and is read when Enter is pressed.
 */
export interface NewItemBeingNamed {
    /** What the new item will be. Decided by the "+" button that was pressed. */
    readonly itemKind: ItemKind;
    /** The folder the new item will be created in. The input row is shown inside this folder. */
    readonly parentFolderId: ParentFolderId;
    /** What is wrong with the name that was submitted last, as a sentence for the user; `null` when nothing is. */
    readonly errorMessage: string | null;
}

/**
 * Stands for "the pointer is not over this tree", in `ItemDrag.destinationFolderIdUnderPointer`.
 *
 * It can't be `null`, because `null` is already `ROOT_FOLDER`: a real place to drop.
 * Written with a name instead of a bare `undefined`, so that the code says what it means.
 */
export const POINTER_OUTSIDE_TREE = undefined;

/** An item of the tree that the user is dragging right now, to move it to another folder. */
export interface ItemDrag {
    readonly draggedItemId: string;
    /**
     * The folder the dragged item would go into if it were dropped at this instant:
     *   - a folder's id:          the pointer is over that folder's row, or over an entry inside that folder;
     *   - `ROOT_FOLDER`:          the pointer is over the tree's empty space, or over an entry directly in the root folder;
     *   - `POINTER_OUTSIDE_TREE`: the pointer has left the tree, so a drop would go nowhere.
     *
     * This says where the pointer is, not whether the drop is allowed there.
     */
    readonly destinationFolderIdUnderPointer: ParentFolderId | typeof POINTER_OUTSIDE_TREE;
}

/**
 * A drop that was refused because the destination already has an item with the dragged item's name.
 * The tree outlines the folder in red and shows the explanation under it.
 */
export interface RefusedDrop {
    /** The folder that refuses the item; `ROOT_FOLDER` when it is the root folder that refuses it. */
    readonly refusingFolderId: ParentFolderId;
    /** The sentence shown to the user. */
    readonly explanation: string;
}

/** Everything about one layer's tree. Each layer has its own, and they don't affect each other. */
export interface TreeState {
    /** Every item of the tree. See src/domain/item-tree.ts for how a tree is stored. */
    readonly itemsById: ItemsById;
    /**
     * The id of the item drawn with a highlighted background (and announced as "selected"), or `null` for none.
     * It is the entry of the selected tab, or the item the user clicked last (which may be a folder).
     */
    readonly highlightedItemId: string | null;
    /**
     * The id of the tree's "current item": the item the keyboard focus was on last, or `null` for none.
     * It matters for two things:
     *   - it is the one item of the tree that the Tab key stops on (the others are reached with the arrow keys);
     *   - new items are created in its folder (see `getDestinationFolderId` in item-tree.ts).
     *
     * It is not the same as the highlighted item: moving with the arrow keys changes the current item
     * and leaves the highlight where it was.
     */
    readonly currentItemId: string | null;
    /** The new item being named, or `null` when the user is not adding an item to this tree. */
    readonly newItemBeingNamed: NewItemBeingNamed | null;
    /** The drag in progress in this tree, or `null` when nothing of this tree is being dragged. */
    readonly itemDrag: ItemDrag | null;
    /**
     * The refused drop to explain, or `null`. It outlives the drag: the explanation stays on screen
     * after the item is released, until the user does anything else, so that there is time to read it.
     */
    readonly refusedDrop: RefusedDrop | null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The state of the two panels
// ---------------------------------------------------------------------------------------------------------------------

/** Widths read from the page, in pixels. See `ApplicationState.measuredPanelWidths`. */
export interface MeasuredPanelWidths {
    /** How wide the navigation panel is on screen right now. */
    readonly navigationPanel: number;
    /** The width of the navigation panel plus the main panel: the room that the two of them share. */
    readonly bothPanels: number;
}

/** What is remembered while the user drags the resize handle, from the moment the drag started. */
export interface ResizeHandleDrag {
    /** The pointer's horizontal position when the drag started, in pixels from the left of the window. */
    readonly pointerXAtStart: number;
    /** How wide the navigation panel was when the drag started, in pixels. */
    readonly navigationPanelWidthAtStart: number;
}

// ---------------------------------------------------------------------------------------------------------------------
// The keyboard focus
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A request to move the keyboard focus to an element of the page.
 *
 * The state can't move the focus itself: it is only data. It says where the focus should go, and the keyboard
 * focus service (src/services/state-following/keyboard-focus-service.ts) does it once the page is drawn.
 *
 * A new object is created for every request. The service compares objects, not ids, so asking for the same
 * element twice in a row moves the focus twice, and an action that asks for nothing moves nothing.
 */
export interface FocusRequest {
    /** The id of the element to focus. The ids are built by the functions of page-element-ids.ts. */
    readonly elementId: string;
}

// ---------------------------------------------------------------------------------------------------------------------
// The whole state
// ---------------------------------------------------------------------------------------------------------------------

export interface ApplicationState {
    /** The layer whose tab is selected in the navigation panel. Its tree is the one on screen. */
    readonly selectedLayer: Layer;
    /** The state of each layer's tree. Both are kept, though only the selected layer's is on screen. */
    readonly treeByLayer: Readonly<Record<Layer, TreeState>>;

    /** The ids of the entries that have a tab in the main panel, in the order of the tabs. */
    readonly openEntryIds: readonly string[];
    /** The id of the entry whose tab is selected; `null` when no tab is open. */
    readonly selectedEntryId: string | null;

    /**
     * The width the user gave the navigation panel with the resize handle, in pixels.
     * `null` until they resize it for the first time: until then the stylesheet decides the width.
     */
    readonly requestedNavigationPanelWidth: number | null;
    /**
     * The widths the panels really have on screen, read from the page by the panel width measuring services.
     * `null` until the page has been measured for the first time.
     *
     * The measured width of the navigation panel is not always the requested one: when the window is too narrow
     * to give both panels their minimum, the stylesheet makes the navigation panel narrower than was asked for.
     */
    readonly measuredPanelWidths: MeasuredPanelWidths | null;
    /** The drag of the resize handle in progress, or `null` when the handle is not being dragged. */
    readonly resizeHandleDrag: ResizeHandleDrag | null;

    /** Where the last action wants the keyboard focus, or `null` if no action has asked yet. */
    readonly focusRequest: FocusRequest | null;

    /**
     * The number the next new item gets in its id ("item-1", "item-2", ...). One counter for both layers,
     * so that no two items ever share an id, and never reused, so that an id never comes back for another item.
     */
    readonly nextItemNumber: number;
}

/** A tree with no item in it, and nothing going on. */
const EMPTY_TREE_STATE: TreeState = {
    itemsById: {},
    highlightedItemId: null,
    currentItemId: null,
    newItemBeingNamed: null,
    itemDrag: null,
    refusedDrop: null,
};

/** The state the application starts with: the Schema layer selected, both trees empty, no tab open. */
export const INITIAL_APPLICATION_STATE: ApplicationState = {
    selectedLayer: 'Schema',
    treeByLayer: { Schema: EMPTY_TREE_STATE, Data: EMPTY_TREE_STATE },
    openEntryIds: [],
    selectedEntryId: null,
    requestedNavigationPanelWidth: null,
    measuredPanelWidths: null,
    resizeHandleDrag: null,
    focusRequest: null,
    nextItemNumber: 1,
};
