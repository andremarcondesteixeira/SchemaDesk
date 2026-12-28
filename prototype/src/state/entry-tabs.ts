/**
 * The tabs of the entries, in the main panel: how a tab is opened, selected and closed.
 *
 * A TAB IS A CONCERN OF THE GUI, not of the tree: the entries of the trees (src/domain/) know nothing about
 * tabs. Each layer's tree state keeps the tabs of its own entries (`TreeState.entryTabsByEntryId`), and
 * nothing else says which entries are open: so a tab can't be selected without being open, and an entry
 * can't have two tabs.
 *
 * Everything about the row of tabs is worked out from the two numbers of each tab (see `EntryTab`):
 *
 *   - the ORDER of the tabs is the order of their `openingNumber`;
 *   - the SELECTED tab is the one with the highest `selectionNumber`.
 *
 * The main panel shows the tabs of both trees in one row, so the numbers are drawn from one count for
 * both trees. So the function that gives the number to select a tab with is given the tabs of both.
 *
 * NOTHING OUTSIDE THIS FILE READS OR MAKES THE TWO NUMBERS. Whoever needs the order of the tabs asks
 * `compareEntryTabsByTabOrder`; whoever needs the selected tab asks `isSelectedLaterThan`; whoever selects
 * a tab gets the number to select it with from `getSelectionNumberAboveEveryTab`. How the numbers say all
 * that can then change here without anything else noticing.
 *
 * Every function here is pure: none changes what it is given, and none touches the page.
 */
import type { EntryIdOfAnyTree } from '../domain/tree-items';

/** The keys of two properties that exist for the compiler only: they are what makes the two types below different. */
declare const A_TAB_OPENING_NUMBER: unique symbol;
declare const A_TAB_SELECTION_NUMBER: unique symbol;

/**
 * The number that says where a tab is in the row of tabs: the tabs are shown in the order of this number.
 * A type of its own, so that it can't be taken for the selection number of the tab, or for any other number.
 * Only this file makes one.
 */
export type TabOpeningNumber = number & { readonly [A_TAB_OPENING_NUMBER]: true };

/**
 * The number that says how recently a tab was selected: the selected tab is the one with the highest.
 * A type of its own, for the same reason as `TabOpeningNumber`. Only this file makes one.
 */
export type TabSelectionNumber = number & { readonly [A_TAB_SELECTION_NUMBER]: true };

/**
 * Whether the entry of a tab was ever saved.
 *
 *   - 'draft': the entry was created and never saved. It exists only in the GUI: nothing of it is stored.
 *     Closing its tab removes it from its tree.
 *   - 'saved': the entry is stored. Closing its tab only closes the tab.
 *
 * It is a property of the TAB because a draft always has one: a new entry opens in a tab, and closing that
 * tab throws the draft away. So a draft without a tab can't be written. An entry that has no tab was saved.
 */
export type EntrySaveState = 'draft' | 'saved';

/**
 * The tab of an entry that is open in the main panel: its place in the row, how recently it was selected,
 * and whether its entry was ever saved.
 *
 * The two numbers come from one count, shared by every tab of both trees, that only goes up.
 */
export interface EntryTab {
    /** The number drawn when the tab was opened. The tabs are shown in the order of this number. */
    readonly openingNumber: TabOpeningNumber;
    /**
     * The number drawn when the tab was selected last. The selected tab is the one with the highest:
     * so one tab is always selected while any is open, and never two.
     */
    readonly selectionNumber: TabSelectionNumber;
    readonly entrySaveState: EntrySaveState;
}

/**
 * Compares two tabs by their place in the row: negative when the first comes before the second,
 * positive when it comes after. Made for sorting tabs into the order of the row.
 */
export function compareEntryTabsByTabOrder(firstTab: EntryTab, secondTab: EntryTab): number {
    return firstTab.openingNumber - secondTab.openingNumber;
}

/** Whether the first tab was selected after the second: the selected tab of a row is the one selected last. */
export function isSelectedLaterThan(tab: EntryTab, otherTab: EntryTab): boolean {
    return tab.selectionNumber > otherTab.selectionNumber;
}

/**
 * The selection number that makes a tab the selected one: one more than the selection number of every tab
 * it is given. It is also higher than every opening number, because a tab's opening number is the selection
 * number it was opened with (see `selectTabOfEntry`).
 *
 * @param entryTabsOfEveryTree the tabs of every tree whose tabs share the row: both layers' trees.
 */
export function getSelectionNumberAboveEveryTab(...entryTabsOfEveryTree: readonly Iterable<EntryTab>[]): TabSelectionNumber {
    const selectionNumbersOfEveryTab = entryTabsOfEveryTree.flatMap(entryTabs => [...entryTabs].map(tab => tab.selectionNumber));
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
 * The tabs of one tree, with the tab of one entry selected. The tab is opened first if the entry has none.
 *
 * A tab that is opened goes to the end of the row; a tab that was open keeps its place. Either way it
 * becomes the selected tab, because it gets the highest selection number there is.
 *
 * @param entryTabsByEntryId the tabs of the tree that has the entry.
 * @param selectionNumber    a selection number higher than that of every tab of both trees:
 *                           what `getSelectionNumberAboveEveryTab` returns.
 * @param entrySaveStateIfOpened whether the entry was ever saved, for a tab that is opened now: 'draft' for an
 *                           entry the user has just created, 'saved' for an entry of the tree. A tab that was
 *                           open already keeps the save state it had.
 */
export function selectTabOfEntry<EntryIdOfTree extends EntryIdOfAnyTree>(
    entryTabsByEntryId: ReadonlyMap<EntryIdOfTree, EntryTab>,
    entryId: EntryIdOfTree,
    selectionNumber: TabSelectionNumber,
    entrySaveStateIfOpened: EntrySaveState,
): ReadonlyMap<EntryIdOfTree, EntryTab> {
    const tabOpenAlready = entryTabsByEntryId.get(entryId);
    const selectedTab: EntryTab = tabOpenAlready
        ? { ...tabOpenAlready, selectionNumber }
        : { openingNumber: getOpeningNumberOfTabOpenedWith(selectionNumber), selectionNumber, entrySaveState: entrySaveStateIfOpened };
    return new Map(entryTabsByEntryId).set(entryId, selectedTab);
}

/** The tabs of one tree, with the tab of one entry closed. What happens to a draft is not decided here. */
export function closeTabOfEntry<EntryIdOfTree extends EntryIdOfAnyTree>(
    entryTabsByEntryId: ReadonlyMap<EntryIdOfTree, EntryTab>,
    entryId: EntryIdOfTree,
): ReadonlyMap<EntryIdOfTree, EntryTab> {
    const remainingTabs = new Map(entryTabsByEntryId);
    remainingTabs.delete(entryId);
    return remainingTabs;
}
