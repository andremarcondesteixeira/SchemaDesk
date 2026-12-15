// @vitest-environment jsdom
// FolderTree builds and updates its own DOM, so it runs against jsdom's simulated document.
// Layout (sizes, indentation, colors) isn't simulated: the Playwright suite covers that.
import { beforeEach, describe, expect, it } from 'vitest';
import { FolderTree } from './folder-tree';
import type { ItemKind } from './kinds';

let container: HTMLElement;
let button: HTMLButtonElement;
let tree: FolderTree;

beforeEach(() => {
    document.body.innerHTML = '<button id="Add">+</button><div id="Test-Tree"></div>';
    container = document.getElementById('Test-Tree')!;
    button = document.getElementById('Add') as HTMLButtonElement;
    tree = new FolderTree(container, {
        label: 'Schema',
        kinds: ['folder', 'composite', 'enumeration'],
        emptyMessage: 'Nothing yet.',
    });
});

// ----- Helpers -----

const nameInput = () => container.querySelector<HTMLInputElement>('.folder-tree--input');
const errorMessage = () => container.querySelector('.folder-tree--error');
const treeItems = () => Array.from(container.querySelectorAll<HTMLElement>('[role="treeitem"]'));

function treeItem(name: string): HTMLElement {
    const item = treeItems().find(li => li.getAttribute('aria-label')?.startsWith(`${name}, `));
    if (!item) {
        throw new Error(`No tree item named "${name}"`);
    }
    return item;
}

const row = (name: string) => treeItem(name).querySelector<HTMLElement>(':scope > .folder-tree--row')!;

/** What a list shows, in order: item names, "<input>" for the name input row, or the row's text. */
function entries(list: Element | null | undefined): string[] {
    return Array.from(list?.children ?? []).map(li => {
        if (li.matches('[role="treeitem"]')) {
            return li.querySelector('.folder-tree--name')!.textContent!;
        }
        return li.querySelector('input') ? '<input>' : li.textContent!.trim();
    });
}

const rootEntries = () => entries(container.querySelector('[role="tree"]'));
const folderEntries = (name: string) => entries(treeItem(name).querySelector(':scope > [role="group"]'));

function press(target: Element, key: string) {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function typeName(name: string) {
    const input = nameInput()!;
    input.value = name;
    input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Adds an entry the way the + buttons do: start, type, Enter. */
function add(kind: ItemKind, name: string) {
    tree.startCreating(kind, { returnFocusTo: button });
    typeName(name);
    press(nameInput()!, 'Enter');
}

// ----- Tests -----

describe('rendering', () => {
    it('shows the empty message while there are no items', () => {
        expect(container.textContent).toBe('Nothing yet.');
        expect(container.querySelector('[role="tree"]')).toBeNull();
    });

    it('renders items in a tree named after the label', () => {
        add('composite', 'Order');
        expect(container.querySelector('[role="tree"]')?.getAttribute('aria-label')).toBe('Schema');
    });

    it('names each item after its name and kind', () => {
        add('folder', 'Sales');
        expect(treeItems()[0]?.getAttribute('aria-label')).toBe('Sales, Folder');
    });

    it('marks a new entry as unsaved, in its name and with an icon after it', () => {
        add('composite', 'Order');
        expect(treeItem('Order').getAttribute('aria-label')).toBe('Order, Composite, unsaved');
        expect(row('Order').lastElementChild?.matches('.unsaved-indicator')).toBe(true);
    });

    it('never marks a folder as unsaved', () => {
        add('folder', 'Sales');
        expect(row('Sales').querySelector('.unsaved-indicator')).toBeNull();
    });

    it('gives folders a chevron and an expanded state', () => {
        add('folder', 'Sales');
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('false');
        expect(row('Sales').querySelector('.folder-tree--chevron')).not.toBeNull();
    });

    it('gives other items neither a chevron nor an expanded state', () => {
        add('composite', 'Order');
        expect(treeItem('Order').hasAttribute('aria-expanded')).toBe(false);
        expect(row('Order').querySelector('.folder-tree--chevron')).toBeNull();
    });

    it('shows folders first, then the other items, each in natural order', () => {
        add('composite', 'Item 10');
        add('folder', 'b folder');
        add('enumeration', 'Item 2');
        add('folder', 'A folder');
        expect(rootEntries()).toEqual(['A folder', 'b folder', 'Item 2', 'Item 10']);
    });

    it('does not render the children of a collapsed folder', () => {
        add('folder', 'Sales');
        expect(treeItem('Sales').querySelector('[role="group"]')).toBeNull();
    });

    it('renders an expanded folder\'s children as a nested group', () => {
        add('folder', 'Sales');
        row('Sales').click();
        add('composite', 'Order');
        const group = treeItem('Sales').querySelector(':scope > ul[role="group"]');
        expect(group?.querySelector('[role="treeitem"]')?.getAttribute('aria-label')).toBe('Order, Composite, unsaved');
    });

    it('shows "Empty" inside an expanded empty folder', () => {
        add('folder', 'Sales');
        row('Sales').click();
        expect(folderEntries('Sales')).toEqual(['Empty']);
    });

    it('makes exactly one item reachable with Tab, the first one by default', () => {
        add('composite', 'Alpha');
        add('composite', 'Beta');
        expect(treeItems().map(li => li.tabIndex)).toEqual([0, -1]);
    });
});

describe('creating an entry', () => {
    it('refuses a kind the tree does not allow', () => {
        expect(() => tree.startCreating('chart')).toThrow('The Schema tree cannot contain items of kind "chart".');
        expect(nameInput()).toBeNull();
    });

    it('shows a focused name input labelled with the kind', () => {
        tree.startCreating('enumeration', { returnFocusTo: button });
        expect(document.activeElement).toBe(nameInput());
        expect(nameInput()?.getAttribute('aria-label')).toBe('New enumeration name');
    });

    it('adds nothing until Enter is pressed', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        typeName('Order');
        expect(treeItems()).toHaveLength(0);
    });

    it('adds the trimmed name on Enter and removes the input', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        typeName('  Order  ');
        press(nameInput()!, 'Enter');
        expect(rootEntries()).toEqual(['Order']);
        expect(nameInput()).toBeNull();
    });

    it('reports the added entry to onCreate, once', () => {
        const created: string[] = [];
        tree = new FolderTree(container, {
            label: 'Schema',
            kinds: ['folder', 'composite', 'enumeration'],
            emptyMessage: 'Nothing yet.',
            onCreate: item => created.push(`${item.name} (${item.kind})`),
        });
        add('composite', 'Order');
        add('folder', 'Sales');
        expect(created).toEqual(['Order (composite)', 'Sales (folder)']);
    });

    it('does not report anything to onCreate for a rejected name or a cancel', () => {
        const created: string[] = [];
        tree = new FolderTree(container, {
            label: 'Schema',
            kinds: ['folder', 'composite', 'enumeration'],
            emptyMessage: 'Nothing yet.',
            onCreate: item => created.push(item.name),
        });
        add('composite', '');
        press(nameInput()!, 'Escape');
        expect(created).toEqual([]);
    });

    it('returns focus to the button after adding', () => {
        add('composite', 'Order');
        expect(document.activeElement).toBe(button);
    });

    it('rejects an empty name and keeps the input', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        press(nameInput()!, 'Enter');
        expect(errorMessage()?.textContent).toBe('Enter a name.');
        expect(nameInput()?.getAttribute('aria-invalid')).toBe('true');
        expect(treeItems()).toHaveLength(0);
    });

    it('rejects a name already used in the folder', () => {
        add('composite', 'Order');
        tree.startCreating('enumeration', { returnFocusTo: button });
        typeName('order');
        press(nameInput()!, 'Enter');
        expect(errorMessage()?.textContent).toBe('"order" already exists in this folder.');
        expect(treeItems()).toHaveLength(1);
    });

    it('links the error message to the input', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        expect(nameInput()?.getAttribute('aria-describedby')).toBe(errorMessage()?.id);
        expect(errorMessage()?.getAttribute('aria-live')).toBe('polite');
    });

    it('clears the error as soon as the user types', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        press(nameInput()!, 'Enter');
        typeName('O');
        expect(errorMessage()?.textContent).toBe('');
        expect(nameInput()?.hasAttribute('aria-invalid')).toBe(false);
    });

    it('cancels on Escape and returns focus to the button', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        typeName('Order');
        press(nameInput()!, 'Escape');
        expect(nameInput()).toBeNull();
        expect(treeItems()).toHaveLength(0);
        expect(document.activeElement).toBe(button);
    });

    it('cancels when focus moves elsewhere', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        typeName('Order');
        button.focus();
        expect(nameInput()).toBeNull();
        expect(treeItems()).toHaveLength(0);
    });

    it('replaces the input when another entry is started', () => {
        tree.startCreating('composite', { returnFocusTo: button });
        tree.startCreating('enumeration', { returnFocusTo: button });
        expect(container.querySelectorAll('.folder-tree--input')).toHaveLength(1);
        expect(nameInput()?.getAttribute('aria-label')).toBe('New enumeration name');
    });

    it('does not let keys typed in the input move through the tree', () => {
        add('composite', 'Alpha');
        tree.startCreating('composite', { returnFocusTo: button });
        press(nameInput()!, 'ArrowDown');
        expect(document.activeElement).toBe(nameInput());
    });
});

describe('where the name input goes', () => {
    beforeEach(() => {
        add('folder', 'Existing folder');
        add('composite', 'Existing item');
    });

    it('a new folder\'s input comes before the existing folders', () => {
        tree.startCreating('folder', { returnFocusTo: button });
        expect(rootEntries()).toEqual(['<input>', 'Existing folder', 'Existing item']);
    });

    it('any other entry\'s input comes right after the existing folders', () => {
        tree.startCreating('enumeration', { returnFocusTo: button });
        expect(rootEntries()).toEqual(['Existing folder', '<input>', 'Existing item']);
    });
});

describe('which folder new entries go into', () => {
    it('the root, while nothing is focused', () => {
        add('folder', 'Sales');
        add('folder', 'Archive');
        expect(rootEntries()).toEqual(['Archive', 'Sales']);
    });

    it('the focused folder, with the input as its first entry', () => {
        add('folder', 'Sales');
        row('Sales').click();
        add('composite', 'Order');

        tree.startCreating('folder', { returnFocusTo: button });
        expect(folderEntries('Sales')).toEqual(['<input>', 'Order']);
    });

    it('the focused folder, keeping its entries sorted', () => {
        add('folder', 'Sales');
        row('Sales').click();
        add('composite', 'Zeta');
        add('composite', 'Alpha');
        expect(folderEntries('Sales')).toEqual(['Alpha', 'Zeta']);
        expect(rootEntries()).toEqual(['Sales']);
    });

    it('the folder of the focused item', () => {
        add('folder', 'Sales');
        row('Sales').click();
        add('composite', 'Order');
        row('Order').click();

        add('composite', 'Invoice');
        expect(folderEntries('Sales')).toEqual(['Invoice', 'Order']);
    });

    it('a collapsed focused folder, which is expanded to show the input', () => {
        add('folder', 'Sales');
        row('Sales').click(); // expands
        row('Sales').click(); // collapses, still focused

        tree.startCreating('composite', { returnFocusTo: button });
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
        expect(folderEntries('Sales')).toEqual(['<input>']);
    });

    it('the same folder for several entries in a row', () => {
        add('folder', 'Sales');
        row('Sales').click();
        add('composite', 'First');
        add('composite', 'Second');
        expect(folderEntries('Sales')).toEqual(['First', 'Second']);
    });

    it('the root again after clicking empty space in the tree', () => {
        add('folder', 'Sales');
        row('Sales').click();
        container.click();

        add('folder', 'Archive');
        expect(rootEntries()).toEqual(['Archive', 'Sales']);
    });
});

describe('mouse', () => {
    it('clicking an item selects it, and only it', () => {
        add('composite', 'Alpha');
        add('composite', 'Beta');
        row('Alpha').click();
        expect(treeItem('Alpha').getAttribute('aria-selected')).toBe('true');
        expect(treeItem('Beta').getAttribute('aria-selected')).toBe('false');
    });

    it('clicking an item focuses it', () => {
        add('composite', 'Alpha');
        row('Alpha').click();
        expect(document.activeElement).toBe(treeItem('Alpha'));
        expect(treeItem('Alpha').tabIndex).toBe(0);
    });

    it('clicking a folder toggles it', () => {
        add('folder', 'Sales');
        row('Sales').click();
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
        row('Sales').click();
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('false');
    });

    it('clicking "Empty" does not toggle its folder', () => {
        add('folder', 'Sales');
        row('Sales').click();
        treeItem('Sales').querySelector<HTMLElement>('.folder-tree--folder-empty')!.click();
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
    });

    it('clicking empty space clears the selection', () => {
        add('composite', 'Alpha');
        row('Alpha').click();
        container.click();
        expect(treeItem('Alpha').getAttribute('aria-selected')).toBe('false');
    });
});

describe('keyboard', () => {
    beforeEach(() => {
        add('folder', 'Sales');
        add('composite', 'Alpha');
        add('composite', 'Beta');
        treeItem('Sales').focus();
    });

    const focusedName = () => document.activeElement?.getAttribute('aria-label');

    it('ArrowDown and ArrowUp move between items', () => {
        press(treeItem('Sales'), 'ArrowDown');
        expect(focusedName()).toBe('Alpha, Composite, unsaved');
        press(treeItem('Alpha'), 'ArrowUp');
        expect(focusedName()).toBe('Sales, Folder');
    });

    it('ArrowUp on the first item and ArrowDown on the last stay put', () => {
        press(treeItem('Sales'), 'ArrowUp');
        expect(focusedName()).toBe('Sales, Folder');
        treeItem('Beta').focus();
        press(treeItem('Beta'), 'ArrowDown');
        expect(focusedName()).toBe('Beta, Composite, unsaved');
    });

    it('Home and End move to the first and last item', () => {
        press(treeItem('Sales'), 'End');
        expect(focusedName()).toBe('Beta, Composite, unsaved');
        press(treeItem('Beta'), 'Home');
        expect(focusedName()).toBe('Sales, Folder');
    });

    it('moving focus moves the single Tab stop', () => {
        press(treeItem('Sales'), 'ArrowDown');
        expect(treeItems().map(li => li.tabIndex)).toEqual([-1, 0, -1]);
    });

    it('ArrowRight opens a closed folder', () => {
        press(treeItem('Sales'), 'ArrowRight');
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
        expect(focusedName()).toBe('Sales, Folder');
    });

    it('ArrowRight on an open folder moves to its first child', () => {
        row('Sales').click();
        add('composite', 'Inside');
        treeItem('Sales').focus();
        press(treeItem('Sales'), 'ArrowRight');
        expect(focusedName()).toBe('Inside, Composite, unsaved');
    });

    it('ArrowLeft closes an open folder', () => {
        press(treeItem('Sales'), 'ArrowRight');
        press(treeItem('Sales'), 'ArrowLeft');
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('false');
    });

    it('ArrowLeft on a nested item moves to its folder', () => {
        row('Sales').click();
        add('composite', 'Inside');
        treeItem('Inside').focus();
        press(treeItem('Inside'), 'ArrowLeft');
        expect(focusedName()).toBe('Sales, Folder');
    });

    it('Enter and Space select the focused item', () => {
        press(treeItem('Alpha'), 'Enter');
        expect(treeItem('Alpha').getAttribute('aria-selected')).toBe('true');
        press(treeItem('Beta'), ' ');
        expect(treeItem('Beta').getAttribute('aria-selected')).toBe('true');
        expect(treeItem('Alpha').getAttribute('aria-selected')).toBe('false');
    });

    it('Enter toggles a folder', () => {
        press(treeItem('Sales'), 'Enter');
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
    });

    it('a focused item becomes where new entries go', () => {
        press(treeItem('Sales'), 'ArrowRight'); // focuses and opens Sales
        add('composite', 'Inside');
        expect(folderEntries('Sales')).toEqual(['Inside']);
    });
});

describe('opening an entry', () => {
    let opened: string[];

    beforeEach(() => {
        opened = [];
        tree = new FolderTree(container, {
            label: 'Schema',
            kinds: ['folder', 'composite', 'enumeration'],
            emptyMessage: 'Nothing yet.',
            onOpen: item => opened.push(item.name),
        });
        add('folder', 'Sales');
        add('composite', 'Order');
    });

    it('does not happen just because an entry was created', () => {
        expect(opened).toEqual([]);
    });

    it('happens when an entry is clicked', () => {
        row('Order').click();
        expect(opened).toEqual(['Order']);
    });

    it('happens on Enter and Space', () => {
        press(treeItem('Order'), 'Enter');
        press(treeItem('Order'), ' ');
        expect(opened).toEqual(['Order', 'Order']);
    });

    it('never happens for a folder, which toggles instead', () => {
        row('Sales').click();
        press(treeItem('Sales'), 'Enter');
        expect(opened).toEqual([]);
    });

    it('does not happen on arrow keys, which only move focus', () => {
        press(treeItem('Sales'), 'ArrowDown');
        expect(opened).toEqual([]);
    });
});

describe('select', () => {
    const selected = () => treeItems().filter(li => li.getAttribute('aria-selected') === 'true').map(li => li.dataset.id);
    const idOf = (name: string) => treeItem(name).dataset.id!;

    it('highlights the item, and only it', () => {
        add('composite', 'Order');
        add('enumeration', 'Status');
        tree.select(idOf('Order'));
        expect(selected()).toEqual([idOf('Order')]);
    });

    it('expands the collapsed folders around the item, so it can be seen', () => {
        add('folder', 'Sales');
        press(treeItem('Sales'), 'ArrowRight'); // focuses and opens Sales, so the next entries go inside it
        add('folder', 'Inner');
        press(treeItem('Inner'), 'ArrowRight');
        add('composite', 'Order');
        const orderId = idOf('Order');
        press(treeItem('Sales'), 'ArrowLeft'); // closes Sales: Order is hidden

        tree.select(orderId);
        expect(treeItem('Sales').getAttribute('aria-expanded')).toBe('true');
        expect(treeItem('Inner').getAttribute('aria-expanded')).toBe('true');
        expect(selected()).toEqual([orderId]);
    });

    it('clears the highlight for an id that is not in this tree, or null', () => {
        add('composite', 'Order');
        tree.select(idOf('Order'));
        tree.select('Other-Tree-item-1');
        expect(selected()).toEqual([]);
        tree.select(idOf('Order'));
        tree.select(null);
        expect(selected()).toEqual([]);
    });

    it('does not take keyboard focus away from where it is', () => {
        add('composite', 'Order');
        button.focus();
        tree.select(idOf('Order'));
        expect(document.activeElement).toBe(button);
    });
});

describe('discardChanges', () => {
    const idOf = (name: string) => treeItem(name).dataset.id!;

    it('removes a new entry from the tree', () => {
        add('composite', 'Order');
        add('enumeration', 'Status');
        tree.discardChanges(idOf('Order'));
        expect(rootEntries()).toEqual(['Status']);
    });

    it('shows the empty message once the last entry is gone', () => {
        add('composite', 'Order');
        tree.discardChanges(idOf('Order'));
        expect(container.textContent).toBe('Nothing yet.');
    });

    it('ignores an id that is not in this tree', () => {
        add('composite', 'Order');
        tree.discardChanges('Other-Tree-item-1');
        expect(rootEntries()).toEqual(['Order']);
    });

    it('keeps new entries going into the folder the removed entry was in', () => {
        add('folder', 'Sales');
        press(treeItem('Sales'), 'ArrowRight'); // focuses and opens Sales
        add('composite', 'Order');
        row('Order').click(); // focuses Order
        tree.discardChanges(idOf('Order'));
        add('enumeration', 'Status');
        expect(folderEntries('Sales')).toEqual(['Status']);
    });
});
