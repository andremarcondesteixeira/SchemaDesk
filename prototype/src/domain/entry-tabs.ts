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
 * both trees. So the functions that ask about every tab (which number comes next, which tab is the
 * selected one) are given the trees, or the entries, of both.
 *
 * NOTHING OUTSIDE THIS FILE READS OR MAKES THE TWO NUMBERS. Whoever needs the order of the tabs asks
 * `compareEntriesByTabOrder`; whoever needs the selected tab asks `getEntryOfSelectedTab`; whoever selects
 * a tab gets the number to select it with from `getSelectionNumberAboveEveryTab`. How the numbers say all
 * that can then change here without anything else noticing.
 *
 * Every function here is pure: none changes the tree it is given, and none touches the page.
 */
import {
    addOrReplaceTreeItem, getEntryById, isEntry, NO_TAB,
    type Entry, type EntryId, type EntryTab, type TabOpeningNumber, type TabSelectionNumber, type TreeItemsById,
} from './tree-items';

/** An entry that is open in the main panel: it has a tab. */
export type EntryWithTab = Entry & { readonly tab: EntryTab };

/**
 * Whether the entry is open: it has a tab. TypeScript then knows that it is an `EntryWithTab`.
 * Only this file asks: the rest of the code gets the open entries from `getEntriesWithTab`.
 */
function hasTab(entry: Entry): entry is EntryWithTab {
    return entry.tab !== NO_TAB;
}

/** The entries of the tree that have a tab, in no particular order. */
export function getEntriesWithTab(treeItemsById: TreeItemsById): readonly EntryWithTab[] {
    return Object.values(treeItemsById).filter(isEntry).filter(hasTab);
}

/**
 * Compares two open entries by the place of their tabs in the row: negative when the tab of the first
 * comes before the tab of the second, positive when it comes after. Made for sorting entries into the
 * order of their tabs.
 */
export function compareEntriesByTabOrder(firstEntry: EntryWithTab, secondEntry: EntryWithTab): number {
    return firstEntry.tab.openingNumber - secondEntry.tab.openingNumber;
}

/**
 * Among open entries, the one whose tab is the selected one: the tab that was selected last.
 * `undefined` when it is given no entry: no tab is selected while none is open.
 *
 * @param entriesWithTab every entry that has a tab, of both trees: the selected tab is one among all of them.
 */
export function getEntryOfSelectedTab(entriesWithTab: readonly EntryWithTab[]): EntryWithTab | undefined {
    return entriesWithTab.reduce<EntryWithTab | undefined>(
        (entrySelectedLastSoFar, entry) =>
            entrySelectedLastSoFar === undefined || entry.tab.selectionNumber > entrySelectedLastSoFar.tab.selectionNumber
                ? entry
                : entrySelectedLastSoFar,
        undefined,
    );
}

/**
 * The selection number that makes a tab the selected one: one more than the selection number of every tab
 * of the trees it is given. It is also higher than every opening number, because a tab's opening number
 * is the selection number it was opened with (see `selectTabOfEntry`).
 *
 * @param treeItemsOfEveryTree the tree items of every tree whose tabs share the row: both layers' trees.
 */
export function getSelectionNumberAboveEveryTab(treeItemsOfEveryTree: readonly TreeItemsById[]): TabSelectionNumber {
    const selectionNumbersOfEveryTab = treeItemsOfEveryTree
        .flatMap(treeItemsById => getEntriesWithTab(treeItemsById).map(entry => entry.tab.selectionNumber));
    // One of the two places where a tab number is made (the other is right below): the count goes up by one
    return (Math.max(0, ...selectionNumbersOfEveryTab) + 1) as TabSelectionNumber;
}

/**
 * The opening number of a tab that is opened by being selected with this selection number: the same count.
 * A tab is opened at the moment it is first selected, so one number is drawn for both.
 */
function getOpeningNumberOfTabOpenedWith(selectionNumber: TabSelectionNumber): TabOpeningNumber {
    const numberDrawnFromTheCount: number = selectionNumber;
    return numberDrawnFromTheCount as TabOpeningNumber;
}

/**
 * The tree items, with the tab of one entry selected: the tab is opened first if the entry has none.
 *
 * A tab that is opened goes to the end of the row; a tab that was open keeps its place. Either way it
 * becomes the selected tab, because it gets the highest selection number there is.
 *
 * @param selectionNumber a selection number higher than that of every tab of both trees:
 *                        what `getSelectionNumberAboveEveryTab` returns.
 */
export function selectTabOfEntry(treeItemsById: TreeItemsById, entryId: EntryId, selectionNumber: TabSelectionNumber): TreeItemsById {
    const entry = getEntryById(treeItemsById, entryId);
    const openingNumber = hasTab(entry) ? entry.tab.openingNumber : getOpeningNumberOfTabOpenedWith(selectionNumber);
    return addOrReplaceTreeItem(treeItemsById, { ...entry, tab: { openingNumber, selectionNumber } });
}

/**
 * The tree items, with the tab of one entry closed. The entry itself stays as it is:
 * what happens to what was not saved in it is another rule (`discardUnsavedChangesOfEntry`, in tree-items.ts).
 */
export function closeTabOfEntry(treeItemsById: TreeItemsById, entryId: EntryId): TreeItemsById {
    return addOrReplaceTreeItem(treeItemsById, { ...getEntryById(treeItemsById, entryId), tab: NO_TAB });
}
