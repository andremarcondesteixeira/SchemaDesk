/**
 * The actions: the complete list of things that can happen in the application.
 *
 * An ACTION is a small plain object that says WHAT HAPPENED. It never says what to do about it:
 * that is decided in one place, `updateApplicationState` (update-application-state.ts).
 *
 *     { type: 'entryTabClosed', entryId: 'tree-item-3' }
 *
 * Every action has a `type`, which names what happened, in the past tense. The other properties carry
 * the details that can't be known from the state alone (which tree item, which key, where the pointer is).
 *
 * Actions come from two places:
 *   - the views (src/views/) dispatch one when the user clicks, types, drags or presses a key;
 *   - the services (src/services/) dispatch one when a timer ends, the page was measured, or the user
 *     left a name input.
 *
 * To add something the user can do: add its action to the `Action` type below, then handle it in
 * `updateApplicationState`. TypeScript reports an error there until every action is handled.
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

    /** The user clicked a layer's tab. */
    | { readonly type: 'layerTabSelected'; readonly layer: Layer }
    /** The user pressed an arrow key, Home or End while a layer tab had the keyboard focus. */
    | { readonly type: 'layerTabNavigationKeyPressed'; readonly direction: TabNavigationDirection }

    // -----------------------------------------------------------------------------------------------------------------
    // Naming a new tree item: from a press of a "+" button to Enter or Escape in the name input
    // -----------------------------------------------------------------------------------------------------------------

    /** The user pressed one of a layer's "+" buttons, to add a tree item of that kind. */
    | { readonly type: 'addTreeItemButtonPressed'; readonly layer: Layer; readonly treeItemKind: TreeItemKind }
    /** The user changed the text in the name input. The text itself is not sent: it stays in the input. */
    | { readonly type: 'newTreeItemNameEdited'; readonly layer: Layer }
    /** The user pressed Enter in the name input. `name` is the input's text, exactly as typed. */
    | { readonly type: 'newTreeItemNameSubmitted'; readonly layer: Layer; readonly name: string }
    /**
     * The user gave up naming the new tree item.
     * `returnFocusToAddTreeItemButton` is true when they pressed Escape: the keyboard focus goes back to the "+"
     * button. It is false when they clicked or tabbed somewhere else: the focus stays where they put it.
     */
    | { readonly type: 'newTreeItemNamingCancelled'; readonly layer: Layer; readonly returnFocusToAddTreeItemButton: boolean }

    // -----------------------------------------------------------------------------------------------------------------
    // The tree items of a tree
    // -----------------------------------------------------------------------------------------------------------------

    /** The keyboard focus arrived on a tree item, whichever way: a click, the Tab key, or a focus request. */
    | { readonly type: 'treeItemFocused'; readonly layer: Layer; readonly treeItemId: string }
    /** The user clicked a tree item's row, or pressed Enter or Space on the item. */
    | { readonly type: 'treeItemActivated'; readonly layer: Layer; readonly treeItemId: string }
    /** The user pressed an arrow key, Home or End while the tree item `fromTreeItemId` had the keyboard focus. */
    | {
        readonly type: 'treeNavigationKeyPressed';
        readonly layer: Layer;
        readonly fromTreeItemId: string;
        readonly direction: TreeNavigationDirection;
    }
    /** The user clicked in a tree, but on none of its rows: on the empty space below or beside them. */
    | { readonly type: 'treeEmptySpaceClicked'; readonly layer: Layer }

    // -----------------------------------------------------------------------------------------------------------------
    // Dragging a tree item to another folder of the same tree.
    // The types of these six actions are also listed in TYPES_OF_ACTION_THAT_ARE_STEPS_OF_DRAGGING_A_TREE_ITEM
    // (updates/tree-item-drag-updates.ts): an action added here must be added there.
    // -----------------------------------------------------------------------------------------------------------------

    /** The user started dragging a tree item's row. */
    | { readonly type: 'treeItemDragStarted'; readonly layer: Layer; readonly treeItemId: string }
    /**
     * The pointer, with the dragged tree item, is over a place where a drop would go into `destinationFolderId`.
     * The browser sends this many times a second for as long as the pointer is there.
     */
    | { readonly type: 'treeItemDraggedOverFolder'; readonly layer: Layer; readonly destinationFolderId: ParentFolderId }
    /** The pointer, with the dragged tree item, left the tree. */
    | { readonly type: 'treeItemDraggedOutOfTree'; readonly layer: Layer }
    /**
     * The dragged tree item has rested on the closed folder `folderId` for long enough for the folder to open.
     * Dispatched by the folder auto-opening service when its timer ends, not by a view.
     */
    | { readonly type: 'treeItemDragRestedOnClosedFolder'; readonly layer: Layer; readonly folderId: string }
    /** The user released the dragged tree item where a drop goes into `destinationFolderId`, and the drop is allowed. */
    | { readonly type: 'treeItemDroppedOnFolder'; readonly layer: Layer; readonly destinationFolderId: ParentFolderId }
    /**
     * The drag is over, however it ended: a drop, a release where no drop is allowed, or the Escape key.
     * `endedInsideTree` says whether the pointer was over the tree at that moment.
     */
    | { readonly type: 'treeItemDragEnded'; readonly layer: Layer; readonly endedInsideTree: boolean }

    // -----------------------------------------------------------------------------------------------------------------
    // The entry tabs, at the top of the main panel
    // -----------------------------------------------------------------------------------------------------------------

    /** The user clicked an entry's tab. */
    | { readonly type: 'entryTabSelected'; readonly entryId: string }
    /** The user pressed an arrow key, Home or End while the tab of the entry `fromEntryId` had the keyboard focus. */
    | {
        readonly type: 'entryTabNavigationKeyPressed';
        readonly fromEntryId: string;
        readonly direction: TabNavigationDirection;
    }
    /** The user clicked a tab's close button, or pressed Delete or Backspace on the tab. */
    | { readonly type: 'entryTabClosed'; readonly entryId: string }

    // -----------------------------------------------------------------------------------------------------------------
    // The width of the panels, and the resize handle between them
    // -----------------------------------------------------------------------------------------------------------------

    /**
     * One of the two panel width measuring services read the panels' real widths from the page, in pixels.
     * `bothPanelsWidth` is the navigation panel's width plus the main panel's.
     */
    | { readonly type: 'panelWidthsMeasured'; readonly navigationPanelWidth: number; readonly bothPanelsWidth: number }
    /** The user pressed the main mouse button (or a finger, or a pen) on the resize handle. */
    | { readonly type: 'resizeHandleDragStarted'; readonly pointerX: number }
    /** The pointer moved while the resize handle is being dragged. `pointerX` is its new horizontal position. */
    | { readonly type: 'resizeHandleDragged'; readonly pointerX: number }
    /** The user let go of the resize handle, or the browser interrupted the drag. */
    | { readonly type: 'resizeHandleDragEnded' }
    /** The user pressed an arrow key, Home or End while the resize handle had the keyboard focus. */
    | { readonly type: 'resizeHandleKeyPressed'; readonly widthChange: NavigationPanelWidthChange };

/**
 * The function that views and services call to say that something happened.
 * It is the store's `dispatch`, handed to whoever needs it. For a view and for a browser-listening service
 * (src/services/browser-listening/), it is the only tie to the store: they can say what happened, and
 * can't read the state with it.
 */
export type DispatchAction = (action: Action) => void;
