import { beforeEach, describe, expect, it } from 'vitest';
import { describeItem, FolderTreeModel, isFolder, type FolderItem, type TreeItem } from './model';

// The model has no DOM, so these run in plain Node.

let model: FolderTreeModel;

beforeEach(() => {
    model = new FolderTreeModel({ label: 'Schema', kinds: ['folder', 'composite', 'enumeration'], idPrefix: 'Schema-Tree' });
});

const names = (items: TreeItem[]) => items.map(item => item.name);

describe('a new model', () => {
    it('is empty', () => {
        expect(model.isEmpty).toBe(true);
        expect(model.root.children).toEqual([]);
    });
});

describe('add', () => {
    it('adds the item to the given folder', () => {
        const item = model.add('composite', 'Order', model.root);
        expect(model.root.children).toEqual([item]);
        expect(model.isEmpty).toBe(false);
    });

    it('records kind, name and parent', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        const item = model.add('enumeration', 'Status', folder);
        expect(item).toMatchObject({ kind: 'enumeration', name: 'Status', parent: folder });
    });

    it('gives every item a unique id with the tree prefix', () => {
        const first = model.add('composite', 'A', model.root);
        const second = model.add('composite', 'B', model.root);
        expect(first.id).toMatch(/^Schema-Tree-item-/);
        expect(second.id).not.toBe(first.id);
    });

    it('starts entries new, so unsaved, but not folders, which have nothing to save', () => {
        expect(model.add('composite', 'Order', model.root).saveState).toBe('new');
        expect(model.add('enumeration', 'Status', model.root).saveState).toBe('new');
        expect(model.add('folder', 'Sales', model.root).saveState).toBe('saved');
    });

    it('creates folders empty and collapsed', () => {
        const folder = model.add('folder', 'Sales', model.root);
        expect(isFolder(folder)).toBe(true);
        expect(folder).toMatchObject({ children: [], expanded: false });
    });

    it('creates other items without children', () => {
        const item = model.add('composite', 'Order', model.root);
        expect(isFolder(item)).toBe(false);
        expect(item.children).toBeUndefined();
    });

    it('nests items inside folders', () => {
        const outer = model.add('folder', 'Outer', model.root) as FolderItem;
        const inner = model.add('folder', 'Inner', outer) as FolderItem;
        const item = model.add('composite', 'Order', inner);
        expect(inner.children).toEqual([item]);
        expect(model.root.children).toEqual([outer]);
    });

    it('refuses a kind the tree does not allow', () => {
        expect(() => model.add('chart', 'Revenue', model.root))
            .toThrow('The Schema tree cannot contain items of kind "chart".');
        expect(model.isEmpty).toBe(true);
    });
});

describe('assertAllowedKind', () => {
    it('accepts the allowed kinds', () => {
        for (const kind of ['folder', 'composite', 'enumeration'] as const) {
            expect(() => model.assertAllowedKind(kind)).not.toThrow();
        }
    });

    it('rejects any other kind', () => {
        expect(() => model.assertAllowedKind('collection')).toThrow('cannot contain items of kind "collection"');
    });
});

describe('get', () => {
    it('finds an item by id, at any depth', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        const item = model.add('composite', 'Order', folder);
        expect(model.get(item.id)).toBe(item);
    });

    it('returns undefined for an unknown, null or undefined id', () => {
        expect(model.get('nope')).toBeUndefined();
        expect(model.get(null)).toBeUndefined();
        expect(model.get(undefined)).toBeUndefined();
    });
});

describe('validateName', () => {
    it('requires a name', () => {
        expect(model.validateName('', model.root)).toBe('Enter a name.');
    });

    it('accepts a name not yet used in the folder', () => {
        model.add('composite', 'Order', model.root);
        expect(model.validateName('Customer', model.root)).toBeNull();
    });

    it('rejects a name already used in the folder, ignoring case', () => {
        model.add('composite', 'Order', model.root);
        expect(model.validateName('ORDER', model.root)).toBe('"ORDER" already exists in this folder.');
    });

    it('rejects a name used by an item of another kind', () => {
        model.add('folder', 'Order', model.root);
        expect(model.validateName('Order', model.root)).not.toBeNull();
    });

    it('accepts a name used in a different folder', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        model.add('composite', 'Order', model.root);
        expect(model.validateName('Order', folder)).toBeNull();
    });
});

describe('sortedChildren', () => {
    it('separates folders from other items', () => {
        model.add('composite', 'Order', model.root);
        model.add('folder', 'Sales', model.root);
        model.add('enumeration', 'Status', model.root);

        const { folders, others } = model.sortedChildren(model.root);
        expect(names(folders)).toEqual(['Sales']);
        expect(names(others)).toEqual(['Order', 'Status']);
    });

    it('sorts each group by name, ignoring case', () => {
        for (const name of ['beta', 'Alpha', 'Gamma']) {
            model.add('composite', name, model.root);
            model.add('folder', `${name} folder`, model.root);
        }
        const { folders, others } = model.sortedChildren(model.root);
        expect(names(others)).toEqual(['Alpha', 'beta', 'Gamma']);
        expect(names(folders)).toEqual(['Alpha folder', 'beta folder', 'Gamma folder']);
    });

    it('sorts numbers in natural order', () => {
        for (const name of ['Item 10', 'Item 2', 'Item 1']) {
            model.add('composite', name, model.root);
        }
        expect(names(model.sortedChildren(model.root).others)).toEqual(['Item 1', 'Item 2', 'Item 10']);
    });

    it('does not reorder the folder itself', () => {
        model.add('composite', 'Zeta', model.root);
        model.add('composite', 'Alpha', model.root);
        model.sortedChildren(model.root);
        expect(names(model.root.children)).toEqual(['Zeta', 'Alpha']);
    });

    it('only looks at the given folder', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        model.add('composite', 'Inside', folder);
        expect(names(model.sortedChildren(model.root).others)).toEqual([]);
        expect(names(model.sortedChildren(folder).others)).toEqual(['Inside']);
    });
});

describe('folderFor', () => {
    it('is the root when no item is given', () => {
        expect(model.folderFor(undefined)).toBe(model.root);
    });

    it('is the folder itself when given a folder', () => {
        const folder = model.add('folder', 'Sales', model.root);
        expect(model.folderFor(folder)).toBe(folder);
    });

    it('is the containing folder when given another item', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        const item = model.add('composite', 'Order', folder);
        expect(model.folderFor(item)).toBe(folder);
    });

    it('is the root for an item in the root', () => {
        const item = model.add('composite', 'Order', model.root);
        expect(model.folderFor(item)).toBe(model.root);
    });
});

describe('describeItem', () => {
    it('gives the name and kind, and says when the item is unsaved', () => {
        expect(describeItem(model.add('folder', 'Sales', model.root))).toBe('Sales, Folder');
        expect(describeItem(model.add('composite', 'Order', model.root))).toBe('Order, Composite, unsaved');
    });
});

describe('remove', () => {
    it('takes the item out of its folder and forgets its id', () => {
        const item = model.add('composite', 'Order', model.root);
        model.remove(item);
        expect(model.root.children).toEqual([]);
        expect(model.get(item.id)).toBeUndefined();
    });

    it('forgets everything inside a removed folder', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        const inside = model.add('composite', 'Order', folder);
        model.remove(folder);
        expect(model.get(inside.id)).toBeUndefined();
    });
});

describe('discardChanges', () => {
    it('removes a new entry, since it was never saved', () => {
        const item = model.add('composite', 'Order', model.root);
        model.discardChanges(item);
        expect(model.root.children).toEqual([]);
        expect(model.get(item.id)).toBeUndefined();
    });

    it('keeps a modified entry, and marks it saved again', () => {
        const item = model.add('composite', 'Order', model.root);
        item.saveState = 'modified'; // what saving and then editing will do
        model.discardChanges(item);
        expect(model.root.children).toEqual([item]);
        expect(item.saveState).toBe('saved');
        expect(describeItem(item)).toBe('Order, Composite');
    });

    it('leaves a saved entry as it is', () => {
        const item = model.add('composite', 'Order', model.root);
        item.saveState = 'saved';
        model.discardChanges(item);
        expect(model.root.children).toEqual([item]);
        expect(item.saveState).toBe('saved');
    });
});

describe('moving', () => {
    let outer: FolderItem;
    let inner: FolderItem;
    let deepest: FolderItem;

    // root > Outer > Inner > Deepest, all folders
    beforeEach(() => {
        outer = model.add('folder', 'Outer', model.root) as FolderItem;
        inner = model.add('folder', 'Inner', outer) as FolderItem;
        deepest = model.add('folder', 'Deepest', inner) as FolderItem;
    });

    it('moves an entry down, any number of levels', () => {
        const item = model.add('composite', 'Order', model.root);
        model.move(item, deepest);
        expect(deepest.children).toEqual([item]);
        expect(model.root.children).toEqual([outer]);
        expect(item.parent).toBe(deepest);
    });

    it('moves an entry up, any number of levels, including to the root', () => {
        const item = model.add('composite', 'Order', deepest);
        model.move(item, outer);
        expect(item.parent).toBe(outer);
        model.move(item, model.root);
        expect(item.parent).toBe(model.root);
        expect(names(model.root.children)).toEqual(['Outer', 'Order']);
        expect(deepest.children).toEqual([]);
    });

    it('moves an entry sideways, into a folder in another branch', () => {
        const other = model.add('folder', 'Other', model.root) as FolderItem;
        const item = model.add('composite', 'Order', deepest);
        model.move(item, other);
        expect(other.children).toEqual([item]);
    });

    it('moves a folder with everything in it', () => {
        const other = model.add('folder', 'Other', model.root) as FolderItem;
        const item = model.add('composite', 'Order', deepest);
        model.move(inner, other);
        expect(other.children).toEqual([inner]);
        expect(inner.children).toEqual([deepest]);
        expect(model.get(item.id)?.parent).toBe(deepest);
    });

    it('keeps the save state: moving is not editing', () => {
        const item = model.add('composite', 'Order', model.root);
        model.move(item, outer);
        expect(item.saveState).toBe('new');
    });

    it('refuses the folder the entry is already in', () => {
        const item = model.add('composite', 'Order', outer);
        expect(model.canMove(item, outer)).toBe(false);
        expect(model.canMove(outer, model.root)).toBe(false);
    });

    it('refuses to put a folder into itself or anything inside it', () => {
        expect(model.canMove(outer, outer)).toBe(false);
        expect(model.canMove(outer, inner)).toBe(false);
        expect(model.canMove(outer, deepest)).toBe(false);
        expect(() => model.move(outer, deepest)).toThrow('"Outer" cannot be moved there.');
    });

    it('refuses a folder that already has an entry with that name, ignoring case', () => {
        model.add('enumeration', 'ORDER', outer);
        const item = model.add('composite', 'Order', model.root);
        expect(model.canMove(item, outer)).toBe(false);
        expect(model.canMove(item, inner)).toBe(true);
    });
});

describe('moveError', () => {
    it('explains a name clash, like naming a new entry does', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        model.add('enumeration', 'order', folder);
        const item = model.add('composite', 'Order', model.root);
        expect(model.moveError(item, folder)).toBe('"Order" already exists in this folder.');
    });

    it('is null for a move that is allowed', () => {
        const folder = model.add('folder', 'Sales', model.root) as FolderItem;
        const item = model.add('composite', 'Order', model.root);
        expect(model.moveError(item, folder)).toBeNull();
    });

    it('is null for moves refused without explanation: where it already is, or into itself', () => {
        const outer = model.add('folder', 'Outer', model.root) as FolderItem;
        const inner = model.add('folder', 'Inner', outer) as FolderItem;
        expect(model.moveError(outer, model.root)).toBeNull();
        expect(model.moveError(outer, outer)).toBeNull();
        expect(model.moveError(outer, inner)).toBeNull();
    });
});
