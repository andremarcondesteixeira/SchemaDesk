/**
 * Everything that can happen on the page, and what each thing does to the state.
 * update() is a pure function: it reads the state and the action, and returns the next state.
 * It never touches the page; the views (views/) turn what the user does into the actions listed here.
 */
import { addButtonId, entryTabId, layerTabId, nameInputId, NO_ENTRY_MESSAGE_ID } from './page-element-ids';
import { LAYER_INFO, LAYERS, type ItemKind, type Layer } from '../domain/item-kinds';
import type { AppState, TreeState } from './application-state';
import {
    folderFor, getItem, isFolder, moveProblem, nameError, nameTakenMessage, visibleItems, withExpanded, withItem,
    withItemRevealed, withoutItem, type FolderId, type Item,
} from '../domain/item-tree';

/** Where the arrow keys, Home and End take the selection in a row of tabs */
export type TabMove = 'next' | 'previous' | 'first' | 'last';

/** Where the keys take the cursor in a tree. in: open the folder, or enter it. out: close the folder, or leave it. */
export type CursorMove = TabMove | 'in' | 'out';

export type Action =
    // The layer tabs of the navigation panel
    | { type: 'layerSelected'; layer: Layer }
    | { type: 'layerTabMoved'; move: TabMove }
    // Naming a new item, from a "+" button to Enter or Escape
    | { type: 'namingStarted'; layer: Layer; kind: ItemKind }
    | { type: 'nameEdited'; layer: Layer }
    | { type: 'nameSubmitted'; layer: Layer; name: string }
    | { type: 'namingCancelled'; layer: Layer; restoreFocus: boolean }
    // A tree's items
    | { type: 'itemFocused'; layer: Layer; id: string }
    | { type: 'itemActivated'; layer: Layer; id: string }
    | { type: 'cursorMoved'; layer: Layer; from: string; move: CursorMove }
    | { type: 'emptySpaceClicked'; layer: Layer }
    // Dragging an item to another folder of its tree
    | { type: 'dragStarted'; layer: Layer; id: string }
    | { type: 'dragMovedOver'; layer: Layer; folder: FolderId }
    | { type: 'dragLeftTree'; layer: Layer }
    | { type: 'dragOpenedFolder'; layer: Layer; id: string }
    | { type: 'dragDropped'; layer: Layer; folder: FolderId }
    | { type: 'dragEnded'; layer: Layer; insideTree: boolean }
    // The entry tabs of the main panel
    | { type: 'tabSelected'; id: string }
    | { type: 'tabMoved'; from: string; move: TabMove }
    | { type: 'tabClosed'; id: string }
    // The resize handle between the panels
    | { type: 'panelsMeasured'; navigation: number; available: number }
    | { type: 'resizeStarted'; pointerX: number }
    | { type: 'resizeDragged'; pointerX: number }
    | { type: 'resizeEnded' }
    | { type: 'resizeKeyPressed'; to: ResizeStep };

/** What the keys do to the navigation panel's width on the resize handle */
export type ResizeStep = 'narrower' | 'wider' | 'narrowest' | 'widest';

export type Dispatch = (action: Action) => void;

/** Neither panel can be made narrower than this, in pixels. The stylesheet enforces it too (tab-panel.css). */
export const MIN_PANEL_WIDTH = 160;

/** How much an arrow key resizes the navigation panel, in pixels */
export const RESIZE_KEY_STEP = 16;

export function update(state: AppState, action: Action): AppState {
    // A refused drop's explanation stays on screen until the user does something else
    return handle(action.type.startsWith('drag') ? state : withoutRefusedDrops(state), action);
}

function handle(state: AppState, action: Action): AppState {
    switch (action.type) {
        case 'layerSelected':
            return { ...state, layer: action.layer };

        case 'layerTabMoved': {
            const layer = tabAfter(LAYERS, state.layer, action.move) ?? state.layer;
            return withFocus({ ...state, layer }, layerTabId(layer));
        }

        case 'namingStarted': {
            if (!LAYER_INFO[action.layer].kinds.includes(action.kind)) {
                throw new Error(`The ${action.layer} tree cannot contain items of kind "${action.kind}".`);
            }
            const tree = state.trees[action.layer];
            const folder = folderFor(tree.items, tree.cursor);
            const named = withTree(state, action.layer, {
                items: withExpanded(tree.items, folder, true), // the name input is shown inside the folder
                naming: { kind: action.kind, folder, error: null },
            });
            return withFocus(named, nameInputId(action.layer));
        }

        case 'nameEdited': {
            const naming = state.trees[action.layer].naming;
            return naming?.error ? withTree(state, action.layer, { naming: { ...naming, error: null } }) : state;
        }

        case 'nameSubmitted': {
            const tree = state.trees[action.layer];
            const naming = tree.naming;
            if (!naming) {
                return state;
            }
            const name = action.name.trim();
            const error = nameError(tree.items, naming.folder, name);
            if (error) {
                return withTree(state, action.layer, { naming: { ...naming, error } });
            }
            const id = `item-${state.nextItemNumber}`;
            const item: Item = naming.kind === 'folder'
                ? { id, name, parent: naming.folder, kind: 'folder', expanded: false }
                : { id, name, parent: naming.folder, kind: naming.kind, saveState: 'new' };
            const added = withTree({ ...state, nextItemNumber: state.nextItemNumber + 1 }, action.layer, {
                items: withItem(tree.items, item),
                naming: null,
            });
            // Back to the button, so that the next item can be added right away, into the same folder.
            // A new entry opens at once, so that the user can start editing it; a folder has nothing to edit.
            const focused = withFocus(added, addButtonId(action.layer, naming.kind));
            return isFolder(item) ? focused : withEntrySelected(focused, id);
        }

        case 'namingCancelled': {
            const naming = state.trees[action.layer].naming;
            if (!naming) {
                return state;
            }
            const cancelled = withTree(state, action.layer, { naming: null });
            return action.restoreFocus ? withFocus(cancelled, addButtonId(action.layer, naming.kind)) : cancelled;
        }

        case 'itemFocused':
            return state.trees[action.layer].cursor === action.id
                ? state
                : withTree(state, action.layer, { cursor: action.id });

        case 'itemActivated': {
            // A click, Enter or Space: highlights the item, then toggles a folder or opens any other item
            const tree = state.trees[action.layer];
            const item = getItem(tree.items, action.id);
            const activated = withFocus(withTree(state, action.layer, {
                items: isFolder(item) ? withExpanded(tree.items, item.id, !item.expanded) : tree.items,
                selected: item.id,
                cursor: item.id,
            }), item.id);
            return isFolder(item) ? activated : withEntrySelected(activated, item.id);
        }

        case 'cursorMoved':
            return withCursorMoved(state, action.layer, action.from, action.move);

        case 'emptySpaceClicked':
            // New items go to the top of the tree again
            return withTree(state, action.layer, { cursor: null, selected: null });

        case 'dragStarted':
            return withTree(state, action.layer, { drag: { item: action.id, over: undefined }, refusedDrop: null });

        case 'dragMovedOver': {
            const tree = state.trees[action.layer];
            if (!tree.drag || tree.drag.over === action.folder) {
                return state; // the browser repeats the event while the pointer rests
            }
            const clash = moveProblem(tree.items, tree.drag.item, action.folder) === 'name-taken';
            const message = nameTakenMessage(getItem(tree.items, tree.drag.item).name);
            return withTree(state, action.layer, {
                drag: { ...tree.drag, over: action.folder },
                refusedDrop: clash ? { folder: action.folder, message } : null,
            });
        }

        case 'dragLeftTree': {
            const drag = state.trees[action.layer].drag;
            return drag && drag.over !== undefined
                ? withTree(state, action.layer, { drag: { ...drag, over: undefined } })
                : state;
        }

        case 'dragOpenedFolder': {
            // The pointer rested on a closed folder: it opens, so that the folders inside it can be reached
            const tree = state.trees[action.layer];
            return tree.drag?.over === action.id
                ? withTree(state, action.layer, { items: withExpanded(tree.items, action.id, true) })
                : state;
        }

        case 'dragDropped': {
            const tree = state.trees[action.layer];
            if (!tree.drag || moveProblem(tree.items, tree.drag.item, action.folder)) {
                return state;
            }
            const moved = { ...getItem(tree.items, tree.drag.item), parent: action.folder };
            const dropped = withTree(state, action.layer, {
                items: withExpanded(withItem(tree.items, moved), action.folder, true), // open, so the item can be seen
                cursor: moved.id,
                drag: null,
                refusedDrop: null,
            });
            return withFocus(dropped, moved.id);
        }

        case 'dragEnded': {
            const tree = state.trees[action.layer];
            if (!tree.drag) {
                return state; // already over: the item was dropped
            }
            // Released on a folder that refuses the item: the explanation stays. Released outside the tree: it goes.
            return withTree(state, action.layer, {
                drag: null,
                refusedDrop: action.insideTree ? tree.refusedDrop : null,
            });
        }

        case 'tabSelected':
            return withEntrySelected(state, action.id);

        case 'tabMoved': {
            const id = tabAfter(state.openEntries, action.from, action.move);
            return id === undefined ? state : withFocus(withEntrySelected(state, id), entryTabId(id));
        }

        case 'tabClosed':
            return withTabClosed(state, action.id);

        case 'panelsMeasured': {
            const { navigation, available } = action;
            return state.panels?.navigation === navigation && state.panels.available === available
                ? state
                : { ...state, panels: { navigation, available } };
        }

        case 'resizeStarted':
            return state.panels
                ? { ...state, resizing: { pointerX: action.pointerX, width: state.panels.navigation } }
                : state;

        case 'resizeDragged':
            return state.resizing
                ? withNavigationWidth(state, state.resizing.width + action.pointerX - state.resizing.pointerX)
                : state;

        case 'resizeEnded':
            return state.resizing ? { ...state, resizing: null } : state;

        case 'resizeKeyPressed': {
            if (!state.panels) {
                return state;
            }
            // From the width the panel really has, which a narrow window may have made less than was asked for
            const width = {
                narrower: state.panels.navigation - RESIZE_KEY_STEP,
                wider: state.panels.navigation + RESIZE_KEY_STEP,
                narrowest: 0,
                widest: Infinity,
            }[action.to];
            return withNavigationWidth(state, width);
        }
    }
}

// ----- Helpers: each returns a new state, and leaves the one it was given as it was -----

function withTree(state: AppState, layer: Layer, change: Partial<TreeState>): AppState {
    return { ...state, trees: { ...state.trees, [layer]: { ...state.trees[layer], ...change } } };
}

function withFocus(state: AppState, elementId: string): AppState {
    return { ...state, focus: { elementId } };
}

/** Gives the navigation panel the width asked for, or the nearest that leaves both panels their minimum. */
function withNavigationWidth(state: AppState, width: number): AppState {
    if (!state.panels) {
        return state;
    }
    const widest = state.panels.available - MIN_PANEL_WIDTH;
    return { ...state, navigationWidth: Math.max(MIN_PANEL_WIDTH, Math.min(width, widest)) };
}

function withoutRefusedDrops(state: AppState): AppState {
    return LAYERS.reduce(
        (cleared, layer) => cleared.trees[layer].refusedDrop ? withTree(cleared, layer, { refusedDrop: null }) : cleared,
        state,
    );
}

/** The tab the key leads to. A row of tabs wraps around: after the last comes the first. */
function tabAfter<Tab>(tabs: readonly Tab[], current: Tab, move: TabMove): Tab | undefined {
    const index = tabs.indexOf(current);
    const last = tabs.length - 1;
    if (index < 0) {
        return undefined;
    }
    const target = {
        next: index === last ? 0 : index + 1,
        previous: index === 0 ? last : index - 1,
        first: 0,
        last,
    }[move];
    return tabs[target];
}

/**
 * Selects the entry's tab, giving it one if it has none. The trees highlight the selected tab's entry:
 * the entry's own tree opens the folders around it, and the other tree highlights nothing.
 * Null selects no tab, for when the last one closes.
 */
function withEntrySelected(state: AppState, id: string | null): AppState {
    const highlighted = (tree: TreeState): TreeState => id !== null && tree.items[id]
        ? { ...tree, selected: id, items: withItemRevealed(tree.items, id) }
        : { ...tree, selected: null };
    return {
        ...state,
        openEntries: id === null || state.openEntries.includes(id) ? state.openEntries : [...state.openEntries, id],
        selectedEntry: id,
        trees: { Schema: highlighted(state.trees.Schema), Data: highlighted(state.trees.Data) },
    };
}

/**
 * Closes the tab without saving. If it was selected, its neighbor is selected instead:
 * the one to its right, or to its left if it was the last. The focus goes to the selected tab.
 */
function withTabClosed(state: AppState, id: string): AppState {
    const index = state.openEntries.indexOf(id);
    if (index < 0) {
        return state;
    }
    const remaining = state.openEntries.filter(open => open !== id);
    let closed: AppState = { ...state, openEntries: remaining };
    if (state.selectedEntry === id) {
        closed = withEntrySelected(closed, remaining[index] ?? remaining[index - 1] ?? null);
    }
    closed = withChangesDiscarded(closed, id);
    return withFocus(closed, closed.selectedEntry === null ? NO_ENTRY_MESSAGE_ID : entryTabId(closed.selectedEntry));
}

/** Throws away what isn't saved: an entry that was never saved goes away; a modified one is as it was last saved. */
function withChangesDiscarded(state: AppState, id: string): AppState {
    for (const layer of LAYERS) {
        const tree = state.trees[layer];
        const entry = tree.items[id];
        if (!entry || isFolder(entry)) {
            continue;
        }
        if (entry.saveState !== 'new') {
            return withTree(state, layer, { items: withItem(tree.items, { ...entry, saveState: 'saved' }) });
        }
        return withTree(state, layer, {
            items: withoutItem(tree.items, id),
            selected: tree.selected === id ? null : tree.selected,
            // New items keep going into the folder the entry was in
            cursor: tree.cursor === id ? entry.parent : tree.cursor,
        });
    }
    return state;
}

function withCursorMoved(state: AppState, layer: Layer, from: string, move: CursorMove): AppState {
    const tree = state.trees[layer];
    const visible = visibleItems(tree.items);
    const index = visible.findIndex(item => item.id === from);
    const item = visible[index];
    if (!item) {
        return state;
    }
    const goTo = (target: Item | undefined) =>
        target ? withFocus(withTree(state, layer, { cursor: target.id }), target.id) : state;
    const expand = (expanded: boolean) =>
        withTree(state, layer, { items: withExpanded(tree.items, item.id, expanded) });
    const below = visible[index + 1];

    switch (move) {
        case 'next': return goTo(below);
        case 'previous': return goTo(visible[index - 1]);
        case 'first': return goTo(visible[0]);
        case 'last': return goTo(visible.at(-1));
        case 'in':
            // A closed folder opens; an open one sends the cursor to its first item
            if (!isFolder(item)) {
                return state;
            }
            return item.expanded ? goTo(below?.parent === item.id ? below : undefined) : expand(true);
        case 'out':
            // An open folder closes; anything else sends the cursor to the folder it is in
            if (isFolder(item) && item.expanded) {
                return expand(false);
            }
            return goTo(item.parent === null ? undefined : tree.items[item.parent]);
    }
}
