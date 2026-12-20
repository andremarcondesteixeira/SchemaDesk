/**
 * How the state changes when the user uses the entry tabs, at the top of the main panel:
 * selecting a tab, moving between tabs with the keyboard, and closing a tab.
 *
 * `selectEntryTab` is also how an entry gets OPENED, so the files that handle a new tree item
 * (new-tree-item-naming-updates.ts) and a click in a tree (tree-item-updates.ts) call it too.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import { discardUnsavedChangesOfEntry, expandFoldersAroundTreeItem } from '../../domain/tree-items';
import { LAYERS } from '../../domain/layers';
import type { TabNavigationDirection } from '../actions';
import type { ApplicationState, TreeState } from '../application-state';
import { getEntryTabId, NO_ENTRY_OPEN_MESSAGE_ID } from '../focus-request-element-ids';
import { changeTreeState, getTabReachedByNavigation, requestFocusOnElement } from './shared-update-helpers';

/**
 * Selects an entry's tab, opening a tab for the entry first if it has none.
 *
 * The trees follow the selected tab, so that the user always sees where the open entry is:
 *   - the tree that has the entry highlights it, and opens the folders around it;
 *   - the other tree highlights nothing.
 *
 * The keyboard focus is not moved here. Callers decide where it goes.
 *
 * @param entryId the entry to show; `null` selects no tab at all, for when the last tab has closed.
 */
export function selectEntryTab(state: ApplicationState, entryId: string | null): ApplicationState {
    return {
        ...state,
        // A new tab goes at the end of the row. An entry never has two tabs.
        openEntryIds: entryId === null || state.openEntryIds.includes(entryId)
            ? state.openEntryIds
            : [...state.openEntryIds, entryId],
        selectedEntryId: entryId,
        treeByLayer: {
            Schema: highlightEntryIfInTree(state.treeByLayer.Schema, entryId),
            Data: highlightEntryIfInTree(state.treeByLayer.Data, entryId),
        },
    };
}

/**
 * One tree, following the selected tab: if the entry is in this tree, it is highlighted and the folders
 * around it are opened; if it is in the other tree (or there is no entry), this tree highlights nothing.
 */
function highlightEntryIfInTree(treeState: TreeState, entryId: string | null): TreeState {
    const isEntryInThisTree = entryId !== null && treeState.treeItemsById[entryId] !== undefined;
    if (!isEntryInThisTree) {
        return { ...treeState, highlightedTreeItemId: null };
    }
    return {
        ...treeState,
        highlightedTreeItemId: entryId,
        treeItemsById: expandFoldersAroundTreeItem(treeState.treeItemsById, entryId),
    };
}

/**
 * Handles an arrow key, Home or End pressed on an entry's tab: the tab the key leads to is selected,
 * and the keyboard focus follows it.
 *
 * @param fromEntryId the entry whose tab had the keyboard focus when the key was pressed.
 */
export function selectEntryTabReachedByNavigationKey(
    state: ApplicationState,
    fromEntryId: string,
    direction: TabNavigationDirection,
): ApplicationState {
    const entryIdReached = getTabReachedByNavigation(state.openEntryIds, fromEntryId, direction);
    if (entryIdReached === undefined) {
        return state; // the key was pressed on a tab that is no longer open
    }
    return requestFocusOnElement(selectEntryTab(state, entryIdReached), getEntryTabId(entryIdReached));
}

/**
 * Closes an entry's tab, without saving.
 *
 *   - What was not saved is thrown away (see `discardUnsavedChangesOfClosedEntry`).
 *   - If the closed tab was the selected one, a neighbor is selected instead: the tab to its right,
 *     or the tab to its left if it was the last of the row. If another tab was selected, it stays selected.
 *   - The keyboard focus goes to the selected tab, or, when no tab is left, to the "No entry open." message.
 *     Without this, the focus would be lost with the closed tab, and keyboard users would have to start
 *     again from the top of the page.
 */
export function closeEntryTab(state: ApplicationState, closedEntryId: string): ApplicationState {
    const closedTabIndex = state.openEntryIds.indexOf(closedEntryId);
    if (closedTabIndex < 0) {
        return state; // this entry has no tab
    }
    const remainingEntryIds = state.openEntryIds.filter(entryId => entryId !== closedEntryId);
    let nextState: ApplicationState = { ...state, openEntryIds: remainingEntryIds };

    if (state.selectedEntryId === closedEntryId) {
        // After the tab is taken out, the tab that was to its right is at the same position in the row
        const neighborEntryId = remainingEntryIds[closedTabIndex] ?? remainingEntryIds[closedTabIndex - 1] ?? null;
        nextState = selectEntryTab(nextState, neighborEntryId);
    }
    nextState = discardUnsavedChangesOfClosedEntry(nextState, closedEntryId);

    const elementIdToFocus = nextState.selectedEntryId === null
        ? NO_ENTRY_OPEN_MESSAGE_ID
        : getEntryTabId(nextState.selectedEntryId);
    return requestFocusOnElement(nextState, elementIdToFocus);
}

/**
 * Throws away what was not saved in an entry whose tab is closing.
 *
 * WHAT that does to the entry is a rule about tree items, so it is not written here: the domain's
 * `discardUnsavedChangesOfEntry` (src/domain/tree-items.ts) removes an entry that was never saved,
 * and puts a modified one back as it was saved.
 *
 * What is decided here is what the tree shows afterwards, when the entry was removed:
 * it can no longer be the highlighted tree item or the current item.
 */
function discardUnsavedChangesOfClosedEntry(state: ApplicationState, entryId: string): ApplicationState {
    for (const layer of LAYERS) {
        const treeState = state.treeByLayer[layer];
        const entry = treeState.treeItemsById[entryId];
        if (!entry) {
            continue; // the entry is in the other layer's tree
        }
        const treeItemsById = discardUnsavedChangesOfEntry(treeState.treeItemsById, entryId);
        const wasEntryRemoved = treeItemsById[entryId] === undefined;
        if (!wasEntryRemoved) {
            return changeTreeState(state, layer, { treeItemsById });
        }
        return changeTreeState(state, layer, {
            treeItemsById,
            highlightedTreeItemId: treeState.highlightedTreeItemId === entryId ? null : treeState.highlightedTreeItemId,
            // If the removed entry was the current tree item, the folder it was in becomes the current item,
            // so that the next new tree item still goes into that same folder
            currentTreeItemId: treeState.currentTreeItemId === entryId ? entry.parentFolderId : treeState.currentTreeItemId,
        });
    }
    return state;
}
