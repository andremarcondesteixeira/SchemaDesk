/**
 * The view of a layer's tree: the list of the layer's items, with folders that open and close.
 *
 * Both layers are drawn by this same view, so the two trees look and behave the same.
 *
 * WHAT IS DRAWN
 *
 *     <div class="folder-tree">                    the element around the tree: it also takes clicks and drops
 *       <ul role="tree">                           the tree itself                    on the tree's empty space
 *         <li role="treeitem">                     one item
 *           <div class="folder-tree--row">         its row: chevron, icon, name, unsaved dot
 *           <ul role="group">                      for an open folder: what it contains, the same way
 *
 * In every folder, the folders come first and the entries after, each group sorted by name.
 *
 * The tree follows the ARIA "tree view" pattern (the roles above, `aria-expanded`, `aria-selected`,
 * and the arrow keys), which is what makes it usable with a keyboard and with a screen reader.
 *
 * WHAT THE USER CAN DO HERE, and the action each thing dispatches:
 *
 *   - click a row, or press Enter or Space on an item        -> treeItemActivated
 *   - move with the arrow keys, Home and End                 -> treeNavigationKeyPressed
 *   - click the empty space of the tree                      -> treeEmptySpaceClicked
 *   - type the name of a new item (after a "+" button)       -> newItemNameSubmitted, newItemNamingCancelled, ...
 *   - drag a row to another folder                           -> itemDragStarted, itemDraggedOverFolder, ...
 */
import { htmlElement, joinClassNames, withEventListeners, type ElementChild } from '../dom/build-elements';
import { getKeyPressedWithoutModifiers } from '../dom/keyboard-events';
import { ITEM_KIND_LABELS } from '../domain/item-kinds';
import {
    canItemMoveToFolder, getAccessibleItemName, getDestinationFolderId, getFolderContents, hasUnsavedChanges,
    isFolder, TOP_OF_TREE, type Item, type ParentFolderId,
} from '../domain/item-tree';
import { LAYER_DEFINITIONS, type Layer } from '../domain/layers';
import { runAfterCurrentPointerPressEnds } from '../services/pointer-press-service';
import type { DispatchAction, TreeNavigationDirection } from '../state/actions';
import type { NewItemBeingNamed, RefusedDrop, TreeState } from '../state/application-state';
import {
    getFolderTreeId, getNewItemNameErrorId, getNewItemNameInputId, getNewItemNameInputRowId,
    getRefusedDropExplanationId, getTreeItemElementId,
} from '../state/page-element-ids';
import {
    getDropTargetFolderId, getIdOfTreeItemReachableWithTabKey, getRefusedDropToShow, type NO_DROP_TARGET,
} from '../state/state-selectors';
import { iconView, unsavedChangesIndicatorView } from './icon-views';

/** The key that leads to each direction, when pressed on a tree item. */
const TREE_NAVIGATION_DIRECTION_BY_KEY: Record<string, TreeNavigationDirection> = {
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
    readonly layer: Layer;
    readonly dispatchAction: DispatchAction;
    /** The folder that would take the dragged item if it were dropped now. See `getDropTargetFolderId`. */
    readonly dropTargetFolderId: ParentFolderId | typeof NO_DROP_TARGET;
    /** The refused drop to explain on screen now, if any. See `getRefusedDropToShow`. */
    readonly refusedDropToShow: RefusedDrop | null;
    /** The one item that the Tab key stops on. See `getIdOfTreeItemReachableWithTabKey`. */
    readonly idOfItemReachableWithTabKey: string | undefined;
}

// ---------------------------------------------------------------------------------------------------------------------
// The tree as a whole
// ---------------------------------------------------------------------------------------------------------------------

export function folderTreeView(treeState: TreeState, layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    const context: FolderTreeViewContext = {
        treeState,
        layer,
        dispatchAction,
        dropTargetFolderId: getDropTargetFolderId(treeState),
        refusedDropToShow: getRefusedDropToShow(treeState),
        idOfItemReachableWithTabKey: getIdOfTreeItemReachableWithTabKey(treeState),
    };

    // The top level of the tree is a place to drop too. When it is the drop target, or when it refuses the drop,
    // there is no folder row to mark, so the whole tree is outlined and the explanation goes above the items.
    const isTopOfTreeTheDropTarget = context.dropTargetFolderId === TOP_OF_TREE;
    const dropRefusedByTopOfTree =
        context.refusedDropToShow?.refusingFolderId === TOP_OF_TREE ? context.refusedDropToShow : null;

    const hasNothingToShow = Object.keys(treeState.itemsById).length === 0 && !treeState.newItemBeingNamed;

    const folderTreeElement = htmlElement('div', {
        class: joinClassNames(
            'folder-tree',
            isTopOfTreeTheDropTarget && 'folder-tree--drop-target',
            dropRefusedByTopOfTree && 'folder-tree--drop-refused'),
        id: getFolderTreeId(layer),
    },
        hasNothingToShow
            ? htmlElement('p', { class: 'folder-tree--empty-tree-message' }, LAYER_DEFINITIONS[layer].emptyTreeMessage)
            : [
                dropRefusedByTopOfTree && refusedDropExplanationView(dropRefusedByTopOfTree.explanation, layer),
                // The tree's accessible name is its layer's name
                htmlElement('ul', { role: 'tree', 'aria-label': layer }, folderContentsViews(TOP_OF_TREE, context)),
            ]);

    return withEventListeners(folderTreeElement, {
        click: event => {
            // Every click inside the tree arrives here, because events travel up from the element that was
            // clicked through all the elements around it. Only a click on the tree's empty space is handled
            // here: a click that started inside an <li> was on an item, on the name input, or on the "Empty"
            // text of a folder, and those are handled where they happen, or mean nothing.
            const wasClickInsideAListItem = (event.target as Element).closest('li') !== null;
            if (!wasClickInsideAListItem) {
                dispatchAction({ type: 'treeEmptySpaceClicked', layer });
            }
        },

        // A dragged item that is over the tree but over none of its items is over the top of the tree
        dragover: event => handleDragOverDestination(event, TOP_OF_TREE, context),
        drop: event => handleDropOnDestination(event, TOP_OF_TREE, context),

        dragleave: event => {
            // The browser sends "dragleave" every time the pointer leaves ANY element, including when it goes
            // from one row of the tree to the next. `relatedTarget` is the element the pointer went to:
            // the pointer has only left the tree if that element is outside the tree (or is nothing at all).
            const elementPointerWentTo = event.relatedTarget as Node | null;
            const isPointerStillInsideTree = (event.currentTarget as Element).contains(elementPointerWentTo);
            if (!isPointerStillInsideTree) {
                dispatchAction({ type: 'itemDraggedOutOfTree', layer });
            }
        },
    });
}

/**
 * What is shown directly inside one folder, or at the top of the tree (`TOP_OF_TREE`), in order:
 * the folders, then the entries. Each folder draws its own contents in turn, if it is open.
 *
 * If a new item is being named in this folder, its input row is among them, at the place where an item
 * of that kind goes: a new folder's input comes before the folders, any other input right after them,
 * before the entries.
 */
function folderContentsViews(parentFolderId: ParentFolderId, context: FolderTreeViewContext): ElementChild[] {
    const { folders, entries } = getFolderContents(context.treeState.itemsById, parentFolderId);

    const newItemBeingNamed = context.treeState.newItemBeingNamed;
    const newItemBeingNamedHere = newItemBeingNamed?.parentFolderId === parentFolderId ? newItemBeingNamed : null;
    const isNamingNewFolderHere = newItemBeingNamedHere?.itemKind === 'folder';
    const isNamingNewEntryHere = newItemBeingNamedHere !== null && !isNamingNewFolderHere;

    // An open folder with nothing in it says so, or it would look just like a closed one
    const isEmptyFolder = parentFolderId !== TOP_OF_TREE
        && folders.length === 0 && entries.length === 0 && newItemBeingNamedHere === null;

    return [
        isNamingNewFolderHere && newItemNameInputView(newItemBeingNamedHere, context),
        ...folders.map(folder => treeItemView(folder, context)),
        isNamingNewEntryHere && newItemNameInputView(newItemBeingNamedHere, context),
        ...entries.map(entry => treeItemView(entry, context)),
        // role="none": this line is not an item of the tree, only a remark
        isEmptyFolder && htmlElement('li', { role: 'none', class: 'folder-tree--empty-folder-message' }, 'Empty'),
    ];
}

// ---------------------------------------------------------------------------------------------------------------------
// One item
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One item of the tree: its row, and for an open folder, everything the folder contains.
 *
 * The <li> is the "tree item" for assistive technology and for the keyboard: it is what takes the focus.
 * The row inside it is what the mouse clicks and drags.
 */
function treeItemView(item: Item, context: FolderTreeViewContext): HTMLElement {
    const { treeState, layer, dispatchAction } = context;
    const isDropTarget = context.dropTargetFolderId === item.id;
    const dropRefusedByThisItem =
        context.refusedDropToShow?.refusingFolderId === item.id ? context.refusedDropToShow : null;

    const treeItemElement = htmlElement('li', {
        role: 'treeitem',
        id: getTreeItemElementId(item.id),
        // The outline goes around the whole <li>: for a folder, that is its row AND what it contains
        class: joinClassNames(
            isDropTarget && 'folder-tree--drop-target',
            dropRefusedByThisItem && 'folder-tree--drop-refused'),
        // The name is given explicitly. Left to the browser, a folder's name would be made of all the text
        // inside its <li>, which includes the names of everything the folder contains.
        'aria-label': getAccessibleItemName(item),
        // "Selected" is what ARIA calls the highlighted item
        'aria-selected': String(item.id === treeState.highlightedItemId),
        // Only a folder is said to be expanded or collapsed. An entry has no such attribute at all.
        'aria-expanded': isFolder(item) && String(item.isExpanded),
        // One item of the tree is a stop for the Tab key ("0"). The others can take the focus,
        // which is how the arrow keys move, but the Tab key skips them ("-1").
        tabindex: item.id === context.idOfItemReachableWithTabKey ? '0' : '-1',
    },
        treeItemRowView(item, context),
        dropRefusedByThisItem && refusedDropExplanationView(dropRefusedByThisItem.explanation, layer),
        // What an open folder contains is a list inside the folder's own <li>.
        // The stylesheet indents that inner list, which is what draws the levels of the tree.
        isFolder(item) && item.isExpanded
            && htmlElement('ul', { role: 'group' }, folderContentsViews(item.id, context)));

    // A dragged item dropped on a folder goes into that folder. Dropped on an entry, it goes next to the entry:
    // into the folder the entry is in.
    const destinationFolderIdOfDropHere = getDestinationFolderId(treeState.itemsById, item.id);

    return withEventListeners(treeItemElement, {
        focus: () => dispatchAction({ type: 'treeItemFocused', layer, itemId: item.id }),

        keydown: event => {
            // Key presses travel up from the focused element through every element around it. A key pressed
            // on an item inside this folder, or in a name input inside it, arrives here too. Only a key
            // pressed on this very item is this item's to handle.
            if (event.target !== event.currentTarget) {
                return;
            }
            const key = getKeyPressedWithoutModifiers(event);
            const direction = key === undefined ? undefined : TREE_NAVIGATION_DIRECTION_BY_KEY[key];

            if (direction) {
                event.preventDefault(); // the key did its job here: the browser must not also scroll the page with it
                dispatchAction({ type: 'treeNavigationKeyPressed', layer, fromItemId: item.id, direction });
            } else if (key === 'Enter' || key === ' ') {
                event.preventDefault(); // Space would scroll the page
                // Only on the press itself, not on the repeats that the keyboard sends while the key is held:
                // each repeat would open and close the folder again
                if (!event.repeat) {
                    dispatchAction({ type: 'treeItemActivated', layer, itemId: item.id });
                }
            }
        },

        dragover: event => handleDragOverDestination(event, destinationFolderIdOfDropHere, context),
        drop: event => handleDropOnDestination(event, destinationFolderIdOfDropHere, context),
    });
}

/**
 * The row of an item: for a folder, the chevron that shows whether it is open; then the icon of the item's
 * kind, the item's name, and a dot if the item has unsaved changes.
 *
 * The row, not the whole <li>, is what can be dragged. The browser draws a picture of the dragged element
 * under the pointer; with the <li>, the picture of a dragged folder would include everything it contains.
 */
function treeItemRowView(item: Item, { layer, dispatchAction }: FolderTreeViewContext): HTMLElement {
    const rowElement = htmlElement('div', { class: 'folder-tree--row', draggable: 'true' },
        // An entry has no chevron, but the stylesheet keeps the room for one on every row,
        // so that the icons of folders and entries line up (styles/folder-tree.css)
        isFolder(item) && iconView('chevron', 'folder-tree--chevron'),
        iconView(item.kind, 'folder-tree--icon'),
        htmlElement('span', { class: 'folder-tree--name' }, item.name),
        hasUnsavedChanges(item) && unsavedChangesIndicatorView());

    return withEventListeners(rowElement, {
        click: () => dispatchAction({ type: 'treeItemActivated', layer, itemId: item.id }),

        dragstart: event => {
            // "dragstart" also arrives here when the user drags a piece of text they selected inside the row.
            // Then the event's target is that text, not the row: the browser drags the text, and no item moves.
            const isRowItselfBeingDragged = event.target === event.currentTarget;
            if (!isRowItselfBeingDragged || !event.dataTransfer) {
                return;
            }
            event.dataTransfer.effectAllowed = 'move';
            // A drag must carry some data, or some browsers do not start it. The data is not read anywhere:
            // the state knows which item is being dragged.
            event.dataTransfer.setData('text/plain', item.name);
            dispatchAction({ type: 'itemDragStarted', layer, itemId: item.id });
        },

        // The browser sends "dragend" to the element that was dragged, however the drag ended: with a drop,
        // with a release where no drop is allowed, or with the Escape key.
        //
        // The listener is here on the row, and not on the tree around it, for the case where the row has left
        // the page by the time the drag ends (a drop redraws the item inside its new folder, with a new row).
        // An event sent to an element that is out of the page reaches that element and nothing else.
        dragend: event => {
            // What the update needs to know is whether the item was released over the tree
            const folderTreeElement = document.getElementById(getFolderTreeId(layer));
            const treeBox = folderTreeElement?.getBoundingClientRect();
            const endedInsideTree = treeBox !== undefined
                && event.clientX >= treeBox.left && event.clientX <= treeBox.right
                && event.clientY >= treeBox.top && event.clientY <= treeBox.bottom;
            dispatchAction({ type: 'itemDragEnded', layer, endedInsideTree });
        },
    });
}

/**
 * The explanation shown under a folder (or above the tree) that refuses the dragged item.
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
// The input row, where a new item is named
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The row where the user types the name of a new item. It looks like the row of an item of that kind,
 * with an input in place of the name. Under it, the reason why the name was refused, if it was.
 *
 *   - Enter creates the item (or shows why the name is refused);
 *   - Escape gives up;
 *   - clicking or tabbing anywhere else gives up too.
 *
 * The text being typed is not in the state. It stays in the <input> of the page, which the page keeps
 * from one drawing to the next, and it is read when Enter is pressed.
 */
function newItemNameInputView(newItemBeingNamed: NewItemBeingNamed, { layer, dispatchAction }: FolderTreeViewContext): HTMLElement {
    const { itemKind, errorMessage } = newItemBeingNamed;
    const errorElementId = getNewItemNameErrorId(layer);

    const inputElement = htmlElement('input', {
        type: 'text',
        id: getNewItemNameInputId(layer),
        class: 'folder-tree--name-input',
        autocomplete: 'off', // names typed before are not suggestions for the next name
        spellcheck: 'false', // names are often not dictionary words
        'aria-label': `New ${ITEM_KIND_LABELS[itemKind].toLowerCase()} name`,
        // Links the error message to the input: a screen reader reads the message as the input's description
        'aria-describedby': errorElementId,
        'aria-invalid': errorMessage !== null && 'true',
    });

    withEventListeners(inputElement, {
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
                const typedName = (event.currentTarget as HTMLInputElement).value;
                dispatchAction({ type: 'newItemNameSubmitted', layer, name: typedName });
            } else if (event.key === 'Escape') {
                event.preventDefault();
                dispatchAction({ type: 'newItemNamingCancelled', layer, returnFocusToAddItemButton: true });
            }
        },

        // The user changed the text
        input: () => dispatchAction({ type: 'newItemNameEdited', layer }),

        // The input lost the keyboard focus
        blur: () => {
            // The input also "loses the focus" when the user goes to another window or another browser tab.
            // That is not giving up: the name is still there when they come back.
            if (!document.hasFocus()) {
                return;
            }

            // Clicking elsewhere gives up the naming, but not before the click is over.
            // The focus leaves the input as soon as the mouse button goes DOWN. Giving up at that moment would
            // remove the input row, and every row below it would move up, away from under the pointer.
            // When the button then came UP, it would be over another row than the one that was pressed,
            // and the browser would send the click to the wrong row, or to none.
            runAfterCurrentPointerPressEnds(() => {
                // Meanwhile the click may have been on a "+" button, and then the naming goes on: on the same
                // button, the input has the focus again; on another one, a new input took its place and
                // has the focus. In every other case the naming is given up.
                //
                // The input is looked up in the page as it is NOW, by its id, rather than remembered from
                // the moment it lost the focus. That input may be out of the page by now without the naming
                // being over: when the click closed the folder that the input was in, for example.
                const nameInputNowInPage = document.getElementById(getNewItemNameInputId(layer));
                const isUserBackInNameInput = nameInputNowInPage !== null && nameInputNowInPage === document.activeElement;
                if (!isUserBackInNameInput) {
                    // (If the naming is over already, because the name was accepted, this changes nothing.)
                    dispatchAction({ type: 'newItemNamingCancelled', layer, returnFocusToAddItemButton: false });
                }
            });
        },
    });

    // role="none": this row is not an item of the tree. See getNewItemNameInputRowId for why the id has the kind.
    return htmlElement('li', { role: 'none', id: getNewItemNameInputRowId(layer, itemKind) },
        htmlElement('div', { class: 'folder-tree--row' }, iconView(itemKind), inputElement),
        // The element for the error message is in the page from the start, empty. Screen readers announce
        // a change of text in an `aria-live` element only if the element was already there before the change.
        htmlElement('div', { id: errorElementId, class: 'folder-tree--error-message', 'aria-live': 'polite' }, errorMessage));
}

// ---------------------------------------------------------------------------------------------------------------------
// Dragging: what the tree and its items do when a dragged item is over them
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
    const itemDrag = treeState.itemDrag;
    if (!itemDrag) {
        return; // what is being dragged is not an item of this tree: a file, text, an item of the other tree
    }
    // The event travels up through every element around this one: the folders this item is in, then the tree.
    // Each has this same listener and would report itself as the destination. The innermost one is the right
    // one, and it is the first to get the event, so it stops the event from going further.
    event.stopPropagation();

    if (canItemMoveToFolder(treeState.itemsById, itemDrag.draggedItemId, destinationFolderId)) {
        event.preventDefault(); // tells the browser that a drop is allowed here
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move'; // the cursor shows a move, not a copy
        }
    }
    dispatchAction({ type: 'itemDraggedOverFolder', layer, destinationFolderId });
}

/**
 * Handles "drop": the user released the dragged item on this element.
 * The browser only sends it where "dragover" allowed a drop, but the move is checked again here anyway.
 *
 * @param destinationFolderId the folder that a drop on this element goes into.
 */
function handleDropOnDestination(event: DragEvent, destinationFolderId: ParentFolderId, context: FolderTreeViewContext): void {
    const { treeState, layer, dispatchAction } = context;
    const itemDrag = treeState.itemDrag;
    if (!itemDrag || !canItemMoveToFolder(treeState.itemsById, itemDrag.draggedItemId, destinationFolderId)) {
        return;
    }
    event.preventDefault(); // otherwise some browsers act on the dragged data themselves, such as opening it as a link
    event.stopPropagation(); // as for "dragover": the innermost element is the destination, not the ones around it
    dispatchAction({ type: 'itemDroppedOnFolder', layer, destinationFolderId });
}
