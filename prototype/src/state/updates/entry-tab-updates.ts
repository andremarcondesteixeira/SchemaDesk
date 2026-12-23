/**
 * How the state changes when the user uses the entry tabs, at the top of the main panel:
 * selecting a tab, moving between tabs with the keyboard, and closing a tab.
 *
 * `showEntryInSelectedTab` is also how an entry gets OPENED, so the files that handle a new tree item
 * (new-tree-item-naming-updates.ts) and a click in a tree (tree-item-updates.ts) call it too.
 *
 * WHERE THE TABS ARE: in the trees. An entry that is open carries its tab, and nothing else says which
 * entries are open or which tab is selected (see src/domain/entry-tabs.ts). So every function here
 * changes a tree, and asks `getOpenEntries` (state-selectors.ts) for the row of tabs that the trees make.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import { closeTabOfEntry, selectTabOfEntry } from '../../domain/entry-tabs';
import {
    discardUnsavedChangesOfEntry, expandFoldersAroundTreeItem, getEntryById, type EntryId,
} from '../../domain/tree-items';
import { LAYERS, type Layer } from '../../domain/layers';
import type { TabNavigationDirection } from '../actions';
import type { ApplicationState } from '../application-state';
import { getEntryTabId, NO_ENTRY_OPEN_MESSAGE_ID } from '../focus-request-element-ids';
import { getNextTabSelectionNumber, getOpenEntries, getOpenEntryOfSelectedTab, type OpenEntry } from '../state-selectors';
import { announce } from './announcements';
import { requestFocusOnElement } from './focus-requests';
import { changeTreeState } from './tree-state-changes';

/**
 * Handles a click on the tab of an open entry: the tab becomes the selected one.
 * The keyboard focus is not moved: the browser has already put it on the tab that was clicked.
 */
export function selectEntryTab(state: ApplicationState, entryId: EntryId): ApplicationState {
    const openEntry = getOpenEntries(state.treeByLayer).find(openEntryInRow => openEntryInRow.entry.id === entryId);
    if (!openEntry) {
        return state; // the click was on a tab that is no longer open
    }
    return showEntryInSelectedTab(state, openEntry.layer, entryId);
}

/**
 * Shows an entry in the main panel: its tab becomes the selected one, and is opened first if the entry
 * has none. A new tab goes at the end of the row. An entry never has two tabs.
 *
 * The trees follow the selected tab (see `makeTreesFollowSelectedTab`).
 * The keyboard focus is not moved here. Callers decide where it goes.
 *
 * @param layer the layer whose tree has the entry.
 */
export function showEntryInSelectedTab(state: ApplicationState, layer: Layer, entryId: EntryId): ApplicationState {
    const treeItemsById =
        selectTabOfEntry(state.treeByLayer[layer].treeItemsById, entryId, getNextTabSelectionNumber(state.treeByLayer));
    return makeTreesFollowSelectedTab(changeTreeState(state, layer, { treeItemsById }));
}

/**
 * Makes the trees follow the selected tab, so that the user always sees where the open entry is:
 *
 *   - the tree that has the entry of the selected tab highlights it, and expands the folders around it;
 *   - the other tree highlights nothing;
 *   - when no tab is open, neither tree highlights anything.
 */
function makeTreesFollowSelectedTab(state: ApplicationState): ApplicationState {
    const openEntryOfSelectedTab = getOpenEntryOfSelectedTab(state.treeByLayer);

    return LAYERS.reduce((stateSoFar, layer) => {
        if (openEntryOfSelectedTab?.layer !== layer) {
            return changeTreeState(stateSoFar, layer, { highlightedTreeItemId: null });
        }
        const entryId = openEntryOfSelectedTab.entry.id;
        return changeTreeState(stateSoFar, layer, {
            highlightedTreeItemId: entryId,
            treeItemsById: expandFoldersAroundTreeItem(stateSoFar.treeByLayer[layer].treeItemsById, entryId),
        });
    }, state);
}

/**
 * Handles an arrow key, Home or End pressed on an entry's tab: the tab the key leads to is selected,
 * and the keyboard focus follows it.
 *
 * The row of entry tabs wraps around: 'next' on the last tab leads to the first, 'previous' on the first
 * to the last. (The row of layer tabs does the same, in layer-tab-updates.ts. The two are written out
 * separately on purpose: they are two rows of two different things, and each is free to change.)
 *
 * @param fromEntryId the entry whose tab had the keyboard focus when the key was pressed.
 */
export function selectEntryTabReachedByNavigationKey(
    state: ApplicationState,
    fromEntryId: EntryId,
    direction: TabNavigationDirection,
): ApplicationState {
    const openEntries = getOpenEntries(state.treeByLayer);
    const indexOfTabWithFocus = openEntries.findIndex(openEntry => openEntry.entry.id === fromEntryId);
    const indexOfLastTab = openEntries.length - 1;
    const indexReachedByDirection: Readonly<Record<TabNavigationDirection, number>> = {
        next: indexOfTabWithFocus === indexOfLastTab ? 0 : indexOfTabWithFocus + 1,
        previous: indexOfTabWithFocus === 0 ? indexOfLastTab : indexOfTabWithFocus - 1,
        first: 0,
        last: indexOfLastTab,
    };
    const openEntryReached = indexOfTabWithFocus < 0 ? undefined : openEntries[indexReachedByDirection[direction]];
    if (!openEntryReached) {
        return state; // the key was pressed on a tab that is no longer open
    }
    const stateWithTabSelected = showEntryInSelectedTab(state, openEntryReached.layer, openEntryReached.entry.id);
    return requestFocusOnElement(stateWithTabSelected, getEntryTabId(openEntryReached.entry.id));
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
export function closeEntryTab(state: ApplicationState, closedEntryId: EntryId): ApplicationState {
    const openEntries = getOpenEntries(state.treeByLayer);
    const indexOfClosedTab = openEntries.findIndex(openEntry => openEntry.entry.id === closedEntryId);
    const closedOpenEntry = openEntries[indexOfClosedTab];
    if (!closedOpenEntry) {
        return state; // this entry has no tab
    }
    const layerOfClosedEntry = closedOpenEntry.layer;
    const stateWithTabClosed = changeTreeState(state, layerOfClosedEntry, {
        treeItemsById: closeTabOfEntry(state.treeByLayer[layerOfClosedEntry].treeItemsById, closedEntryId),
    });

    // Once the tab is taken out of the row, the tab that was to its right is at the same position
    const remainingOpenEntries = openEntries.filter(openEntry => openEntry !== closedOpenEntry);
    const neighborOpenEntry = remainingOpenEntries[indexOfClosedTab] ?? remainingOpenEntries[indexOfClosedTab - 1];

    const stateWithTabSelected = closedOpenEntry.tabSelection === 'selected'
        ? selectNeighborOfClosedTab(stateWithTabClosed, neighborOpenEntry)
        : stateWithTabClosed; // another tab was the selected one: it stays selected
    const stateWithoutUnsavedChanges =
        discardUnsavedChangesOfClosedEntry(stateWithTabSelected, layerOfClosedEntry, closedEntryId);

    const openEntryOfSelectedTab = getOpenEntryOfSelectedTab(stateWithoutUnsavedChanges.treeByLayer);
    return requestFocusOnElement(
        stateWithoutUnsavedChanges,
        openEntryOfSelectedTab ? getEntryTabId(openEntryOfSelectedTab.entry.id) : NO_ENTRY_OPEN_MESSAGE_ID,
    );
}

/**
 * Selects the tab next to the selected tab that has just closed, so that a tab is selected while any is open.
 *
 * @param neighborOpenEntry the open entry of the tab next to the closed one, or `undefined` when the closed
 *                          tab was the only one. No tab is left then, and the trees highlight nothing any more.
 */
function selectNeighborOfClosedTab(stateWithTabClosed: ApplicationState, neighborOpenEntry: OpenEntry | undefined): ApplicationState {
    return neighborOpenEntry !== undefined
        ? showEntryInSelectedTab(stateWithTabClosed, neighborOpenEntry.layer, neighborOpenEntry.entry.id)
        : makeTreesFollowSelectedTab(stateWithTabClosed);
}

/**
 * Throws away what was not saved in an entry whose tab has just closed.
 *
 * WHAT that does to the entry is a rule about tree items, so it is not written here: the domain's
 * `discardUnsavedChangesOfEntry` (src/domain/tree-items.ts) removes an entry that was never saved,
 * and puts a modified one back as it was saved. It says which of the two it did, so this function
 * does not look in the tree to find out.
 *
 * What is decided here is what the page does afterwards, when the entry was removed:
 *   - the entry can no longer be the current tree item or the cut item of its tree;
 *   - assistive technology is told that the entry is gone. A sighted user sees its row disappear.
 *
 * (The entry is not the HIGHLIGHTED tree item of its tree at this point, so the highlight needs no care here.
 * An entry is only ever highlighted while its tab is the selected one, and `closeEntryTab` has already
 * selected another tab, or none, which moved the highlight: see `makeTreesFollowSelectedTab`.)
 */
function discardUnsavedChangesOfClosedEntry(state: ApplicationState, layer: Layer, entryId: EntryId): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const entry = getEntryById(treeState.treeItemsById, entryId);
    const { treeItemsById, entryAfterwards } = discardUnsavedChangesOfEntry(treeState.treeItemsById, entryId);

    if (entryAfterwards === 'still-in-tree') {
        return changeTreeState(state, layer, { treeItemsById });
    }
    const stateWithoutEntry = changeTreeState(state, layer, {
        treeItemsById,
        // If the removed entry was the current tree item, the folder it was in becomes the current item,
        // so that the next new tree item still goes into that same folder
        currentTreeItemId: treeState.currentTreeItemId === entryId ? entry.parentFolderId : treeState.currentTreeItemId,
        cutTreeItemId: treeState.cutTreeItemId === entryId ? null : treeState.cutTreeItemId,
    });
    return announce(stateWithoutEntry, `"${entry.name}" was never saved, and is gone.`);
}
