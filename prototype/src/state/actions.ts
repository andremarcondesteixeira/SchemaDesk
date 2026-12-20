/**
 * The actions: the complete list of what can be asked of the state.
 *
 * An ACTION is a small plain object that ASKS FOR SOMETHING TO BE DONE to the state:
 *
 *     { type: 'closeEntryTab', entryId: 'tree-item-3' }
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
 * To add something the user can do: write its update function, add its action to the `Action` type below
 * under the same name, then handle it in `updateApplicationState`. TypeScript reports an error there until
 * every action is handled.
 */
import type { TreeItemKind } from '../domain/tree-item-kinds';
import type { ParentFolderId } from '../domain/tree-items';
import type { Layer } from '../domain/layers';

/**
 * Which tab of a row the user is going to with the keyboard:
 * ArrowRight is 'next', ArrowLeft is 'previous', Home is 'first', End is 'last'.
 */
export type TabNavigationDirection = 'next' | 'previous' | 'first' | 'last';

/**
 * Where the user is going in a tree with the keyboard:
 *
 *   - 'next' (ArrowDown), 'previous' (ArrowUp), 'first' (Home), 'last' (End): to another visible tree item;
 *   - 'into-folder' (ArrowRight):  opens a closed folder; on an open folder, goes to the first tree item inside it;
 *   - 'out-of-folder' (ArrowLeft): closes an open folder; on anything else, goes to the folder the tree item is in.
 */
export type TreeNavigationDirection = 'next' | 'previous' | 'first' | 'last' | 'into-folder' | 'out-of-folder';

/**
 * What a key pressed on the resize handle does to the navigation panel's width:
 * ArrowLeft is 'narrower', ArrowRight is 'wider' (one step each),
 * Home is 'narrowest' and End is 'widest' (all the way to the limit).
 */
export type NavigationPanelWidthChange = 'narrower' | 'wider' | 'narrowest' | 'widest';

export type Action =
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
    // Naming a new tree item: from a press of a "+" button to Enter or Escape in the name input
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Show the input where the user types the name of a new tree item of this kind.
     * Dispatched when the user presses one of a layer's "+" buttons.
     */
    | { readonly type: 'startNamingNewTreeItem'; readonly layer: Layer; readonly treeItemKind: TreeItemKind }
    /**
     * Remove the error message under the name input: it was about a name that is no longer the one typed.
     * Dispatched when the user changes the text in the name input. The text itself is not sent: it stays in the input.
     */
    | { readonly type: 'clearNewTreeItemNameError'; readonly layer: Layer }
    /**
     * Add the tree item that is being named, with this name, if the name is allowed.
     * Dispatched when the user presses Enter in the name input. `name` is the input's text, exactly as typed.
     */
    | { readonly type: 'addTreeItemWithSubmittedName'; readonly layer: Layer; readonly name: string }
    /**
     * Give up naming the new tree item: nothing is added.
     * Dispatched when the user presses Escape in the name input, or leaves the input.
     * `returnFocusToAddTreeItemButton` is true after Escape: the keyboard focus goes back to the "+" button.
     * It is false when the user clicked or tabbed somewhere else: the focus stays where they put it.
     */
    | { readonly type: 'cancelNamingNewTreeItem'; readonly layer: Layer; readonly returnFocusToAddTreeItemButton: boolean }

    // -----------------------------------------------------------------------------------------------------------------
    // The tree items of a tree
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Make this tree item the current one of its tree: the one the keyboard is on.
     * Dispatched when the keyboard focus arrives on the tree item, whichever way: a click, the Tab key,
     * or a focus request.
     */
    | { readonly type: 'makeTreeItemCurrent'; readonly layer: Layer; readonly treeItemId: string }
    /**
     * Activate a tree item: open or close it if it is a folder, show it in the main panel if it is an entry.
     * Dispatched when the user clicks the tree item's row, or presses Enter or Space on the item.
     */
    | { readonly type: 'activateTreeItem'; readonly layer: Layer; readonly treeItemId: string }
    /**
     * Go where a key leads in the tree, from the tree item `fromTreeItemId`.
     * Dispatched when the user presses an arrow key, Home or End while that tree item has the keyboard focus.
     */
    | {
        readonly type: 'navigateTreeWithKey';
        readonly layer: Layer;
        readonly fromTreeItemId: string;
        readonly direction: TreeNavigationDirection;
    }
    /**
     * Leave the tree with no current and no highlighted tree item.
     * Dispatched when the user clicks in a tree, but on none of its rows: on the empty space below or beside them.
     */
    | { readonly type: 'clearCurrentAndHighlightedTreeItems'; readonly layer: Layer }

    // -----------------------------------------------------------------------------------------------------------------
    // Dragging a tree item to another folder of the same tree.
    // The types of these six actions are also listed in TYPES_OF_ACTION_THAT_ARE_STEPS_OF_DRAGGING_A_TREE_ITEM
    // (updates/tree-item-drag-updates.ts): an action added here must be added there.
    // -----------------------------------------------------------------------------------------------------------------

    /** Start a drag of this tree item. Dispatched when the user starts dragging the tree item's row. */
    | { readonly type: 'startTreeItemDrag'; readonly layer: Layer; readonly treeItemId: string }
    /**
     * Record that the dragged tree item is now over a place where a drop would go into `destinationFolderId`.
     * Dispatched for each "dragover" of the browser, which sends them many times a second for as long as
     * the pointer is there.
     */
    | { readonly type: 'moveTreeItemDragOverFolder'; readonly layer: Layer; readonly destinationFolderId: ParentFolderId }
    /** Record that the dragged tree item is no longer over the tree. Dispatched when the pointer leaves the tree. */
    | { readonly type: 'moveTreeItemDragOutOfTree'; readonly layer: Layer }
    /**
     * Open the closed folder `folderId`, which the dragged tree item is resting on.
     * Dispatched by the folder auto-opening service, not by a view: when the tree item has rested on the folder
     * for long enough, which the service knows from a timer.
     */
    | { readonly type: 'expandFolderUnderDraggedTreeItem'; readonly layer: Layer; readonly folderId: string }
    /**
     * Move the dragged tree item into the folder `destinationFolderId`.
     * Dispatched when the user releases the tree item where a drop goes into that folder.
     */
    | { readonly type: 'dropDraggedTreeItemIntoFolder'; readonly layer: Layer; readonly destinationFolderId: ParentFolderId }
    /**
     * End the drag.
     * Dispatched when the browser says that the drag is over, however it ended: a drop, a release where no drop
     * is allowed, or the Escape key. `endedInsideTree` says whether the pointer was over the tree at that moment.
     */
    | { readonly type: 'endTreeItemDrag'; readonly layer: Layer; readonly endedInsideTree: boolean }

    // -----------------------------------------------------------------------------------------------------------------
    // The entry tabs, at the top of the main panel
    // -----------------------------------------------------------------------------------------------------------------

    /** Select an entry's tab. Dispatched when the user clicks the tab. */
    | { readonly type: 'selectEntryTab'; readonly entryId: string }
    /**
     * Select the entry tab that a key leads to, from the tab of the entry `fromEntryId`.
     * Dispatched when the user presses an arrow key, Home or End while that tab has the keyboard focus.
     */
    | {
        readonly type: 'selectEntryTabReachedByNavigationKey';
        readonly fromEntryId: string;
        readonly direction: TabNavigationDirection;
    }
    /**
     * Close an entry's tab.
     * Dispatched when the user clicks the tab's close button, or presses Delete or Backspace on the tab.
     */
    | { readonly type: 'closeEntryTab'; readonly entryId: string }

    // -----------------------------------------------------------------------------------------------------------------
    // The width of the panels, and the resize handle between them
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * Record the widths that the panels really have on the page, in pixels.
     * Dispatched by the two panel width measuring services, each time one of them has read the widths.
     * `bothPanelsWidth` is the navigation panel's width plus the main panel's.
     */
    | { readonly type: 'recordMeasuredPanelWidths'; readonly navigationPanelWidth: number; readonly bothPanelsWidth: number }
    /**
     * Start a drag of the resize handle, with the pointer at `pointerX`.
     * Dispatched when the user presses the main mouse button (or a finger, or a pen) on the handle.
     */
    | { readonly type: 'startResizeHandleDrag'; readonly pointerX: number }
    /**
     * Give the navigation panel the width that follows the pointer, now at the horizontal position `pointerX`.
     * Dispatched when the pointer moves while the resize handle is being dragged.
     */
    | { readonly type: 'resizeNavigationPanelToFollowPointer'; readonly pointerX: number }
    /** End the drag of the resize handle. Dispatched when the user lets go of it, or the browser interrupts the drag. */
    | { readonly type: 'endResizeHandleDrag' }
    /**
     * Make the navigation panel narrower or wider, as a key asks.
     * Dispatched when the user presses an arrow key, Home or End while the resize handle has the keyboard focus.
     */
    | { readonly type: 'resizeNavigationPanelWithKey'; readonly widthChange: NavigationPanelWidthChange };

/**
 * The function that views and services call to ask for something to be done to the state.
 * It is the store's `dispatch`, handed to whoever needs it. For a view and for a browser-listening service
 * (src/services/browser-listening/), it is the only tie to the store: they can ask with it, and
 * can't read the state with it.
 */
export type DispatchAction = (action: Action) => void;
