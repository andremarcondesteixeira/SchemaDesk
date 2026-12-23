/**
 * The view of a layer's tree: the list of the layer's tree items, with folders that expand and collapse.
 *
 * Both layers are drawn by this same view, so the two trees look and behave the same.
 *
 * WHAT IS DRAWN
 *
 *     <div class="folder-tree">                    the element around the tree: it also takes clicks and drops
 *       <ul role="tree">                           the tree itself                    on the tree's empty space
 *         <li role="treeitem">                     one tree item
 *           <div class="folder-tree--row">         its row: chevron, icon, name, unsaved dot
 *           <ul role="group">                      for an expanded folder: what it contains, the same way
 *
 * In every folder, the folders come first and the entries after, each group sorted by name.
 *
 * The tree follows the ARIA "tree view" pattern (the roles above, `aria-expanded`, `aria-selected`,
 * and the arrow keys), which is what makes it usable with a keyboard and with a screen reader.
 *
 * WHAT THE USER CAN DO HERE, and the action each thing dispatches:
 *
 *   - click a row, or press Enter or Space on a tree item    -> activateTreeItem
 *   - move with the arrow keys, Home and End                 -> navigateTreeWithKey
 *   - click the empty space of the tree                      -> clearCurrentAndHighlightedTreeItems
 *   - type the name of a new tree item (after a "+" button)  -> addTreeItemWithSubmittedName, cancelNamingNewTreeItem, ...
 *   - drag a row to another folder                           -> startTreeItemDrag, recordFolderUnderDraggedTreeItem, ...
 *   - move a tree item with the keyboard: Control+X on it,   -> cutTreeItem, moveCutTreeItemIntoFolder,
 *     then Control+V where it must go (Escape gives up)         cancelCutOfTreeItem
 */
import { htmlElement, htmlElementWithEventListeners, joinClassNames, type ElementChild } from '../dom/build-elements';
import { getKeyPressedWithoutModifiers } from '../dom/keyboard-events';
import { TREE_ITEM_KIND_LABELS, type TreeItemKind } from '../domain/tree-item-kinds';
import {
    canTreeItemMoveToFolder, getAccessibleTreeItemName, getDestinationFolderId, getFolderContents, getTreeItemById,
    hasUnsavedChanges, isFolder, ROOT_FOLDER, type ParentFolderId, type TreeItem, type TreeItemId,
} from '../domain/tree-items';
import { LAYER_DEFINITIONS, type Layer } from '../domain/layers';
import type { DispatchAction, PlaceWhereTreeItemDragEnded, TreeNavigationDirection } from '../state/actions';
import type { NewTreeItemBeingNamed, RefusedDrop, TreeState } from '../state/application-state';
import { getNewTreeItemNameInputId, type NewTreeItemNameInputId } from '../state/focus-request-element-ids';
import {
    getDropTargetFolderId, getIdOfTreeItemReachableWithTabKey, getRefusedDropToShow, type NO_DROP_TARGET,
} from '../state/state-selectors';
import { iconView, unsavedChangesIndicatorView } from './icon-views';

// ---------------------------------------------------------------------------------------------------------------------
// The ids of the elements that this file draws.
//
// (Two ids are not here, because the update functions ask for the keyboard focus on their elements:
// the id of the name input is in src/state/focus-request-element-ids.ts, and the id of a tree item's element
// is the tree item's own id, with no function to build it. That file says why.)
//
// Each id has a type that says how it is written, as the ids of that file have: a function that takes
// the id of one of these elements then can't be handed the id of another, or a text typed by hand.
// ---------------------------------------------------------------------------------------------------------------------

/** The id of the element around a layer's tree: "Schema-Tree". */
type FolderTreeId = `${Layer}-Tree`;

/** The id of the message under the name input: "Schema-Tree-new-tree-item-error". */
type NewTreeItemNameErrorId = `${NewTreeItemNameInputId}-error`;

/** The id of the row that holds the name input: "Schema-Tree-new-tree-item-composite-row". */
type NewTreeItemNameInputRowId = `${NewTreeItemNameInputId}-${TreeItemKind}-row`;

/** The id of the explanation of a refused drop: "Schema-Refused-Drop-Explanation". */
type RefusedDropExplanationId = `${Layer}-Refused-Drop-Explanation`;

/** The id of the line that reminds the user that a tree item is cut: "Schema-Cut-Tree-Item-Reminder". */
type CutTreeItemReminderId = `${Layer}-Cut-Tree-Item-Reminder`;

/**
 * The id of the element around a layer's tree, which also holds the tree's messages: "Schema-Tree".
 * A row uses it to find the tree in the page when a drag ends, to know whether the pointer is over the tree.
 */
export function getFolderTreeId(layer: Layer): FolderTreeId {
    return `${layer}-Tree`;
}

/**
 * The id of the message under the name input, saying what is wrong with the name: "Schema-Tree-new-tree-item-error".
 * The input refers to the message by it (`aria-describedby`), so that a screen reader reads the message
 * as the input's description.
 */
function getNewTreeItemNameErrorId(layer: Layer): NewTreeItemNameErrorId {
    return `${getNewTreeItemNameInputId(layer)}-error`;
}

/**
 * The id of the row that holds the name input: "Schema-Tree-new-tree-item-composite-row".
 *
 * The kind of tree item is part of the id on purpose. An element that keeps its id from one drawing to the next
 * is kept in the page, with whatever was typed in it. When the user presses another "+" button while naming,
 * the row gets another id, so it is a new element, and its input starts empty.
 */
function getNewTreeItemNameInputRowId(layer: Layer, treeItemKind: TreeItemKind): NewTreeItemNameInputRowId {
    return `${getNewTreeItemNameInputId(layer)}-${treeItemKind}-row`;
}

/**
 * The id of the explanation of a refused drop, in a layer's tree: "Schema-Refused-Drop-Explanation".
 * A tree shows one at most. See `refusedDropExplanationView` for why it needs an id.
 */
function getRefusedDropExplanationId(layer: Layer): RefusedDropExplanationId {
    return `${layer}-Refused-Drop-Explanation`;
}

/**
 * The id of the line that reminds the user that a tree item is cut: "Schema-Cut-Tree-Item-Reminder".
 * It has an id for the same reason as the explanation of a refused drop: it comes and goes next to
 * elements that stay.
 */
function getCutTreeItemReminderId(layer: Layer): CutTreeItemReminderId {
    return `${layer}-Cut-Tree-Item-Reminder`;
}

/** The key that leads to each direction, when pressed on a tree item. */
const TREE_NAVIGATION_DIRECTION_BY_KEY: Readonly<Record<string, TreeNavigationDirection>> = {
    ArrowDown: 'next',
    ArrowUp: 'previous',
    Home: 'first',
    End: 'last',
    ArrowRight: 'into-folder',
    ArrowLeft: 'out-of-folder',
};

/**
 * What every view of this file needs in order to draw its part of one tree.
 * It is worked out once, by `folderTreeView`, and handed down, instead of being passed as six separate arguments.
 */
interface FolderTreeViewContext {
    readonly treeState: TreeState;
    /** The layer whose tree this is. The actions of the tree name it. */
    readonly layer: Layer;
    readonly dispatchAction: DispatchAction;
    /** The folder that would take the dragged tree item if it were dropped now. See `getDropTargetFolderId`. */
    readonly dropTargetFolderId: ParentFolderId | typeof NO_DROP_TARGET;
    /** The refused drop to explain on screen now, if any. See `getRefusedDropToShow`. */
    readonly refusedDropToShow: RefusedDrop | null;
    /** The one tree item that the Tab key stops on. See `getIdOfTreeItemReachableWithTabKey`. */
    readonly idOfTreeItemReachableWithTabKey: TreeItemId | undefined;
}

// ---------------------------------------------------------------------------------------------------------------------
// The tree as a whole
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The tree of a layer.
 *
 * @param treeState the state of the layer's tree: its tree items, and everything going on in it.
 * @param layer     the layer whose tree this is.
 */
export function folderTreeView(treeState: TreeState, layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    const context: FolderTreeViewContext = {
        treeState,
        layer,
        dispatchAction,
        dropTargetFolderId: getDropTargetFolderId(treeState),
        refusedDropToShow: getRefusedDropToShow(treeState),
        idOfTreeItemReachableWithTabKey: getIdOfTreeItemReachableWithTabKey(treeState),
    };

    // The root folder is a place to drop too. When it is the drop target, or when it refuses the drop,
    // it has no row to mark, so the whole tree is outlined and the explanation goes under the tree items.
    const isRootFolderTheDropTarget = context.dropTargetFolderId === ROOT_FOLDER;
    const dropRefusedByRootFolder =
        context.refusedDropToShow?.refusingFolderId === ROOT_FOLDER ? context.refusedDropToShow : null;

    const hasNothingToShow = Object.keys(treeState.treeItemsById).length === 0 && !treeState.newTreeItemBeingNamed;

    return htmlElementWithEventListeners('div', {
        class: joinClassNames(
            'folder-tree',
            isRootFolderTheDropTarget && 'folder-tree--drop-target',
            dropRefusedByRootFolder && 'folder-tree--drop-refused'),
        id: getFolderTreeId(layer),
    }, {
        click: event => {
            // Every click inside the tree arrives here, because events travel up from the element that was
            // clicked through all the elements around it. Only a click on the tree's empty space is handled
            // here: a click that started inside an <li> was on a tree item, on the name input, or on the "Empty"
            // text of a folder, and those are handled where they happen, or mean nothing.
            const wasClickInsideAListItem = event.target instanceof Element && event.target.closest('li') !== null;
            if (!wasClickInsideAListItem) {
                dispatchAction({ type: 'clearCurrentAndHighlightedTreeItems', layer });
            }
        },

        // A dragged tree item that is over the tree but over none of its items is over the root folder
        dragover: event => handleDragOverDestination(event, ROOT_FOLDER, context),
        drop: event => handleDropOnDestination(event, ROOT_FOLDER, context),

        dragleave: event => {
            // The browser sends "dragleave" every time the pointer leaves ANY element, including when it goes
            // from one row of the tree to the next. `relatedTarget` is the element the pointer went to:
            // the pointer has only left the tree if that element is outside the tree (or is nothing at all).
            const whatPointerWentTo = event.relatedTarget;
            const isPointerStillInsideTree = whatPointerWentTo instanceof Node && event.currentTarget.contains(whatPointerWentTo);
            if (!isPointerStillInsideTree) {
                dispatchAction({ type: 'recordDraggedTreeItemLeftTree', layer });
            }
        },
    },
        hasNothingToShow
            ? htmlElement('p', { class: 'folder-tree--empty-tree-message' }, LAYER_DEFINITIONS[layer].emptyTreeMessage)
            : [
                // The tree stands for its root folder: it is named after it (the root folder's name is
                // the layer's name), and what it lists is what is directly in it
                htmlElement('ul', { role: 'tree', 'aria-label': layer }, folderContentsViews(ROOT_FOLDER, context)),
                // UNDER the tree items, and not above them: put above, the explanation would push every row
                // down the moment it appears, the pointer would be over another row, the explanation would
                // go away, the rows would come back up, and so on. Under them, it moves nothing.
                dropRefusedByRootFolder && refusedDropExplanationView(dropRefusedByRootFolder.explanation, layer),
                cutTreeItemReminderView(context),
            ]);
}

/**
 * The line that reminds the user that a tree item is cut, and of the keys that move it: shown under
 * the tree items for as long as an item is cut. Nothing when no item is cut.
 *
 * It is for sighted users of the keyboard. Assistive technology was told the same when the tree item
 * was cut (see `cutTreeItem` in src/state/updates/tree-item-cut-and-move-updates.ts), so it is hidden
 * from it here: it would be read out a second time.
 */
function cutTreeItemReminderView({ treeState, layer }: FolderTreeViewContext): ElementChild {
    if (treeState.cutTreeItemId === null) {
        return null;
    }
    const cutTreeItemName = getTreeItemById(treeState.treeItemsById, treeState.cutTreeItemId).name;
    return htmlElement('p', { class: 'folder-tree--cut-tree-item-reminder', id: getCutTreeItemReminderId(layer), 'aria-hidden': 'true' },
        `"${cutTreeItemName}" is cut. Ctrl+V on a folder moves it there, Ctrl+Shift+V moves it to "${layer}", Esc leaves it where it is.`);
}

/**
 * What is shown directly inside one folder (the root folder included), in order:
 * the folders, then the entries. Each folder draws its own contents in turn, if it is expanded.
 *
 * If a new tree item is being named in this folder, its input row is among them, at the place where an item
 * of that kind goes: a new folder's input comes before the folders, any other input right after them,
 * before the entries.
 */
function folderContentsViews(parentFolderId: ParentFolderId, context: FolderTreeViewContext): readonly ElementChild[] {
    const { folders, entries } = getFolderContents(context.treeState.treeItemsById, parentFolderId);

    const newTreeItemBeingNamed = context.treeState.newTreeItemBeingNamed;
    const newTreeItemBeingNamedHere = newTreeItemBeingNamed?.parentFolderId === parentFolderId ? newTreeItemBeingNamed : null;
    const isNamingNewFolderHere = newTreeItemBeingNamedHere?.treeItemKind === 'folder';
    const isNamingNewEntryHere = newTreeItemBeingNamedHere !== null && !isNamingNewFolderHere;

    // An expanded folder with nothing in it says so, or it would look just like a collapsed one
    const isEmptyFolder = parentFolderId !== ROOT_FOLDER
        && folders.length === 0 && entries.length === 0 && newTreeItemBeingNamedHere === null;

    return [
        isNamingNewFolderHere && newTreeItemNameInputView(newTreeItemBeingNamedHere, context),
        ...folders.map(folder => treeItemView(folder, context)),
        isNamingNewEntryHere && newTreeItemNameInputView(newTreeItemBeingNamedHere, context),
        ...entries.map(entry => treeItemView(entry, context)),
        // role="none": this line is not a tree item of the tree, only a remark
        isEmptyFolder && htmlElement('li', { role: 'none', class: 'folder-tree--empty-folder-message' }, 'Empty'),
    ];
}

// ---------------------------------------------------------------------------------------------------------------------
// One tree item
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One tree item of the tree: its row, and for an expanded folder, everything the folder contains.
 *
 * The <li> is the "tree item" for assistive technology and for the keyboard: it is what takes the focus.
 * The row inside it is what the mouse clicks and drags.
 */
function treeItemView(treeItem: TreeItem, context: FolderTreeViewContext): HTMLElement {
    const { treeState, layer, dispatchAction } = context;
    const isDropTarget = context.dropTargetFolderId === treeItem.id;
    const dropRefusedByThisTreeItem =
        context.refusedDropToShow?.refusingFolderId === treeItem.id ? context.refusedDropToShow : null;

    // A moved tree item dropped on a folder goes into that folder. Dropped on an entry, it goes next to the entry:
    // into the folder the entry is in. The same holds for a cut tree item moved here with the keyboard.
    const destinationFolderIdOfDropHere = getDestinationFolderId(treeState.treeItemsById, treeItem.id);

    return htmlElementWithEventListeners('li', {
        role: 'treeitem',
        // The tree item's own id, as it is: the update functions ask for the keyboard focus on a tree item
        // by that id (see src/state/focus-request-element-ids.ts)
        id: treeItem.id,
        // The outline goes around the whole <li>: for a folder, that is its row AND what it contains
        class: joinClassNames(
            isDropTarget && 'folder-tree--drop-target',
            dropRefusedByThisTreeItem && 'folder-tree--drop-refused',
            treeItem.id === treeState.cutTreeItemId && 'folder-tree--cut-tree-item'),
        // The name is given explicitly. Left to the browser, a folder's name would be made of all the text
        // inside its <li>, which includes the names of everything the folder contains.
        'aria-label': getAccessibleTreeItemName(treeItem),
        // "Selected" is what ARIA calls the highlighted tree item
        'aria-selected': String(treeItem.id === treeState.highlightedTreeItemId),
        // Only a folder is said to be expanded or collapsed. An entry has no such attribute at all.
        'aria-expanded': isFolder(treeItem) && String(treeItem.isExpanded),
        // Tells assistive technology which keys move a tree item (see the keydown listener below)
        'aria-keyshortcuts': 'Control+X Control+V Control+Shift+V',
        // One tree item of the tree is a stop for the Tab key ("0"). The others can take the focus,
        // which is how the arrow keys move, but the Tab key skips them ("-1").
        tabindex: treeItem.id === context.idOfTreeItemReachableWithTabKey ? '0' : '-1',
    }, {
        focus: () => dispatchAction({ type: 'makeTreeItemCurrent', layer, treeItemId: treeItem.id }),

        keydown: event => {
            // Key presses travel up from the focused element through every element around it. A key pressed
            // on a tree item inside this folder, or in a name input inside it, arrives here too. Only a key
            // pressed on this very tree item is this item's to handle.
            if (event.target !== event.currentTarget) {
                return;
            }
            if (handleKeyThatMovesTreeItem(event, treeItem.id, destinationFolderIdOfDropHere, context)) {
                return;
            }
            const key = getKeyPressedWithoutModifiers(event);
            const direction = key === undefined ? undefined : TREE_NAVIGATION_DIRECTION_BY_KEY[key];

            if (direction) {
                event.preventDefault(); // the key did its job here: the browser must not also scroll the page with it
                dispatchAction({ type: 'navigateTreeWithKey', layer, fromTreeItemId: treeItem.id, direction });
            } else if (key === 'Enter' || key === ' ') {
                event.preventDefault(); // Space would scroll the page
                // Only on the press itself, not on the repeats that the keyboard sends while the key is held:
                // each repeat would expand and collapse the folder again
                if (!event.repeat) {
                    dispatchAction({ type: 'activateTreeItem', layer, treeItemId: treeItem.id });
                }
            } else if (key === 'Escape') {
                dispatchAction({ type: 'cancelCutOfTreeItem', layer });
            }
        },

        dragover: event => handleDragOverDestination(event, destinationFolderIdOfDropHere, context),
        drop: event => handleDropOnDestination(event, destinationFolderIdOfDropHere, context),
    },
        treeItemRowView(treeItem, context),
        dropRefusedByThisTreeItem && refusedDropExplanationView(dropRefusedByThisTreeItem.explanation, layer),
        // What an expanded folder contains is a list inside the folder's own <li>.
        // The stylesheet indents that inner list, which is what draws the levels of the tree.
        isFolder(treeItem) && treeItem.isExpanded
            && htmlElement('ul', { role: 'group' }, folderContentsViews(treeItem.id, context)));
}

/**
 * Handles the keys that move a tree item with the keyboard, when one of them was pressed on a tree item:
 *
 *   - Control+X:       cuts the tree item the key was pressed on;
 *   - Control+V:       moves the cut tree item to where this item is (into it if it is a folder, next to it
 *                      if it is an entry);
 *   - Control+Shift+V: moves the cut tree item to the root folder, wherever the key was pressed.
 *
 * On a Mac, the Command key takes the place of Control. With Alt held as well, the key is someone else's.
 *
 * These are the keys that cut and paste in a file explorer. In a tree item there is no text to cut or
 * to paste, so the browser has nothing of its own to do with them here.
 *
 * @param treeItemId                  the tree item that the key was pressed on.
 * @param destinationFolderIdOfMoveHere the folder that a tree item moved to this item goes into.
 * @returns whether the key was one of these. The caller then has nothing left to do with it.
 */
function handleKeyThatMovesTreeItem(
    event: KeyboardEvent,
    treeItemId: TreeItemId,
    destinationFolderIdOfMoveHere: ParentFolderId,
    { layer, dispatchAction }: FolderTreeViewContext,
): boolean {
    const isControlOrCommandHeldAlone = (event.ctrlKey || event.metaKey) && !event.altKey;
    const pressedLetter = event.key.toLowerCase(); // with Shift held, the key is reported as "V"
    if (!isControlOrCommandHeldAlone || (pressedLetter !== 'x' && pressedLetter !== 'v')) {
        return false;
    }
    event.preventDefault();
    // Only on the press itself, not on the repeats that the keyboard sends while the key is held
    if (event.repeat) {
        return true;
    }
    if (pressedLetter === 'x') {
        dispatchAction({ type: 'cutTreeItem', layer, treeItemId });
    } else {
        const destinationFolderId = event.shiftKey ? ROOT_FOLDER : destinationFolderIdOfMoveHere;
        dispatchAction({ type: 'moveCutTreeItemIntoFolder', layer, destinationFolderId });
    }
    return true;
}

/**
 * The row of a tree item: for a folder, the chevron that shows whether it is expanded; then the icon of the item's
 * kind, the tree item's name, and a dot if the item has unsaved changes.
 *
 * The row, not the whole <li>, is what can be dragged. The browser draws a picture of the dragged element
 * under the pointer; with the <li>, the picture of a dragged folder would include everything it contains.
 */
function treeItemRowView(treeItem: TreeItem, { layer, dispatchAction }: FolderTreeViewContext): HTMLElement {
    return htmlElementWithEventListeners('div', { class: 'folder-tree--row', draggable: 'true' }, {
        click: () => dispatchAction({ type: 'activateTreeItem', layer, treeItemId: treeItem.id }),

        dragstart: event => {
            // "dragstart" also arrives here when the user drags a piece of text they selected inside the row.
            // Then the event's target is that text, not the row: the browser drags the text, and no tree item moves.
            const isRowItselfBeingDragged = event.target === event.currentTarget;
            if (!isRowItselfBeingDragged || !event.dataTransfer) {
                return;
            }
            event.dataTransfer.effectAllowed = 'move';
            // A drag must carry some data, or some browsers do not start it. The data is not read anywhere:
            // the state knows which tree item is being dragged.
            event.dataTransfer.setData('text/plain', treeItem.name);
            dispatchAction({ type: 'startTreeItemDrag', layer, treeItemId: treeItem.id });
        },

        // The browser sends "dragend" to the element that was dragged, however the drag ended: with a drop,
        // with a release where no drop is allowed, or with the Escape key.
        //
        // The listener is here on the row, and not on the tree around it, for the case where the row has left
        // the page by the time the drag ends (a drop redraws the tree item inside its new folder, with a new row).
        // An event sent to an element that is out of the page reaches that element and nothing else.
        dragend: event => {
            // What the update needs to know is whether the tree item was released over the tree
            const folderTreeElement = document.getElementById(getFolderTreeId(layer));
            const treeBox = folderTreeElement?.getBoundingClientRect();
            const wasReleasedOverTree = treeBox !== undefined
                && event.clientX >= treeBox.left && event.clientX <= treeBox.right
                && event.clientY >= treeBox.top && event.clientY <= treeBox.bottom;
            const placeWhereDragEnded: PlaceWhereTreeItemDragEnded = wasReleasedOverTree ? 'inside-tree' : 'outside-tree';
            dispatchAction({ type: 'endTreeItemDrag', layer, placeWhereDragEnded });
        },
    },
        // An entry has no chevron, but the stylesheet keeps the room for one on every row,
        // so that the icons of folders and entries line up (styles/folder-tree.css)
        isFolder(treeItem) && iconView('chevron', 'folder-tree--chevron'),
        iconView(treeItem.kind, 'folder-tree--icon'),
        htmlElement('span', { class: 'folder-tree--name' }, treeItem.name),
        hasUnsavedChanges(treeItem) && unsavedChangesIndicatorView());
}

/**
 * The explanation shown under a folder (or, for the root folder, under the tree items) that refuses
 * the tree item that the user is moving into it.
 *
 * It has an id because it comes and goes in front of an element that stays: the list of what the folder
 * contains, or the tree itself. Without an id, the page updater would take the list that follows for
 * another element each time the explanation appears or disappears, and build the whole list again.
 * The row being dragged is in that list: built again, it is no longer the element that the browser is dragging.
 */
function refusedDropExplanationView(explanation: string, layer: Layer): HTMLElement {
    return htmlElement('div', {
        id: getRefusedDropExplanationId(layer),
        class: 'folder-tree--error-message folder-tree--refused-drop-explanation',
        role: 'status', // assistive technology announces the text without interrupting what it is saying
    }, explanation);
}

// ---------------------------------------------------------------------------------------------------------------------
// The input row, where a new tree item is named
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The row where the user types the name of a new tree item. It looks like the row of an item of that kind,
 * with an input in place of the name. Under it, the reason why the name was refused, if it was.
 *
 *   - Enter creates the tree item (or shows why the name is refused);
 *   - Escape gives up;
 *   - clicking or tabbing anywhere else gives up too. That one is NOT handled here: knowing that the user
 *     really left the input takes waiting for the click to be over and looking at the page afterwards,
 *     which a view does not do. The name input leaving service does it
 *     (src/services/browser-listening/name-input-leaving-service.ts).
 *
 * The text being typed is not in the state. It stays in the <input> of the page, which the page keeps
 * from one drawing to the next, and it is read when Enter is pressed.
 */
function newTreeItemNameInputView(
    newTreeItemBeingNamed: NewTreeItemBeingNamed<Layer>,
    { layer, dispatchAction }: FolderTreeViewContext,
): HTMLElement {
    const { treeItemKind, errorMessage } = newTreeItemBeingNamed;
    const errorElementId = getNewTreeItemNameErrorId(layer);

    const inputElement = htmlElementWithEventListeners('input', {
        type: 'text',
        id: getNewTreeItemNameInputId(layer),
        class: 'folder-tree--name-input',
        autocomplete: 'off', // names typed before are not suggestions for the next name
        spellcheck: 'false', // names are often not dictionary words
        'aria-label': `New ${TREE_ITEM_KIND_LABELS[treeItemKind].toLowerCase()} name`,
        // Links the error message to the input: a screen reader reads the message as the input's description
        'aria-describedby': errorElementId,
        'aria-invalid': errorMessage !== null && 'true',
    }, {
        keydown: event => {
            // Some languages are typed through an input method editor (IME): several key presses compose one
            // character, and Enter or Escape confirms or cancels the character being composed. While that
            // is going on, those keys are the IME's, and are not about the name.
            // (Safari sends the Enter that confirms the character AFTER it says the composing is over,
            // so `isComposing` is false for it. Every browser gives that key press the code 229, and no real key.)
            const KEY_CODE_OF_A_KEY_HANDLED_BY_AN_IME = 229;
            if (event.isComposing || event.keyCode === KEY_CODE_OF_A_KEY_HANDLED_BY_AN_IME) {
                return;
            }
            if (event.key === 'Enter') {
                event.preventDefault();
                // Only on the press itself, not on the repeats that the keyboard sends while the key is held.
                // The input gets the focus as soon as Enter is pressed on a "+" button; if the key is held
                // a moment too long, its repeats arrive here and would submit the name before any was typed.
                if (event.repeat) {
                    return;
                }
                // The text is read from the input that the event arrived on: the input of the page.
                // (The element built here is only a description of it: see src/dom/build-elements.ts.)
                dispatchAction({ type: 'addTreeItemWithSubmittedName', layer, typedName: event.currentTarget.value });
            } else if (event.key === 'Escape') {
                event.preventDefault();
                dispatchAction({ type: 'cancelNamingNewTreeItem', layer, keyboardFocus: 'returns-to-add-tree-item-button' });
            }
        },

        // The user changed the text
        input: () => dispatchAction({ type: 'clearNewTreeItemNameError', layer }),

        // There is no listener for the input losing the keyboard focus: see the comment above this function
    });

    // role="none": this row is not a tree item of the tree. See getNewTreeItemNameInputRowId for why the id has the kind.
    return htmlElement('li', { role: 'none', id: getNewTreeItemNameInputRowId(layer, treeItemKind) },
        htmlElement('div', { class: 'folder-tree--row' }, iconView(treeItemKind), inputElement),
        // The element for the error message is in the page from the start, empty. Screen readers announce
        // a change of text in an `aria-live` element only if the element was already there before the change.
        htmlElement('div', { id: errorElementId, class: 'folder-tree--error-message', 'aria-live': 'polite' }, errorMessage));
}

// ---------------------------------------------------------------------------------------------------------------------
// Dragging: what the tree and its tree items do when a dragged item is over them
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Handles "dragover": the browser sends it many times a second to the element under the pointer
 * while something is being dragged.
 *
 * It does two things: it reports where the pointer is (an action), and it tells the BROWSER whether a drop
 * is allowed here. The browser allows a drop only where "dragover" was answered with `preventDefault()`;
 * everywhere else it shows the "not allowed" cursor and never sends "drop".
 *
 * @param destinationFolderId the folder that a drop on this element would go into.
 */
function handleDragOverDestination(event: DragEvent, destinationFolderId: ParentFolderId, context: FolderTreeViewContext): void {
    const { treeState, layer, dispatchAction } = context;
    const treeItemDrag = treeState.treeItemDrag;
    if (!treeItemDrag) {
        return; // what is being dragged is not a tree item of this tree: a file, text, an item of the other tree
    }
    // The event travels up through every element around this one: the folders this tree item is in, then the tree.
    // Each has this same listener and would report itself as the destination. The innermost one is the right
    // one, and it is the first to get the event, so it stops the event from going further.
    event.stopPropagation();

    if (canTreeItemMoveToFolder(treeState.treeItemsById, treeItemDrag.draggedTreeItemId, destinationFolderId)) {
        event.preventDefault(); // tells the browser that a drop is allowed here
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move'; // the cursor shows a move, not a copy
        }
    }
    dispatchAction({ type: 'recordFolderUnderDraggedTreeItem', layer, destinationFolderId });
}

/**
 * Handles "drop": the user released the dragged tree item on this element.
 *
 * It asks for the move and decides nothing: whether the tree item can go into that folder is for the update
 * function to say (`dropDraggedTreeItemIntoFolder`), which changes nothing when it can't.
 * (The browser only sends "drop" where "dragover" allowed one, so this is always a tree item of this tree.)
 *
 * @param destinationFolderId the folder that a drop on this element goes into.
 */
function handleDropOnDestination(event: DragEvent, destinationFolderId: ParentFolderId, { layer, dispatchAction }: FolderTreeViewContext): void {
    event.preventDefault(); // otherwise some browsers act on the dragged data themselves, such as opening it as a link
    event.stopPropagation(); // as for "dragover": the innermost element is the destination, not the ones around it
    dispatchAction({ type: 'dropDraggedTreeItemIntoFolder', layer, destinationFolderId });
}
