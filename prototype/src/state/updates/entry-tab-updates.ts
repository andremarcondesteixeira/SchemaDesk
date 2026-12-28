/**
 * How the state changes when the user uses the entry tabs, at the top of the main panel:
 * selecting a tab, moving between tabs with the keyboard, and closing a tab.
 *
 * `showEntryInSelectedTab` is also how an entry gets OPENED, so the files that handle a new tree item
 * (new-tree-item-naming-updates.ts) and a click in a tree (tree-item-updates.ts) call it too.
 *
 * WHERE THE TABS ARE: in the state of each tree, under the id of their entry (`TreeState.entryTabsByEntryId`).
 * Nothing else says which entries are open or which tab is selected (see src/state/entry-tabs.ts). The row of
 * tabs holds the tabs of both trees, and is asked of `getEntryTabsInRow` (state-selectors.ts).
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import {
    getEntryById, removeTreeItemAndItsContents,
    type EntryIdOfAnyTree, type FolderIdOfAnyTree, type TreeEntry,
} from '../../domain/tree-items';
import type { TabNavigationDirection } from '../actions';
import type { ApplicationState } from '../application-state';
import { closeTabOfEntry, selectTabOfEntry, type EntrySaveState } from '../entry-tabs';
import { getEntryTabId, NO_ENTRY_OPEN_MESSAGE_ID } from '../focus-request-element-ids';
import { getEntryTabsInRow, getNextTabSelectionNumber, getSelectedEntryTab, type EntryTabInRow } from '../state-selectors';
import { DATA_TREE, SCHEMA_TREE, type TreeOfLayer } from '../trees-of-layers';
import { announce } from './announcements';
import { expandFoldersAroundTreeItem } from './folder-expansions';
import { requestFocusOnElement } from './focus-requests';

/**
 * Handles a click on the tab of an open entry: the tab becomes the selected one.
 * The keyboard focus is not moved: the browser has already put it on the tab that was clicked.
 */
export function selectEntryTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
): ApplicationState {
    if (!tree.getTreeState(state).entryTabsByEntryId.has(entryId)) {
        return state; // the click was on a tab that is no longer open
    }
    return showEntryInSelectedTab(state, tree, entryId);
}

/**
 * Shows an entry of a tree in the main panel: its tab becomes the selected one, and is opened first if the entry
 * has none. A new tab goes at the end of the row. An entry never has two tabs.
 *
 * The entry is one that the tree had already, so a tab opened for it says that it was saved: an entry without
 * a tab is never a draft (see `EntrySaveState`). A new entry is opened by `showNewEntryInSelectedTab` instead.
 *
 * The trees follow the selected tab (see `makeTreesFollowSelectedTab`).
 * The keyboard focus is not moved here. Callers decide where it goes.
 */
export function showEntryInSelectedTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
): ApplicationState {
    return selectTabOfEntryInTree(state, tree, entryId, 'saved');
}

/**
 * Shows an entry that the user has just created in the main panel, in a tab of its own at the end of the row,
 * which becomes the selected one. The entry is a draft until it is saved: its tab says so.
 */
export function showNewEntryInSelectedTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
): ApplicationState {
    return selectTabOfEntryInTree(state, tree, entryId, 'draft');
}

/**
 * Selects the tab of an entry of a tree, opening it first if the entry has none, and makes the trees follow it.
 *
 * @param entrySaveStateIfOpened whether the entry was ever saved, for a tab that is opened now.
 */
function selectTabOfEntryInTree<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
    entrySaveStateIfOpened: EntrySaveState,
): ApplicationState {
    const selectionNumber = getNextTabSelectionNumber(state.schemaTreeState, state.dataTreeState);
    const entryTabsByEntryId =
        selectTabOfEntry(tree.getTreeState(state).entryTabsByEntryId, entryId, selectionNumber, entrySaveStateIfOpened);
    return makeTreesFollowSelectedTab(tree.changeTreeState(state, { entryTabsByEntryId }));
}

/**
 * Makes the trees follow the selected tab, so that the user always sees where the open entry is:
 *
 *   - the tree that has the entry of the selected tab highlights it, and expands the folders around it;
 *   - the other tree highlights nothing;
 *   - when no tab is open, neither tree highlights anything.
 */
function makeTreesFollowSelectedTab(state: ApplicationState): ApplicationState {
    const selectedEntryTab = getSelectedEntryTab(state.schemaTreeState, state.dataTreeState);
    // Written out once per tree: each is given the entry of the selected tab only when the tab is of its layer
    const stateWithSchemaTreeFollowing =
        makeTreeFollowSelectedTab(state, SCHEMA_TREE, selectedEntryTab?.layer === 'Schema' ? selectedEntryTab.entry.id : null);
    return makeTreeFollowSelectedTab(
        stateWithSchemaTreeFollowing, DATA_TREE, selectedEntryTab?.layer === 'Data' ? selectedEntryTab.entry.id : null);
}

/**
 * Makes one tree follow the selected tab: see `makeTreesFollowSelectedTab`.
 *
 * @param idOfEntryOfSelectedTab the entry of the selected tab when it is in this tree; `null` when it is not.
 */
function makeTreeFollowSelectedTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    idOfEntryOfSelectedTab: EntryOfTree['id'] | null,
): ApplicationState {
    if (idOfEntryOfSelectedTab === null) {
        return tree.changeTreeState(state, { highlightedTreeItemId: null });
    }
    return expandFoldersAroundTreeItem(
        tree.changeTreeState(state, { highlightedTreeItemId: idOfEntryOfSelectedTab }), tree, idOfEntryOfSelectedTab);
}

/** Shows the entry of a tab of the row in the main panel. The tab says which tree the entry is in. */
function showEntryOfTabInRow(state: ApplicationState, entryTab: EntryTabInRow): ApplicationState {
    return entryTab.layer === 'Schema'
        ? showEntryInSelectedTab(state, SCHEMA_TREE, entryTab.entry.id)
        : showEntryInSelectedTab(state, DATA_TREE, entryTab.entry.id);
}

/**
 * Handles an arrow key, Home or End pressed on an entry's tab: the tab the key leads to is selected,
 * and the keyboard focus follows it. The tab it leads to may be of the other layer: the row holds the
 * tabs of both.
 *
 * The row of entry tabs wraps around: 'next' on the last tab leads to the first, 'previous' on the first
 * to the last. (The row of layer tabs does the same, in layer-tab-updates.ts. The two are written out
 * separately on purpose: they are two rows of two different things, and each is free to change.)
 *
 * @param fromEntryId the entry whose tab had the keyboard focus when the key was pressed.
 */
export function selectEntryTabReachedByNavigationKey(
    state: ApplicationState,
    fromEntryId: EntryIdOfAnyTree,
    direction: TabNavigationDirection,
): ApplicationState {
    const entryTabsInRow = getEntryTabsInRow(state.schemaTreeState, state.dataTreeState);
    const indexOfTabWithFocus = entryTabsInRow.findIndex(entryTab => entryTab.entry.id === fromEntryId);
    const indexOfLastTab = entryTabsInRow.length - 1;
    const indexReachedByDirection: Readonly<Record<TabNavigationDirection, number>> = {
        next: indexOfTabWithFocus === indexOfLastTab ? 0 : indexOfTabWithFocus + 1,
        previous: indexOfTabWithFocus === 0 ? indexOfLastTab : indexOfTabWithFocus - 1,
        first: 0,
        last: indexOfLastTab,
    };
    const entryTabReached = indexOfTabWithFocus < 0 ? undefined : entryTabsInRow[indexReachedByDirection[direction]];
    if (!entryTabReached) {
        return state; // the key was pressed on a tab that is no longer open
    }
    return requestFocusOnElement(showEntryOfTabInRow(state, entryTabReached), getEntryTabId(entryTabReached.entry.id));
}

/**
 * Closes an entry's tab, without saving.
 *
 *   - A draft, an entry that was never saved, is thrown away (see `discardDraftOfClosedTab`).
 *   - If the closed tab was the selected one, a neighbor is selected instead: the tab to its right,
 *     or the tab to its left if it was the last of the row. If another tab was selected, it stays selected.
 *   - The keyboard focus goes to the selected tab, or, when no tab is left, to the "No entry open." message.
 *     Without this, the focus would be lost with the closed tab, and keyboard users would have to start
 *     again from the top of the page.
 */
export function closeEntryTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    closedEntryId: EntryOfTree['id'],
): ApplicationState {
    const entryTabsInRow = getEntryTabsInRow(state.schemaTreeState, state.dataTreeState);
    const indexOfClosedTab = entryTabsInRow.findIndex(entryTab => entryTab.entry.id === closedEntryId);
    const closedEntryTab = entryTabsInRow[indexOfClosedTab];
    if (!closedEntryTab) {
        return state; // this entry has no tab
    }
    const stateWithTabClosed = tree.changeTreeState(state, {
        entryTabsByEntryId: closeTabOfEntry(tree.getTreeState(state).entryTabsByEntryId, closedEntryId),
    });

    // Once the tab is taken out of the row, the tab that was to its right is at the same position
    const remainingEntryTabs = entryTabsInRow.filter(entryTab => entryTab !== closedEntryTab);
    const neighborEntryTab = remainingEntryTabs[indexOfClosedTab] ?? remainingEntryTabs[indexOfClosedTab - 1];

    const stateWithTabSelected = closedEntryTab.tabSelection === 'selected'
        ? selectNeighborOfClosedTab(stateWithTabClosed, neighborEntryTab)
        : stateWithTabClosed; // another tab was the selected one: it stays selected
    const stateWithoutDraft = closedEntryTab.tab.entrySaveState === 'draft'
        ? discardDraftOfClosedTab(stateWithTabSelected, tree, closedEntryId)
        : stateWithTabSelected;

    const selectedEntryTab = getSelectedEntryTab(stateWithoutDraft.schemaTreeState, stateWithoutDraft.dataTreeState);
    return requestFocusOnElement(
        stateWithoutDraft,
        selectedEntryTab ? getEntryTabId(selectedEntryTab.entry.id) : NO_ENTRY_OPEN_MESSAGE_ID,
    );
}

/**
 * Selects the tab next to the selected tab that has just closed, so that a tab is selected while any is open.
 *
 * @param neighborEntryTab the tab next to the closed one, or `undefined` when the closed tab was the only one.
 *                         No tab is left then, and the trees highlight nothing any more.
 */
function selectNeighborOfClosedTab(stateWithTabClosed: ApplicationState, neighborEntryTab: EntryTabInRow | undefined): ApplicationState {
    return neighborEntryTab !== undefined
        ? showEntryOfTabInRow(stateWithTabClosed, neighborEntryTab)
        : makeTreesFollowSelectedTab(stateWithTabClosed);
}

/**
 * Throws away a draft whose tab has just closed: an entry that was never saved exists nowhere but in its
 * tab, so it goes away with it, and is removed from its tree.
 *
 * What is decided here is what the page does afterwards:
 *   - the entry can no longer be the current tree item or the cut item of its tree;
 *   - assistive technology is told that the entry is gone. A sighted user sees its row disappear.
 *
 * (The entry is not the HIGHLIGHTED tree item of its tree at this point, so the highlight needs no care here.
 * An entry is only ever highlighted while its tab is the selected one, and `closeEntryTab` has already
 * selected another tab, or none, which moved the highlight: see `makeTreesFollowSelectedTab`.)
 */
function discardDraftOfClosedTab<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    entryId: EntryOfTree['id'],
): ApplicationState {
    const treeState = tree.getTreeState(state);
    const entry = getEntryById(treeState.tree, entryId);
    const stateWithoutEntry = tree.changeTreeState(state, {
        tree: removeTreeItemAndItsContents(treeState.tree, entryId),
        // If the removed entry was the current tree item, the folder it was in becomes the current item,
        // so that the next new tree item still goes into that same folder
        currentTreeItemId: treeState.currentTreeItemId === entryId ? entry.parentFolderId : treeState.currentTreeItemId,
        cutTreeItemId: treeState.cutTreeItemId === entryId ? null : treeState.cutTreeItemId,
    });
    return announce(stateWithoutEntry, `"${entry.name}" was never saved, and is gone.`);
}
