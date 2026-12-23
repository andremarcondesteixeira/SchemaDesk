// The rules about the tabs of the entries: which entries are open, in which order their tabs are, which tab
// is the selected one, and how a tab is opened, selected and closed. Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import { buildTreeItemsById, entryToBuild, folderToBuild, getIdOfEntryNamed, getNamesOfTreeItems } from './build-tree-items-for-tests';
import {
    closeTabOfEntry, compareEntriesByTabOrder, getEntriesWithTab, getEntryOfSelectedTab, getSelectionNumberAboveEveryTab,
    selectTabOfEntry,
} from './entry-tabs';
import { getEntryById, NO_TAB, type EntryId, type TreeItemsById } from './tree-items';

// Sales
// └─ Order
// Status
const TREE_WITHOUT_TABS = buildTreeItemsById(folderToBuild('Sales'), entryToBuild('Order', 'Sales'), entryToBuild('Status'));
const ID_OF_ORDER = getIdOfEntryNamed(TREE_WITHOUT_TABS, 'Order');
const ID_OF_STATUS = getIdOfEntryNamed(TREE_WITHOUT_TABS, 'Status');

/** Selects the tab of an entry the way the application does: with the selection number above every tab of the tree. */
function selectTab(treeItemsById: TreeItemsById, entryId: EntryId): TreeItemsById {
    return selectTabOfEntry(treeItemsById, entryId, getSelectionNumberAboveEveryTab([treeItemsById]));
}

// Order was opened first, then Status: the row of tabs is Order, Status, and the tab of Status is the selected one
const TREE_WITH_BOTH_OPEN = selectTab(selectTab(TREE_WITHOUT_TABS, ID_OF_ORDER), ID_OF_STATUS);

describe('a tree where no entry is open', () => {
    it('has no entry with a tab, and so no entry of a selected tab', () => {
        expect(getEntriesWithTab(TREE_WITHOUT_TABS)).toEqual([]);
        expect(getEntryOfSelectedTab(getEntriesWithTab(TREE_WITHOUT_TABS))).toBeUndefined();
    });

    it('has 1 as the selection number above every tab: the count of the tabs starts there', () => {
        expect(getSelectionNumberAboveEveryTab([TREE_WITHOUT_TABS])).toBe(1);
        expect(getSelectionNumberAboveEveryTab([])).toBe(1);
    });
});

describe('selectTabOfEntry', () => {
    it('opens a tab for an entry that has none, with the number it is given as both numbers of the tab', () => {
        const withOrderOpen = selectTab(TREE_WITHOUT_TABS, ID_OF_ORDER);
        expect(getEntryById(withOrderOpen, ID_OF_ORDER).tab).toEqual({ openingNumber: 1, selectionNumber: 1 });
        expect(getNamesOfTreeItems(getEntriesWithTab(withOrderOpen))).toEqual(['Order']);
    });

    it('leaves the tab of an open entry at its place in the row, and makes it the one selected last', () => {
        const withOrderSelectedAgain = selectTab(TREE_WITH_BOTH_OPEN, ID_OF_ORDER);
        expect(getEntryById(withOrderSelectedAgain, ID_OF_ORDER).tab).toEqual({ openingNumber: 1, selectionNumber: 3 });
        expect(getEntryById(withOrderSelectedAgain, ID_OF_STATUS).tab).toEqual({ openingNumber: 2, selectionNumber: 2 });
    });

    it('does not change the tree it is given', () => {
        selectTab(TREE_WITHOUT_TABS, ID_OF_ORDER);
        expect(getEntryById(TREE_WITHOUT_TABS, ID_OF_ORDER).tab).toBe(NO_TAB);
    });
});

describe('getSelectionNumberAboveEveryTab', () => {
    it('is one more than the selection number of every tab of the tree', () => {
        expect(getSelectionNumberAboveEveryTab([TREE_WITH_BOTH_OPEN])).toBe(3);
    });

    it('counts the tabs of every tree it is given: the tabs of two trees share one row', () => {
        const otherTree = buildTreeItemsById(entryToBuild('Customer'));
        const otherTreeWithCustomerOpen = selectTabOfEntry(
            otherTree,
            getIdOfEntryNamed(otherTree, 'Customer'),
            getSelectionNumberAboveEveryTab([TREE_WITH_BOTH_OPEN, otherTree]),
        );
        expect(getSelectionNumberAboveEveryTab([TREE_WITH_BOTH_OPEN, otherTreeWithCustomerOpen])).toBe(4);
        expect(getSelectionNumberAboveEveryTab([otherTreeWithCustomerOpen, TREE_WITH_BOTH_OPEN])).toBe(4);
    });
});

describe('compareEntriesByTabOrder', () => {
    it('sorts open entries into the order in which their tabs were opened, whichever was selected last', () => {
        // The tab of Order was opened first, and is the one selected last
        const entriesWithTab = getEntriesWithTab(selectTab(TREE_WITH_BOTH_OPEN, ID_OF_ORDER));
        expect(entriesWithTab).toHaveLength(2);
        expect(getNamesOfTreeItems(entriesWithTab.toSorted(compareEntriesByTabOrder))).toEqual(['Order', 'Status']);
        expect(getNamesOfTreeItems(entriesWithTab.toReversed().toSorted(compareEntriesByTabOrder))).toEqual(['Order', 'Status']);
    });
});

describe('getEntryOfSelectedTab', () => {
    it('gives the entry whose tab was selected last, wherever it is among the entries', () => {
        const entriesWithTab = getEntriesWithTab(TREE_WITH_BOTH_OPEN);
        expect(getEntryOfSelectedTab(entriesWithTab)?.name).toBe('Status');
        expect(getEntryOfSelectedTab(entriesWithTab.toReversed())?.name).toBe('Status');
    });

    it('follows the selection when a tab that was open is selected again', () => {
        const withOrderSelectedAgain = selectTab(TREE_WITH_BOTH_OPEN, ID_OF_ORDER);
        expect(getEntryOfSelectedTab(getEntriesWithTab(withOrderSelectedAgain))?.name).toBe('Order');
    });
});

describe('closeTabOfEntry', () => {
    it('takes the tab away and leaves the entry in the tree, as it was', () => {
        const withOrderOpen = selectTab(TREE_WITHOUT_TABS, ID_OF_ORDER);
        const withOrderClosed = closeTabOfEntry(withOrderOpen, ID_OF_ORDER);
        expect(getEntryById(withOrderClosed, ID_OF_ORDER)).toEqual(getEntryById(TREE_WITHOUT_TABS, ID_OF_ORDER));
        expect(getEntriesWithTab(withOrderClosed)).toEqual([]);
    });
});
