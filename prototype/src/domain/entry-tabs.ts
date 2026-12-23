/**
 * The tabs of the entries of one tree: which entries are open, and how a tab is opened, selected and closed.
 *
 * WHERE THE TABS ARE STORED
 *
 * In the tree, and nowhere else: an entry that is open in the main panel carries its tab (`Entry.tab`,
 * in tree-items.ts). There is no list of open tabs beside the trees, and no "selected tab" beside them
 * either, so there is nothing that could disagree with the trees: a tab can't be open for an entry that
 * is gone, and a tab can't be selected without being open.
 *
 * Everything about the tabs is worked out from the two numbers of each tab (see `EntryTab`):
 *
 *   - the ORDER of the tabs is the order of their `openingNumber`;
 *   - the SELECTED tab is the one with the highest `selectionNumber`.
 *
 * The main panel shows the tabs of both trees in one row, so the numbers are drawn from one count for
 * both trees. This file handles one tree at a time, like the rest of the domain: the functions that draw
 * a number are given it by their caller (see `getNextTabNumber` in src/state/state-selectors.ts).
 *
 * Every function here is pure: none changes the tree it is given, and none touches the page.
 */
import {
    addOrReplaceTreeItem, getEntryById, isEntry, NO_TAB, type Entry, type EntryId, type EntryTab, type TreeItemsById,
} from './tree-items';

/** An entry that is open in the main panel: it has a tab. */
export type EntryWithTab = Entry & { readonly tab: EntryTab };

export function hasTab(entry: Entry): entry is EntryWithTab {
    return entry.tab !== NO_TAB;
}

/** The entries of the tree that have a tab, in no particular order. */
export function getEntriesWithTab(treeItemsById: TreeItemsById): readonly EntryWithTab[] {
    return Object.values(treeItemsById).filter(isEntry).filter(hasTab);
}

/**
 * The highest number that a tab of this tree has, as its opening number or its selection number.
 * Zero when the tree has no tab. The next number to draw must be higher than this, in both trees.
 */
export function getHighestTabNumber(treeItemsById: TreeItemsById): number {
    return Math.max(0, ...getEntriesWithTab(treeItemsById).map(entry => entry.tab.selectionNumber));
}

/**
 * The tree items, with the tab of one entry selected: the tab is opened first if the entry has none.
 *
 * A tab that is opened goes to the end of the row; a tab that was open keeps its place. Either way it
 * becomes the selected tab, because it gets the highest selection number there is.
 *
 * @param nextTabNumber a number higher than every number of every tab of both trees.
 */
export function selectTabOfEntry(treeItemsById: TreeItemsById, entryId: EntryId, nextTabNumber: number): TreeItemsById {
    const entry = getEntryById(treeItemsById, entryId);
    const openingNumber = hasTab(entry) ? entry.tab.openingNumber : nextTabNumber;
    return addOrReplaceTreeItem(treeItemsById, { ...entry, tab: { openingNumber, selectionNumber: nextTabNumber } });
}

/**
 * The tree items, with the tab of one entry closed. The entry itself stays as it is:
 * what happens to what was not saved in it is another rule (`discardUnsavedChangesOfEntry`, in tree-items.ts).
 */
export function closeTabOfEntry(treeItemsById: TreeItemsById, entryId: EntryId): TreeItemsById {
    return addOrReplaceTreeItem(treeItemsById, { ...getEntryById(treeItemsById, entryId), tab: NO_TAB });
}
