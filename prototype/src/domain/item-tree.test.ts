import { describe, expect, it } from 'vitest';
import {
    childrenOf, describeItem, folderFor, getItem, isUnsaved, isWithin, moveProblem, nameError, visibleItems,
    withExpanded, withItem, withItemRevealed, withoutItem,
    type Entry, type Folder, type FolderId, type Item, type Items, type SaveState,
} from './item-tree';

// Items are named after their id, so the tests read like the tree they build
const folder = (id: string, parent: FolderId = null, expanded = false): Folder =>
    ({ id, name: id, parent, kind: 'folder', expanded });
const entry = (id: string, parent: FolderId = null, saveState: SaveState = 'new'): Entry =>
    ({ id, name: id, parent, kind: 'composite', saveState });
const itemsOf = (...items: Item[]): Items => Object.fromEntries(items.map(item => [item.id, item]));
const ids = (items: Item[]) => items.map(item => item.id);

// Outer
// ├─ Inner
// │  └─ Deep
// └─ Nested
// Other
// Top
const NESTED = itemsOf(
    folder('Outer'), folder('Inner', 'Outer'), entry('Deep', 'Inner'), entry('Nested', 'Outer'),
    folder('Other'), entry('Top'),
);

describe('describeItem', () => {
    it('gives the name and kind, and says when the item is unsaved', () => {
        expect(describeItem(entry('Order', null, 'new'))).toBe('Order, Composite, unsaved');
        expect(describeItem(entry('Order', null, 'modified'))).toBe('Order, Composite, unsaved');
        expect(describeItem(entry('Order', null, 'saved'))).toBe('Order, Composite');
    });

    it('never calls a folder unsaved: it has nothing to save', () => {
        expect(describeItem(folder('Sales'))).toBe('Sales, Folder');
        expect(isUnsaved(folder('Sales'))).toBe(false);
    });
});

describe('getItem', () => {
    it('finds an item at any depth', () => {
        expect(getItem(NESTED, 'Deep').parent).toBe('Inner');
    });

    it('fails for an id that is not in the tree', () => {
        expect(() => getItem(NESTED, 'Missing')).toThrow('No item "Missing" in this tree.');
    });
});

describe('childrenOf', () => {
    it('separates folders from entries, and only looks at the given folder', () => {
        const { folders, entries } = childrenOf(NESTED, 'Outer');
        expect(ids(folders)).toEqual(['Inner']);
        expect(ids(entries)).toEqual(['Nested']);
        expect(ids(childrenOf(NESTED, null).folders)).toEqual(['Other', 'Outer']);
    });

    it('sorts each group by name, ignoring case', () => {
        const items = itemsOf(entry('beta'), entry('Alpha'), entry('gamma'), folder('zeta'), folder('Eta'));
        expect(ids(childrenOf(items, null).entries)).toEqual(['Alpha', 'beta', 'gamma']);
        expect(ids(childrenOf(items, null).folders)).toEqual(['Eta', 'zeta']);
    });

    it('sorts numbers in natural order', () => {
        const items = itemsOf(entry('Item 10'), entry('item 2'), entry('Item 1'));
        expect(ids(childrenOf(items, null).entries)).toEqual(['Item 1', 'item 2', 'Item 10']);
    });
});

describe('visibleItems', () => {
    it('leaves out what is inside a closed folder', () => {
        expect(ids(visibleItems(NESTED))).toEqual(['Other', 'Outer', 'Top']);
    });

    it('lists what is inside an open folder right after it, at every level', () => {
        const open = withExpanded(withExpanded(NESTED, 'Outer', true), 'Inner', true);
        expect(ids(visibleItems(open))).toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Top']);
    });

    it('keeps an open folder inside a closed one hidden', () => {
        expect(ids(visibleItems(withExpanded(NESTED, 'Inner', true)))).toEqual(['Other', 'Outer', 'Top']);
    });
});

describe('folderFor', () => {
    it('is the top of the tree when there is no item, or the item is gone', () => {
        expect(folderFor(NESTED, null)).toBeNull();
        expect(folderFor(NESTED, 'Missing')).toBeNull();
    });

    it('is the folder itself for a folder', () => {
        expect(folderFor(NESTED, 'Inner')).toBe('Inner');
    });

    it('is the folder an entry is in, or the top for an entry at the top', () => {
        expect(folderFor(NESTED, 'Deep')).toBe('Inner');
        expect(folderFor(NESTED, 'Top')).toBeNull();
    });
});

describe('isWithin', () => {
    it('is true for the item itself and for any folder inside it', () => {
        expect(isWithin(NESTED, 'Outer', 'Outer')).toBe(true);
        expect(isWithin(NESTED, 'Inner', 'Outer')).toBe(true);
    });

    it('is false for a folder around the item, another branch, and the top', () => {
        expect(isWithin(NESTED, 'Outer', 'Inner')).toBe(false);
        expect(isWithin(NESTED, 'Other', 'Outer')).toBe(false);
        expect(isWithin(NESTED, null, 'Outer')).toBe(false);
    });
});

describe('nameError', () => {
    it('requires a name', () => {
        expect(nameError(NESTED, null, '')).toBe('Enter a name.');
    });

    it('accepts a name not yet used in the folder', () => {
        expect(nameError(NESTED, null, 'New')).toBeNull();
    });

    it('refuses a name already used in the folder, ignoring case and kind', () => {
        expect(nameError(NESTED, null, 'top')).toBe('"top" already exists in this folder.');
        expect(nameError(NESTED, null, 'OTHER')).toBe('"OTHER" already exists in this folder.');
    });

    it('refuses a name that is the same letters typed another way, but not one with other accents', () => {
        const items = itemsOf(entry('Café')); // é as one character
        expect(nameError(items, null, 'CAFÉ')).not.toBeNull(); // E followed by a combining accent
        expect(nameError(items, null, 'Cafe')).toBeNull();
    });

    it('accepts a name used in another folder', () => {
        expect(nameError(NESTED, 'Outer', 'Top')).toBeNull();
        expect(nameError(NESTED, null, 'Nested')).toBeNull();
    });
});

describe('moveProblem', () => {
    it('allows a move down, up, to the top, and sideways into another branch', () => {
        expect(moveProblem(NESTED, 'Top', 'Inner')).toBeNull();
        expect(moveProblem(NESTED, 'Deep', 'Outer')).toBeNull();
        expect(moveProblem(NESTED, 'Deep', null)).toBeNull();
        expect(moveProblem(NESTED, 'Inner', 'Other')).toBeNull();
    });

    it('refuses the folder the item is already in', () => {
        expect(moveProblem(NESTED, 'Deep', 'Inner')).toBe('already-there');
        expect(moveProblem(NESTED, 'Top', null)).toBe('already-there');
    });

    it('refuses to put a folder into itself or anything inside it', () => {
        expect(moveProblem(NESTED, 'Outer', 'Outer')).toBe('into-itself');
        expect(moveProblem(NESTED, 'Outer', 'Inner')).toBe('into-itself');
    });

    it('refuses a folder that already has an item with that name, ignoring case', () => {
        const items = withItem(NESTED, { ...entry('clash', 'Other'), name: 'TOP' });
        expect(moveProblem(items, 'Top', 'Other')).toBe('name-taken');
    });
});

describe('changes', () => {
    it('never touch the items they are given', () => {
        const before = structuredClone(NESTED);
        withItem(NESTED, entry('New'));
        withoutItem(NESTED, 'Outer');
        withExpanded(NESTED, 'Outer', true);
        withItemRevealed(NESTED, 'Deep');
        expect(NESTED).toEqual(before);
    });

    it('withItem adds an item, or replaces the one with the same id', () => {
        expect(getItem(withItem(NESTED, entry('New', 'Other')), 'New').parent).toBe('Other');
        expect(getItem(withItem(NESTED, entry('Top', 'Other')), 'Top').parent).toBe('Other');
    });

    it('withoutItem removes an entry', () => {
        expect(Object.keys(withoutItem(NESTED, 'Top'))).toEqual(['Outer', 'Inner', 'Deep', 'Nested', 'Other']);
    });

    it('withoutItem removes a folder with everything in it', () => {
        expect(Object.keys(withoutItem(NESTED, 'Outer'))).toEqual(['Other', 'Top']);
    });

    it('withExpanded opens or closes a folder, and ignores entries and the top', () => {
        expect(getItem(withExpanded(NESTED, 'Outer', true), 'Outer')).toMatchObject({ expanded: true });
        expect(withExpanded(NESTED, 'Top', true)).toBe(NESTED);
        expect(withExpanded(NESTED, null, true)).toBe(NESTED);
    });

    it('withItemRevealed opens every folder around the item, and no other', () => {
        const revealed = withItemRevealed(NESTED, 'Deep');
        expect(ids(visibleItems(revealed))).toEqual(['Other', 'Outer', 'Inner', 'Deep', 'Nested', 'Top']);
        expect(getItem(revealed, 'Other')).toMatchObject({ expanded: false });
    });
});
