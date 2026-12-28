/**
 * The actions: the complete list of what can be asked of the state.
 *
 * An ACTION is a small plain object that ASKS FOR SOMETHING TO BE DONE to the state:
 *
 *     { type: 'closeEntryTab', layer: 'Schema', entryId: 'schema-entry-3' }
 *
 * Every action has a `type`, which names what is asked for. The other properties carry the details
 * that can't be known from the state alone (which tree item, which key, where the pointer is).
 *
 * HOW AN ACTION IS NAMED
 *
 * As an order, never in the past: `closeEntryTab`, not `entryTabClosed`. When an action is dispatched,
 * nothing has been done yet: the action is what gets it done. A name in the past would say that the tab
 * is closed already, when closing it is what comes next.
 *
 * The type of an action is the name of the update function that carries it out. The action
 * `closeEntryTab` is carried out by the function `closeEntryTab` (updates/entry-tab-updates.ts), and
 * `updateApplicationState` (update-application-state.ts) is the list of them all: one line per action.
 *
 * AN ACTION ASKS; THE UPDATE FUNCTION DECIDES
 *
 * Whoever dispatches an action knows one thing: what the user did, or what the browser said. What becomes
 * of the state is the update function's business:
 *
 *   - it may do nothing at all: `dropDraggedTreeItemIntoFolder` leaves the state as it is when the tree item
 *     can't go into that folder;
 *   - it does everything that goes with what was asked: `closeEntryTab` also selects the tab next to the
 *     closed one, throws away what was not saved, and asks for the keyboard focus.
 *
 * Actions come from two places:
 *   - the views (src/views/) dispatch one when the user clicks, types, drags or presses a key;
 *   - the services (src/services/) dispatch one when a timer ends, the page was measured, or the user
 *     left a name input.
 *
 * THE ACTIONS OF A LAYER, AND THE OTHERS
 *
 * Most actions are about one layer's tree, or about the tab of one of its entries. They are written once,
 * in `TreeAction`, which is given the types of a tree: its folder ids and its entries. Each layer has its
 * own: `SchemaLayerAction` is `TreeAction` given the Schema tree's types, with `layer: 'Schema'`, and
 * `DataLayerAction` the same for the Data layer. That is what keeps an action from pairing a layer with
 * something of the other layer: `startNamingNewTreeItem` in the Schema layer takes the kinds of tree item
 * of the Schema layer, and a chart does not compile there; `closeEntryTab` in the Schema layer takes the id
 * of a Schema entry, and the id of a Data entry does not compile there.
 * The actions that are about no layer in particular are in `PageAction`.
 *
 * To add something the user can do: write its update function, add its action to `TreeAction` or to
 * `PageAction` below under the same name, then handle it in `updateApplicationState`. TypeScript reports
 * an error there until every action is handled, and another one in updates/tree-item-drag-updates.ts
 * until the action is given its place in `WHAT_EACH_ACTION_IS_TO_A_REFUSED_DROP`.
 */
import type { DataEntry, DataFolderId } from '../domain/data-layer';
import type { Layer } from '../domain/layers';
import type { SchemaEntry, SchemaFolderId } from '../domain/schema-layer';
import type {
    FolderIdOfAnyTree, ParentFolderIdIn, TreeEntry, TreeItemIdIn, TreeItemKindIn,
} from '../domain/tree-items';
import type { MeasuredPanelWidths } from './application-state';
import type { PixelPosition } from './pixels';

/**
 * Which tab of a row the user is going to with the keyboard:
 * ArrowRight is 'next', ArrowLeft is 'previous', Home is 'first', End is 'last'.
 */
export type TabNavigationDirection = 'next' | 'previous' | 'first' | 'last';

/**
 * Where the user is going in a tree with the keyboard:
 *
 *   - 'next' (ArrowDown), 'previous' (ArrowUp), 'first' (Home), 'last' (End): to another visible tree item;
 *   - 'into-folder' (ArrowRight):  expands a collapsed folder; on an expanded folder, goes to the first tree item inside it;
 *   - 'out-of-folder' (ArrowLeft): collapses an expanded folder; on anything else, goes to the folder the tree item is in.
 */
export type TreeNavigationDirection = 'next' | 'previous' | 'first' | 'last' | 'into-folder' | 'out-of-folder';

/**
 * What a key pressed on the resize handle does to the navigation panel's width:
 * ArrowLeft is 'narrower', ArrowRight is 'wider' (one step each),
 * Home is 'narrowest' and End is 'widest' (all the way to the limit).
 */
export type NavigationPanelWidthChange = 'narrower' | 'wider' | 'narrowest' | 'widest';

/**
 * Where the keyboard focus goes when the user gives up naming a new tree item:
 *
 *   - 'returns-to-add-tree-item-button': after Escape, the focus goes back to the "+" button that was pressed;
 *   - 'stays-where-the-user-put-it':     the user clicked or tabbed somewhere else, and the focus is already
 *                                        where they want it. Taking it back would undo what they just did.
 */
export type KeyboardFocusAfterNamingIsGivenUp = 'returns-to-add-tree-item-button' | 'stays-where-the-user-put-it';

/** Where the pointer was when a drag of a tree item ended: over the tree that the item is in, or anywhere else. */
export type PlaceWhereTreeItemDragEnded = 'inside-tree' | 'outside-tree';

/**
 * The actions that are about one tree: its tree items, and the tabs of its entries.
 *
 * They are given the types of the tree (its folder ids and its entries), not its layer: `SchemaLayerAction`
 * and `DataLayerAction`, below, are these actions for each layer's tree, each with the name of its layer.
 * The views of a tree dispatch them without the layer, and the layer's `toLayerAction` adds it
 * (src/state/trees-of-layers.ts).
 */
export type TreeAction<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>> =
    // -----------------------------------------------------------------------------------------------------------------
    // Naming a new tree item: from a press of a "+" button to Enter or Escape in the name input
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Show the input where the user types the name of a new tree item of this kind.
     * Dispatched when the user presses one of a layer's "+" buttons.
     * The kind is one of the kinds that this layer's tree can contain: no other compiles.
     */
    | { readonly type: 'startNamingNewTreeItem'; readonly treeItemKind: TreeItemKindIn<EntryOfTree> }
    /**
     * Remove the error message under the name input: it was about a name that is no longer the one typed.
     * Dispatched when the user changes the text in the name input. The text itself is not sent: it stays in the input.
     */
    | { readonly type: 'clearNewTreeItemNameError' }
    /**
     * Add the tree item that is being named, under the name that was typed, if that name is allowed.
     * Dispatched when the user presses Enter in the name input. `typedName` is the input's text, exactly as typed:
     * it is not a name yet, and the update function makes one of it or refuses it.
     */
    | { readonly type: 'addTreeItemWithSubmittedName'; readonly typedName: string }
    /**
     * Give up naming the new tree item: nothing is added.
     * Dispatched when the user presses Escape in the name input, or leaves the input.
     */
    | {
        readonly type: 'cancelNamingNewTreeItem';
        readonly keyboardFocus: KeyboardFocusAfterNamingIsGivenUp;
    }

    // -----------------------------------------------------------------------------------------------------------------
    // The tree items of a tree
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Make this tree item the current one of its tree: the one the keyboard is on.
     * Dispatched when the keyboard focus arrives on the tree item, whichever way: a click, the Tab key,
     * or a focus request.
     */
    | { readonly type: 'makeTreeItemCurrent'; readonly treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> }
    /**
     * Activate a tree item: expand or collapse it if it is a folder, show it in the main panel if it is an entry.
     * Dispatched when the user clicks the tree item's row, or presses Enter or Space on the item.
     */
    | { readonly type: 'activateTreeItem'; readonly treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> }
    /**
     * Go where a key leads in the tree, from the tree item `fromTreeItemId`.
     * Dispatched when the user presses an arrow key, Home or End while that tree item has the keyboard focus.
     */
    | {
        readonly type: 'navigateTreeWithKey';
        readonly fromTreeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>;
        readonly direction: TreeNavigationDirection;
    }
    /**
     * Leave the tree with no current and no highlighted tree item.
     * Dispatched when the user clicks in a tree, but on none of its rows: on the empty space below or beside them.
     */
    | { readonly type: 'clearCurrentAndHighlightedTreeItems' }

    // -----------------------------------------------------------------------------------------------------------------
    // Moving a tree item to another folder of the same tree with the keyboard: cut it, then move it
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Cut this tree item: mark it as the item that the next "move" will move.
     * Dispatched when the user presses Control+X (Command+X on a Mac) on the tree item.
     */
    | { readonly type: 'cutTreeItem'; readonly treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> }
    /**
     * Move the cut tree item into the folder `destinationFolderId`.
     * Dispatched when the user presses Control+V on a tree item (the destination is then that folder, or the
     * folder that entry is in), or Control+Shift+V anywhere in the tree (the destination is then the root folder).
     */
    | { readonly type: 'moveCutTreeItemIntoFolder'; readonly destinationFolderId: ParentFolderIdIn<FolderIdOfTree> }
    /**
     * Give up moving the cut tree item: it stays where it is, and is no longer cut.
     * Dispatched when the user presses Escape on a tree item.
     */
    | { readonly type: 'cancelCutOfTreeItem' }

    // -----------------------------------------------------------------------------------------------------------------
    // Dragging a tree item to another folder of the same tree
    // -----------------------------------------------------------------------------------------------------------------

    /** Start a drag of this tree item. Dispatched when the user starts dragging the tree item's row. */
    | { readonly type: 'startTreeItemDrag'; readonly treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree> }
    /**
     * Record that the dragged tree item is now over a place where a drop would go into `destinationFolderId`.
     * Nothing is moved: the tree item moves when it is dropped.
     * Dispatched for each "dragover" of the browser, which sends them many times a second for as long as
     * the pointer is there.
     */
    | { readonly type: 'recordFolderUnderDraggedTreeItem'; readonly destinationFolderId: ParentFolderIdIn<FolderIdOfTree> }
    /** Record that the dragged tree item is no longer over the tree. Dispatched when the pointer leaves the tree. */
    | { readonly type: 'recordDraggedTreeItemLeftTree' }
    /**
     * Expand the collapsed folder `folderId`, which the dragged tree item is resting on.
     * Dispatched by the folder auto-expanding service, not by a view: when the tree item has rested on the folder
     * for long enough, which the service knows from a timer.
     */
    | { readonly type: 'expandFolderUnderDraggedTreeItem'; readonly folderId: FolderIdOfTree }
    /**
     * Move the dragged tree item into the folder `destinationFolderId`, if it can go there.
     * Dispatched when the user releases the tree item where a drop goes into that folder.
     */
    | { readonly type: 'dropDraggedTreeItemIntoFolder'; readonly destinationFolderId: ParentFolderIdIn<FolderIdOfTree> }
    /**
     * End the drag.
     * Dispatched when the browser says that the drag is over, however it ended: a drop, a release where no drop
     * is allowed, or the Escape key.
     */
    | { readonly type: 'endTreeItemDrag'; readonly placeWhereDragEnded: PlaceWhereTreeItemDragEnded }

    // -----------------------------------------------------------------------------------------------------------------
    // The entry tabs, at the top of the main panel
    // -----------------------------------------------------------------------------------------------------------------

    /** Select the tab of an open entry. Dispatched when the user clicks the tab. */
    | { readonly type: 'selectEntryTab'; readonly entryId: EntryOfTree['id'] }
    /**
     * Select the entry tab that a key leads to, from the tab of the entry `fromEntryId`.
     * Dispatched when the user presses an arrow key, Home or End while that tab has the keyboard focus.
     */
    | {
        readonly type: 'selectEntryTabReachedByNavigationKey';
        readonly fromEntryId: EntryOfTree['id'];
        readonly direction: TabNavigationDirection;
    }
    /**
     * Close an entry's tab.
     * Dispatched when the user clicks the tab's close button, or presses Delete or Backspace on the tab.
     */
    | { readonly type: 'closeEntryTab'; readonly entryId: EntryOfTree['id'] };

/** The actions that are about the tree of the Schema layer, and the tabs of its entries. */
export type SchemaLayerAction = TreeAction<SchemaFolderId, SchemaEntry> & { readonly layer: 'Schema' };

/** The actions that are about the tree of the Data layer, and the tabs of its entries. */
export type DataLayerAction = TreeAction<DataFolderId, DataEntry> & { readonly layer: 'Data' };

/** The actions that are about no layer's tree in particular: the layer tabs, and the width of the panels. */
export type PageAction =
    // -----------------------------------------------------------------------------------------------------------------
    // The layer tabs, at the top of the navigation panel
    // -----------------------------------------------------------------------------------------------------------------

    /** Select a layer's tab. Dispatched when the user clicks the tab. */
    | { readonly type: 'selectLayer'; readonly layer: Layer }
    /**
     * Select the layer tab that a key leads to.
     * Dispatched when the user presses an arrow key, Home or End while a layer tab has the keyboard focus.
     */
    | { readonly type: 'selectLayerReachedByNavigationKey'; readonly direction: TabNavigationDirection }

    // -----------------------------------------------------------------------------------------------------------------
    // The width of the panels, and the resize handle between them
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Record the widths that the panels really have on the page.
     * Dispatched by the two panel width measuring services, each time one of them has read the widths.
     */
    | { readonly type: 'recordMeasuredPanelWidths'; readonly measuredPanelWidths: MeasuredPanelWidths }
    /**
     * Start a drag of the resize handle, with the pointer at `pointerX`.
     * Dispatched when the user presses the main mouse button (or a finger, or a pen) on the handle.
     */
    | { readonly type: 'startResizeHandleDrag'; readonly pointerX: PixelPosition }
    /**
     * Give the navigation panel the width that follows the pointer, now at the horizontal position `pointerX`.
     * Dispatched when the pointer moves while the resize handle is being dragged.
     */
    | { readonly type: 'resizeNavigationPanelToFollowPointer'; readonly pointerX: PixelPosition }
    /** End the drag of the resize handle. Dispatched when the user lets go of it, or the browser interrupts the drag. */
    | { readonly type: 'endResizeHandleDrag' }
    /**
     * Make the navigation panel narrower or wider, as a key asks.
     * Dispatched when the user presses an arrow key, Home or End while the resize handle has the keyboard focus.
     */
    | { readonly type: 'resizeNavigationPanelWithKey'; readonly widthChange: NavigationPanelWidthChange };

/** Every action: the actions of each layer, and the actions of the page. */
export type Action = SchemaLayerAction | DataLayerAction | PageAction;

/**
 * The function that views and services call to ask for something to be done to the state.
 * It is the store's `dispatch`, handed to whoever needs it. For a view and for a browser-listening service
 * (src/services/browser-listening/), it is the only tie to the store: they can ask with it, and
 * can't read the state with it.
 */
export type DispatchAction = (action: Action) => void;
