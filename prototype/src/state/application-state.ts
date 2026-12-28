/**
 * The shape of the application's state, and the state the application starts with.
 *
 * THE STATE IS EVERYTHING THE PAGE SHOWS
 *
 * One plain object describes all of it: the tree of each layer, which folders are expanded, which entries
 * are open in a tab, what is being dragged, how wide the panels are. The views (src/views/) draw the page
 * from this object and from nothing else, so two equal states always give the same page.
 *
 * WHAT IS THE TREE'S, AND WHAT IS THE GUI'S
 *
 * Each layer's tree (`TreeState.tree`) is what SchemaDesk is about: folders and entries, with their names,
 * as the domain models them (src/domain/). Everything else in this file is the GUI's: how the tree is shown
 * (expanded folders, the highlighted and the current tree item), the tabs of the entries, the drafts that
 * were never saved, the drags. The domain knows nothing of it.
 *
 * EACH LAYER HAS ITS OWN TYPES
 *
 * The Schema tree's state is a `SchemaTreeState`, the Data tree's a `DataTreeState`. Both are a
 * `TreeState` given the types of their own layer's tree, so that nothing of the one can be put in the other.
 *
 * THE STATE IS NEVER CHANGED IN PLACE
 *
 * Every property is `readonly`. When something happens, `updateApplicationState`
 * (update-application-state.ts) builds a NEW state object and the old one is left as it was.
 *
 * This file only has types and the function that makes the starting value. It has no logic:
 *   - how the state changes is in update-application-state.ts and the files in updates/;
 *   - values worked out from the state are in state-selectors.ts.
 */
import type { DataEntry, DataFolderId } from '../domain/data-layer';
import type { Layer } from '../domain/layers';
import type { SchemaEntry, SchemaFolderId } from '../domain/schema-layer';
import {
    createEmptyFolderTree, FIRST_TREE_ITEM_NUMBER,
    type FolderIdOfAnyTree, type FolderTree, type ParentFolderIdIn, type TreeEntry, type TreeItemIdIn, type TreeItemKindIn,
    type TreeItemNumber,
} from '../domain/tree-items';
import type { EntryTab } from './entry-tabs';
import type { FocusableElementId } from './focus-request-element-ids';
import type { PixelPosition, PixelWidth } from './pixels';

// ---------------------------------------------------------------------------------------------------------------------
// The state of one tree
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A new tree item whose name the user is typing. The item does not exist yet: it is added to the tree when
 * the user presses Enter with a name that is allowed. Until then the tree shows an input row in its place.
 *
 * The text being typed is NOT here: it stays in the page's <input> and is read when Enter is pressed.
 */
export interface NewTreeItemBeingNamed<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    /**
     * What the new tree item will be. Decided by the "+" button that was pressed.
     * It can only be one of the kinds that this tree can contain.
     */
    readonly treeItemKind: TreeItemKindIn<EntryOfTree>;
    /** The folder the new tree item will be created in. The input row is shown inside this folder. */
    readonly parentFolderId: ParentFolderIdIn<FolderIdOfTree>;
    /** What is wrong with the name that was submitted last, as a sentence for the user; `null` when nothing is. */
    readonly errorMessage: string | null;
}

/**
 * Stands for "the pointer is not over this tree", in `TreeItemDrag.destinationFolderIdUnderPointer`.
 *
 * It can't be `null`, because `null` is already `ROOT_FOLDER`: a real place to drop.
 * Written with a name instead of a bare `undefined`, so that the code says what it means.
 */
export const POINTER_OUTSIDE_TREE = undefined;

/** A tree item of the tree that the user is dragging right now, to move it to another folder. */
export interface TreeItemDrag<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    readonly draggedTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>;
    /**
     * The folder the dragged tree item would go into if it were dropped at this instant:
     *   - a folder's id:          the pointer is over that folder's row, or over an entry inside that folder;
     *   - `ROOT_FOLDER`:          the pointer is over the tree's empty space, or over an entry directly in the root folder;
     *   - `POINTER_OUTSIDE_TREE`: the pointer has left the tree, so a drop would go nowhere.
     *
     * This says where the pointer is, not whether the drop is allowed there.
     */
    readonly destinationFolderIdUnderPointer: ParentFolderIdIn<FolderIdOfTree> | typeof POINTER_OUTSIDE_TREE;
}

/**
 * A drop that was refused because the destination already has a tree item with the moved item's name.
 * The tree outlines the folder in red and shows the explanation under it.
 *
 * "Drop" covers both ways of moving a tree item: releasing a dragged item on the folder, and moving
 * a cut item into it with the keyboard (see `TreeState.cutTreeItemId`).
 */
export interface RefusedDrop<FolderIdOfTree extends FolderIdOfAnyTree> {
    /** The folder that refuses the tree item; `ROOT_FOLDER` when it is the root folder that refuses it. */
    readonly refusingFolderId: ParentFolderIdIn<FolderIdOfTree>;
    /** The sentence shown to the user. */
    readonly explanation: string;
}

/**
 * Everything about one layer's tree: the tree itself, and how the GUI shows it.
 * Each layer has its own (`SchemaTreeState`, `DataTreeState`), and they don't affect each other.
 *
 * The two type parameters are the types of the tree's folder ids and entries, which each layer has its own of.
 */
export interface TreeState<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> {
    /** The tree: every folder and entry of it, as the domain models it (src/domain/tree-items.ts). */
    readonly tree: FolderTree<FolderIdOfTree, EntryOfTree>;
    /**
     * The folders of the tree that are expanded, showing what they contain. Every other folder is collapsed.
     * The root folder is not in it: it is always expanded.
     */
    readonly expandedFolderIds: ReadonlySet<FolderIdOfTree>;
    /**
     * The tabs of the entries of this tree that are open in the main panel, by the entry's id.
     * The rules about tabs are in entry-tabs.ts. An entry that is not here has no tab.
     */
    readonly entryTabsByEntryId: ReadonlyMap<EntryOfTree['id'], EntryTab>;
    /**
     * The id of the tree item drawn with a highlighted background (and announced as "selected"), or `null` for none.
     * It is the entry of the selected tab, or the tree item the user clicked last (which may be a folder).
     */
    readonly highlightedTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> | null;
    /**
     * The id of the tree's "current tree item": the item the keyboard focus was on last, or `null` for none.
     * It matters for two things:
     *   - it is the one tree item of the tree that the Tab key stops on (the others are reached with the arrow keys);
     *   - new tree items are created in its folder (see `getDestinationFolderId` in tree-items.ts).
     *
     * It is not the same as the highlighted tree item: moving with the arrow keys changes the current item
     * and leaves the highlight where it was.
     */
    readonly currentTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> | null;
    /** The new tree item being named, or `null` when the user is not adding an item to this tree. */
    readonly newTreeItemBeingNamed: NewTreeItemBeingNamed<FolderIdOfTree, EntryOfTree> | null;
    /**
     * The id of the tree item that the user has cut with the keyboard, to move it to another folder,
     * or `null` when none is cut. It is the keyboard's way of doing what a drag does with the mouse:
     * Control+X cuts the tree item the keyboard is on, and Control+V moves it to where the keyboard is then.
     * The tree shows the cut item dimmed until it is moved, or until the user gives the move up.
     */
    readonly cutTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> | null;
    /** The drag in progress in this tree, or `null` when nothing of this tree is being dragged. */
    readonly treeItemDrag: TreeItemDrag<FolderIdOfTree, EntryOfTree> | null;
    /**
     * The refused drop to explain, or `null`. It outlives the drag: the explanation stays on screen
     * after the tree item is released, until the user does anything else, so that there is time to read it.
     */
    readonly refusedDrop: RefusedDrop<FolderIdOfTree> | null;
}

/** The state of the Schema layer's tree. */
export type SchemaTreeState = TreeState<SchemaFolderId, SchemaEntry>;

/** The state of the Data layer's tree. */
export type DataTreeState = TreeState<DataFolderId, DataEntry>;

// ---------------------------------------------------------------------------------------------------------------------
// The state of the two panels
// ---------------------------------------------------------------------------------------------------------------------

/** Widths read from the page, in pixels. See `ApplicationState.measuredPanelWidths`. */
export interface MeasuredPanelWidths {
    /** How wide the navigation panel is on screen right now. */
    readonly navigationPanel: PixelWidth;
    /** The width of the navigation panel plus the main panel: the room that the two of them share. */
    readonly bothPanels: PixelWidth;
}

/** What is remembered while the user drags the resize handle, from the moment the drag started. */
export interface ResizeHandleDrag {
    /** The pointer's horizontal position when the drag started, in pixels from the left of the window. */
    readonly pointerXAtStart: PixelPosition;
    /** How wide the navigation panel was when the drag started, in pixels. */
    readonly navigationPanelWidthAtStart: PixelWidth;
}

/**
 * Whether a tab is the selected one of its row of tabs. Every row has exactly one selected tab,
 * and its panel is the one on screen.
 */
export type TabSelection = 'selected' | 'not-selected';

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
    /**
     * The id of the element to focus. The ids are built by the functions of focus-request-element-ids.ts,
     * except a tree item's: the element of a tree item has the item's own id.
     */
    readonly elementId: FocusableElementId;
}

// ---------------------------------------------------------------------------------------------------------------------
// What is said to assistive technology
// ---------------------------------------------------------------------------------------------------------------------

/** The key of a property that exists for the compiler only: it is what makes `AnnouncementNumber` a type of its own. */
declare const AN_ANNOUNCEMENT_NUMBER: unique symbol;

/**
 * The number of an announcement (see `Announcement.number`). A type of its own, which a plain `number` is
 * not assignable to, so that no other number can be given as the number of an announcement.
 * Only `announce` (updates/announcements.ts) makes one.
 */
export type AnnouncementNumber = number & { readonly [AN_ANNOUNCEMENT_NUMBER]: true };

/**
 * A sentence for assistive technology (a screen reader) to read out, about something that just happened
 * and that a sighted user sees happen: a tree item was added, was moved, or went away with its tab.
 *
 * The application view keeps it in a part of the page that is not shown, and that screen readers read out
 * whenever its content changes (a "live region").
 */
export interface Announcement {
    /**
     * Counts the announcements: 1 for the first, 2 for the second, and so on. It is what makes the same
     * sentence said twice in a row two announcements: the page then holds a new element for the second one,
     * and a screen reader reads a new element out even when its text is the text of the one before.
     */
    readonly number: AnnouncementNumber;
    /** The sentence to read out. */
    readonly text: string;
}

// ---------------------------------------------------------------------------------------------------------------------
// The whole state
// ---------------------------------------------------------------------------------------------------------------------

export interface ApplicationState {
    /** The layer whose tab is selected in the navigation panel. Its tree is the one on screen. */
    readonly selectedLayer: Layer;
    /** The state of the Schema layer's tree. It is kept while the Data layer is on screen, and the other way round. */
    readonly schemaTreeState: SchemaTreeState;
    /** The state of the Data layer's tree. */
    readonly dataTreeState: DataTreeState;

    /**
     * The width the user gave the navigation panel with the resize handle, in pixels.
     * `null` until they resize it for the first time: until then the stylesheet decides the width.
     */
    readonly requestedNavigationPanelWidth: PixelWidth | null;
    /**
     * The widths the panels really have on screen, read from the page by the panel width measuring services.
     * They are always known: the panels are measured before the application's first state is made
     * (see `startApplication` in src/start-application.ts).
     *
     * The measured width of the navigation panel is not always the requested one: when the window is too narrow
     * to give both panels their minimum, the stylesheet makes the navigation panel narrower than was asked for.
     */
    readonly measuredPanelWidths: MeasuredPanelWidths;
    /** The drag of the resize handle in progress, or `null` when the handle is not being dragged. */
    readonly resizeHandleDrag: ResizeHandleDrag | null;

    /** Where the last action wants the keyboard focus, or `null` if no action has asked yet. */
    readonly focusRequest: FocusRequest | null;

    /** The last sentence said to assistive technology, or `null` if nothing was said yet. */
    readonly announcement: Announcement | null;

    /**
     * The number the next new tree item gets in its id ("schema-folder-1", "data-entry-2", ...). One counter for
     * both layers, never reused, so that a number never comes back for another tree item.
     */
    readonly nextTreeItemNumber: TreeItemNumber;
}

/** The state of a tree with no tree item in it, and nothing going on. */
function createEmptyTreeState<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
): TreeState<FolderIdOfTree, EntryOfTree> {
    return {
        tree: createEmptyFolderTree(),
        expandedFolderIds: new Set(),
        entryTabsByEntryId: new Map(),
        highlightedTreeItemId: null,
        currentTreeItemId: null,
        newTreeItemBeingNamed: null,
        cutTreeItemId: null,
        treeItemDrag: null,
        refusedDrop: null,
    };
}

/**
 * The state the application starts with: the Schema layer selected, both trees empty, no tab open.
 *
 * @param measuredPanelWidths the widths that the two panels have in the page, measured while they are
 *                            still empty. They are asked for here because the state has no way to say
 *                            "not measured yet": there is no moment at which the widths are not known.
 */
export function createInitialApplicationState(measuredPanelWidths: MeasuredPanelWidths): ApplicationState {
    return {
        selectedLayer: 'Schema',
        schemaTreeState: createEmptyTreeState(),
        dataTreeState: createEmptyTreeState(),
        requestedNavigationPanelWidth: null,
        measuredPanelWidths,
        resizeHandleDrag: null,
        focusRequest: null,
        announcement: null,
        nextTreeItemNumber: FIRST_TREE_ITEM_NUMBER,
    };
}
