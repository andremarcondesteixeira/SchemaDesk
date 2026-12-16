import { classNames, h, on, type Child } from '../dom/build-elements';
import { nameInputId, treeId } from '../state/page-element-ids';
import { KIND_LABELS, LAYER_INFO, type Layer } from '../domain/item-kinds';
import type { Naming, TreeState } from '../state/application-state';
import {
    childrenOf, describeItem, folderFor, isFolder, isUnsaved, moveProblem, visibleItems, type FolderId, type Item,
} from '../domain/item-tree';
import type { CursorMove, Dispatch } from '../state/update-application-state';
import { icon, unsavedIndicator } from './icon-views';
import { plainKey } from '../dom/keyboard-events';
import { afterPress } from '../services/pointer-press-service';

const CURSOR_KEYS: Record<string, CursorMove> = {
    ArrowDown: 'next', ArrowUp: 'previous', Home: 'first', End: 'last', ArrowRight: 'in', ArrowLeft: 'out',
};

/** What every part of one tree needs to draw itself */
interface TreeContext {
    tree: TreeState;
    layer: Layer;
    dispatch: Dispatch;
    /** The folder a drop would go into right now (null: the top of the tree); undefined when there is none */
    dropTarget: FolderId | undefined;
    /** The one item reachable with the Tab key (roving tabindex): the cursor, or the first item */
    tabStop: string | undefined;
}

/**
 * A layer's tree, following the ARIA tree view pattern. Both layers use it, so they look and behave the same.
 * Folders come first, then the other items. Items can be dragged to another folder.
 */
export function folderTree(tree: TreeState, layer: Layer, dispatch: Dispatch): HTMLElement {
    const { items, drag, refusedDrop } = tree;
    const visible = visibleItems(items);
    const context: TreeContext = {
        tree,
        layer,
        dispatch,
        dropTarget: drag && drag.over !== undefined && !moveProblem(items, drag.item, drag.over) ? drag.over : undefined,
        tabStop: (visible.find(item => item.id === tree.cursor) ?? visible[0])?.id,
    };
    const isEmpty = visible.length === 0 && !tree.naming;

    const container = h('div', {
        // The whole tree is outlined when the drop goes to the top of it
        class: classNames('folder-tree',
            context.dropTarget === null && 'folder-tree--drop-target',
            refusedDrop?.folder === null && 'folder-tree--drop-refused'),
        id: treeId(layer),
    }, isEmpty
        ? h('p', { class: 'folder-tree--empty' }, LAYER_INFO[layer].emptyMessage)
        : [
            refusedDrop?.folder === null && moveError(refusedDrop.message),
            h('ul', { role: 'tree', 'aria-label': layer }, children(null, context)),
        ]);

    return on(container, {
        click: event => {
            // Only a click on empty space: one inside an <li> is for an item, the name input or "Empty"
            if (!(event.target as Element).closest('li')) {
                dispatch({ type: 'emptySpaceClicked', layer });
            }
        },
        // What isn't over an item is over the top of the tree
        dragover: event => dragOver(event, null, context),
        drop: event => drop(event, null, context),
        dragleave: event => {
            // dragleave also fires when moving between elements inside the tree; only leaving the tree counts
            if (!(event.currentTarget as Element).contains(event.relatedTarget as Node | null)) {
                dispatch({ type: 'dragLeftTree', layer });
            }
        },
        dragend: event => {
            const box = (event.currentTarget as Element).getBoundingClientRect();
            const insideTree = event.clientX >= box.left && event.clientX <= box.right
                && event.clientY >= box.top && event.clientY <= box.bottom;
            dispatch({ type: 'dragEnded', layer, insideTree });
        },
    });
}

/** What a folder shows (null: the top of the tree): its folders, then its entries, and the name input if a new item goes here. */
function children(folder: FolderId, context: TreeContext): Child[] {
    const { folders, entries } = childrenOf(context.tree.items, folder);
    const naming = context.tree.naming?.folder === folder ? context.tree.naming : null;
    const isEmptyFolder = folder !== null && folders.length + entries.length === 0 && !naming;

    return [
        // A new folder's input goes before the folders; any other new item's input goes right after them
        naming?.kind === 'folder' && nameInput(naming, context),
        ...folders.map(item => treeItem(item, context)),
        naming && naming.kind !== 'folder' && nameInput(naming, context),
        ...entries.map(item => treeItem(item, context)),
        isEmptyFolder && h('li', { role: 'none', class: 'folder-tree--folder-empty' }, 'Empty'),
    ];
}

function treeItem(item: Item, context: TreeContext): HTMLElement {
    const { tree, layer, dispatch } = context;
    const refusedDrop = tree.refusedDrop?.folder === item.id ? tree.refusedDrop : null;

    // Only the row is draggable, so the picture that follows the pointer is the row, not a folder with all it contains
    const row = on(h('div', { class: 'folder-tree--row', draggable: 'true' },
        // Only folders have a chevron; every row keeps room for one (see folder-tree.css)
        isFolder(item) && icon('chevron', 'folder-tree--chevron'),
        icon(item.kind, 'folder-tree--icon'),
        h('span', { class: 'folder-tree--name' }, item.name),
        isUnsaved(item) && unsavedIndicator(),
    ), {
        click: () => dispatch({ type: 'itemActivated', layer, id: item.id }),
        dragstart: event => {
            // Not the row itself: the user is dragging text they selected
            if (event.target !== event.currentTarget || !event.dataTransfer) {
                return;
            }
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', item.name); // some browsers only start a drag that carries data
            dispatch({ type: 'dragStarted', layer, id: item.id });
        },
    });

    const element = h('li', {
        role: 'treeitem',
        id: item.id,
        class: classNames(
            context.dropTarget === item.id && 'folder-tree--drop-target',
            refusedDrop && 'folder-tree--drop-refused'),
        // An explicit name: otherwise it would include the names of everything inside a folder
        'aria-label': describeItem(item),
        'aria-selected': String(item.id === tree.selected),
        'aria-expanded': isFolder(item) && String(item.expanded),
        tabindex: item.id === context.tabStop ? '0' : '-1',
    },
        row,
        refusedDrop && moveError(refusedDrop.message),
        // A folder's items are a nested list, indented by the list's padding
        isFolder(item) && item.expanded && h('ul', { role: 'group' }, children(item.id, context)));

    // A drop on a folder goes into it; a drop on any other item goes next to it
    const destination = folderFor(tree.items, item.id);
    return on(element, {
        focus: () => dispatch({ type: 'itemFocused', layer, id: item.id }),
        keydown: event => {
            if (event.target !== event.currentTarget) {
                return; // pressed on an item inside this folder, or in the name input
            }
            const key = plainKey(event);
            const move = key === undefined ? undefined : CURSOR_KEYS[key];
            if (move) {
                event.preventDefault();
                dispatch({ type: 'cursorMoved', layer, from: item.id, move });
            } else if (key === 'Enter' || key === ' ') {
                event.preventDefault();
                // Not while the key is held: a folder would open and close over and over
                if (!event.repeat) {
                    dispatch({ type: 'itemActivated', layer, id: item.id });
                }
            }
        },
        dragover: event => dragOver(event, destination, context),
        drop: event => drop(event, destination, context),
    });
}

/** The row where the user types a new item's name: Enter adds the item, Escape or a click elsewhere gives up. */
function nameInput(naming: Naming, { layer, dispatch }: TreeContext): HTMLElement {
    const inputId = nameInputId(layer);
    const errorId = `${inputId}-error`;

    const input = on(h('input', {
        type: 'text',
        id: inputId,
        class: 'folder-tree--input',
        autocomplete: 'off',
        spellcheck: 'false',
        'aria-label': `New ${KIND_LABELS[naming.kind].toLowerCase()} name`,
        'aria-describedby': errorId,
        'aria-invalid': naming.error !== null && 'true',
    }), {
        keydown: event => {
            if (event.isComposing) {
                return; // Enter and Escape confirm or cancel the text an IME is composing, not the name
            }
            if (event.key === 'Enter') {
                event.preventDefault();
                dispatch({ type: 'nameSubmitted', layer, name: (event.currentTarget as HTMLInputElement).value });
            } else if (event.key === 'Escape') {
                event.preventDefault();
                dispatch({ type: 'namingCancelled', layer, restoreFocus: true });
            }
        },
        input: () => dispatch({ type: 'nameEdited', layer }),
        blur: event => {
            // The input in the page; `input` above is the description that patch() made it from
            const inPage = event.currentTarget as HTMLElement;
            if (!document.hasFocus()) {
                return; // switching to another window doesn't cancel
            }
            // Clicking elsewhere cancels, but only once the click is over: taking the input's row away at once
            // would move the rows below it from under the pointer, and the click would miss what was pressed
            afterPress(() => {
                // Not if the input went away meanwhile, or got the focus back (its own "+" button was clicked)
                if (inPage.isConnected && document.activeElement !== inPage) {
                    dispatch({ type: 'namingCancelled', layer, restoreFocus: false });
                }
            });
        },
    });

    // The row's id has the kind in it: an input for another kind is another element, which starts empty
    return h('li', { role: 'none', id: `${inputId}-${naming.kind}-row` },
        h('div', { class: 'folder-tree--row' }, icon(naming.kind), input),
        // In the page from the start, empty, so that screen readers announce the error when it is filled in
        h('div', { id: errorId, class: 'folder-tree--error', 'aria-live': 'polite' }, naming.error));
}

/** Why the folder above it refuses the dragged item */
function moveError(message: string): HTMLElement {
    return h('div', { class: 'folder-tree--error folder-tree--move-error', role: 'status' }, message);
}

function dragOver(event: DragEvent, folder: FolderId, { tree, layer, dispatch }: TreeContext): void {
    if (!tree.drag) {
        return; // something dragged from outside this tree
    }
    event.stopPropagation(); // the folders around this one would each claim the pointer too
    if (!moveProblem(tree.items, tree.drag.item, folder)) {
        event.preventDefault(); // allows the drop
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = 'move';
        }
    }
    dispatch({ type: 'dragMovedOver', layer, folder });
}

function drop(event: DragEvent, folder: FolderId, { tree, layer, dispatch }: TreeContext): void {
    if (!tree.drag || moveProblem(tree.items, tree.drag.item, folder)) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    dispatch({ type: 'dragDropped', layer, folder });
}
