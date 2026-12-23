// The rules about the tabs of the entries of one tree: which entries are open, and how a tab is opened,
// selected and closed. Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import { buildTreeItemsById, entryToBuild, folderToBuild, getIdOfEntryNamed, getNamesOfTreeItems } from './build-tree-items-for-tests';
import { closeTabOfEntry, getEntriesWithTab, getHighestTabNumber, selectTabOfEntry } from './entry-tabs';
import { getEntryById, NO_TAB } from './tree-items';

// Sales
// └─ Order
// Status
const TREE_WITHOUT_TABS = buildTreeItemsById(folderToBuild('Sales'), entryToBuild('Order', 'Sales'), entryToBuild('Status'));
const ID_OF_ORDER = getIdOfEntryNamed(TREE_WITHOUT_TABS, 'Order');
const ID_OF_STATUS = getIdOfEntryNamed(TREE_WITHOUT_TABS, 'Status');

describe('a tree where no entry is open', () => {
    it('has no entry with a tab, and zero as its highest tab number', () => {
        expect(getEntriesWithTab(TREE_WITHOUT_TABS)).toEqual([]);
        expect(getHighestTabNumber(TREE_WITHOUT_TABS)).toBe(0);
    });
});

describe('selectTabOfEntry', () => {
    it('opens a tab for an entry that has none, with the number it is given as both numbers of the tab', () => {
        const withOrderOpen = selectTabOfEntry(TREE_WITHOUT_TABS, ID_OF_ORDER, 1);
        expect(getEntryById(withOrderOpen, ID_OF_ORDER).tab).toEqual({ openingNumber: 1, selectionNumber: 1 });
        expect(getNamesOfTreeItems(getEntriesWithTab(withOrderOpen))).toEqual(['Order']);
        expect(getHighestTabNumber(withOrderOpen)).toBe(1);
    });

    it('leaves the tab of an open entry at its place in the row, and makes it the one selected last', () => {
        const withBothOpen = selectTabOfEntry(selectTabOfEntry(TREE_WITHOUT_TABS, ID_OF_ORDER, 1), ID_OF_STATUS, 2);
        const withOrderSelectedAgain = selectTabOfEntry(withBothOpen, ID_OF_ORDER, 3);
        expect(getEntryById(withOrderSelectedAgain, ID_OF_ORDER).tab).toEqual({ openingNumber: 1, selectionNumber: 3 });
        expect(getEntryById(withOrderSelectedAgain, ID_OF_STATUS).tab).toEqual({ openingNumber: 2, selectionNumber: 2 });
        expect(getHighestTabNumber(withOrderSelectedAgain)).toBe(3);
    });

    it('does not change the tree it is given', () => {
        selectTabOfEntry(TREE_WITHOUT_TABS, ID_OF_ORDER, 1);
        expect(getEntryById(TREE_WITHOUT_TABS, ID_OF_ORDER).tab).toBe(NO_TAB);
    });
});

describe('closeTabOfEntry', () => {
    it('takes the tab away and leaves the entry in the tree, as it was', () => {
        const withOrderOpen = selectTabOfEntry(TREE_WITHOUT_TABS, ID_OF_ORDER, 1);
        const withOrderClosed = closeTabOfEntry(withOrderOpen, ID_OF_ORDER);
        expect(getEntryById(withOrderClosed, ID_OF_ORDER)).toEqual(getEntryById(TREE_WITHOUT_TABS, ID_OF_ORDER));
        expect(getEntriesWithTab(withOrderClosed)).toEqual([]);
    });
});
