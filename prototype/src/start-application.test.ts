// @vitest-environment jsdom
// The whole loop, on jsdom's simulated page: what the views send for what the user does, and how the page follows
// the state. The rules themselves are tested in update.test.ts; layout and real dragging, in the Playwright suite.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addButtonId, nameInputId } from './state/page-element-ids';
import type { ItemKind } from './domain/item-kinds';
import { OPEN_FOLDER_AFTER_MS } from './services/folder-auto-opening-service';
import { start } from './start-application';
import type { AppState } from './state/application-state';
import type { Store } from './state/store';
import type { Action } from './state/update-application-state';

let store: Store<AppState, Action>;

beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    store = start(document.getElementById('app')!);
});

afterEach(() => {
    vi.useRealTimers();
});

// ----- Helpers -----

const nameInput = () => document.getElementById(nameInputId('Schema')) as HTMLInputElement | null;
const addButton = (kind: ItemKind) => document.getElementById(addButtonId('Schema', kind))!;

function add(kind: ItemKind, name: string): void {
    addButton(kind).click();
    nameInput()!.value = name;
    press(nameInput()!, 'Enter');
}

function treeItem(name: string): HTMLElement {
    const item = Array.from(document.querySelectorAll<HTMLElement>('[role="treeitem"]'))
        .find(element => element.getAttribute('aria-label')?.startsWith(`${name}, `));
    if (!item) {
        throw new Error(`No tree item named "${name}"`);
    }
    return item;
}

const row = (name: string) => treeItem(name).querySelector<HTMLElement>(':scope > .folder-tree--row')!;
const shownItems = () => Array.from(document.querySelectorAll('#Schema-Tree [role="treeitem"]'))
    .map(element => element.querySelector('.folder-tree--name')!.textContent);

/** Presses a key on the element, and says whether the page took it (so the browser must not act on it too). */
function press(target: Element, key: string, modifiers: KeyboardEventInit = {}): boolean {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

/** A drag event: jsdom has no DragEvent, so a plain event gets the one property the views use. */
function drag(type: string, target: Element): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { dataTransfer: { setData: () => {}, effectAllowed: 'none', dropEffect: 'none' } });
    target.dispatchEvent(event);
    return event;
}

// ----- Tests -----

describe('the page', () => {
    it('is drawn from the state as soon as it starts', () => {
        expect(document.querySelector('#Schema-Tree')?.textContent).toBe('No schema items yet.');
        expect(document.querySelector('.tab-panel_main')?.textContent).toBe('No entry open.');
    });

    it('follows every action', () => {
        add('composite', 'Order');
        expect(shownItems()).toEqual(['Order']);
        expect(document.querySelector('.tab-panel_main [role="tab"]')?.getAttribute('aria-label')).toBe('Order, Composite, unsaved');
    });

    it('moves the keyboard focus where the action asks', () => {
        addButton('composite').click();
        expect(document.activeElement).toBe(nameInput());
        nameInput()!.value = 'Order';
        press(nameInput()!, 'Enter');
        expect(document.activeElement).toBe(addButton('composite'));
    });

    it('keeps the text being typed when it is redrawn', () => {
        add('composite', 'Order');
        addButton('enumeration').click();
        nameInput()!.value = 'order';
        press(nameInput()!, 'Enter');
        expect(document.querySelector('.folder-tree--error')?.textContent).toBe('"order" already exists in this folder.');
        expect(nameInput()!.value).toBe('order');
        expect(document.activeElement).toBe(nameInput());
    });

    it('gives a new name input no text left from the one before', () => {
        addButton('composite').click();
        nameInput()!.value = 'Unfinished';
        addButton('folder').click();
        expect(nameInput()!.value).toBe('');
    });
});

describe('keys in the tree', () => {
    beforeEach(() => {
        add('composite', 'Alpha');
        add('composite', 'Beta');
        treeItem('Alpha').focus();
    });

    it('move the focus, and are not left to the browser', () => {
        expect(press(treeItem('Alpha'), 'ArrowDown')).toBe(true);
        expect(document.activeElement).toBe(treeItem('Beta'));
    });

    it('are left to the browser when Ctrl, Alt or the Meta key is held', () => {
        for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
            expect(press(treeItem('Alpha'), 'ArrowDown', { [modifier]: true })).toBe(false);
            expect(press(treeItem('Alpha'), 'Enter', { [modifier]: true })).toBe(false);
        }
        expect(document.activeElement).toBe(treeItem('Alpha'));
    });

    it('toggle a folder once, however long Enter or Space is held', () => {
        add('folder', 'Box');
        treeItem('Box').focus();
        press(treeItem('Box'), 'Enter');
        expect(press(treeItem('Box'), 'Enter', { repeat: true })).toBe(true); // taken, so the page doesn't scroll
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('true');
        press(treeItem('Box'), ' ', { repeat: true });
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('are left alone when they mean nothing in a tree', () => {
        expect(press(treeItem('Alpha'), 'a')).toBe(false);
    });

    it('typed in the name input do not move through the tree', () => {
        add('folder', 'Box');
        row('Box').click(); // opens Box, and new items go into it
        add('composite', 'Inside');
        addButton('composite').click(); // the input is inside Box now, next to Inside
        const state = store.state;

        expect(press(nameInput()!, 'ArrowLeft')).toBe(false); // would close Box, if the tree took it
        expect(press(nameInput()!, 'ArrowDown')).toBe(false);
        expect(press(nameInput()!, ' ')).toBe(false);
        expect(store.state).toBe(state);
    });
});

describe('keys in the name input', () => {
    beforeEach(() => addButton('composite').click());

    it('Enter adds the item, Escape gives up', () => {
        nameInput()!.value = 'Order';
        press(nameInput()!, 'Enter');
        expect(shownItems()).toEqual(['Order']);

        addButton('composite').click();
        press(nameInput()!, 'Escape');
        expect(nameInput()).toBeNull();
        expect(shownItems()).toEqual(['Order']);
    });

    it('Enter and Escape that confirm or cancel what an IME is composing do neither', () => {
        nameInput()!.value = 'ちゅ';
        expect(press(nameInput()!, 'Enter', { isComposing: true })).toBe(false);
        expect(press(nameInput()!, 'Escape', { isComposing: true })).toBe(false);
        expect(shownItems()).toEqual([]);
        expect(nameInput()!.value).toBe('ちゅ');
    });

    it('Enter held after the item is added does not press the "+" button again', () => {
        nameInput()!.value = 'Order';
        press(nameInput()!, 'Enter');
        expect(document.activeElement).toBe(addButton('composite'));
        expect(press(addButton('composite'), 'Enter', { repeat: true })).toBe(true); // taken: the browser won't click
        expect(press(addButton('composite'), 'Enter')).toBe(false); // a new press is the button's to handle
    });
});

describe('leaving the name input', () => {
    const mouse = (type: 'mousedown' | 'mouseup') => document.body.dispatchEvent(new MouseEvent(type, { bubbles: true }));

    beforeEach(() => {
        add('composite', 'Order');
        addButton('composite').click();
        nameInput()!.value = 'Unfinished';
    });

    it('with the keyboard gives up the name at once', () => {
        addButton('folder').focus();
        expect(nameInput()).toBeNull();
    });

    it('with a click gives up the name once the click is over, so that the click lands on what was pressed', () => {
        vi.useFakeTimers();
        mouse('mousedown');
        treeItem('Order').focus(); // what the browser does on a press: the input loses the focus
        expect(nameInput()).not.toBeNull();

        mouse('mouseup');
        row('Order').click();
        expect(nameInput()).not.toBeNull(); // the click was handled with the rows still where they were
        vi.runAllTimers();
        expect(nameInput()).toBeNull();
        expect(treeItem('Order').getAttribute('aria-selected')).toBe('true');
    });

    it('for its own "+" button keeps the input, and what was typed', () => {
        vi.useFakeTimers();
        mouse('mousedown');
        addButton('composite').focus();
        mouse('mouseup');
        addButton('composite').click();
        vi.runAllTimers();
        expect(nameInput()?.value).toBe('Unfinished');
        expect(document.activeElement).toBe(nameInput());
    });

    it('for another "+" button names an item of that kind instead', () => {
        vi.useFakeTimers();
        mouse('mousedown');
        addButton('folder').focus();
        mouse('mouseup');
        addButton('folder').click();
        vi.runAllTimers();
        expect(nameInput()?.getAttribute('aria-label')).toBe('New folder name');
        expect(nameInput()?.value).toBe('');
    });

    it('for a drag gives up the name when the drag ends', () => {
        vi.useFakeTimers();
        mouse('mousedown');
        treeItem('Order').focus();
        drag('dragstart', row('Order'));
        expect(nameInput()).not.toBeNull();
        drag('dragend', row('Order'));
        vi.runAllTimers();
        expect(nameInput()).toBeNull();
    });
});

describe('keys on an entry tab', () => {
    const entryTabs = () => Array.from(document.querySelectorAll<HTMLElement>('.tab-panel_main [role="tab"]'));
    const tabNames = () => entryTabs().map(tab => tab.textContent);

    beforeEach(() => {
        add('composite', 'Alpha');
        add('composite', 'Beta');
        add('composite', 'Gamma');
    });

    it('Delete closes the tab', () => {
        press(entryTabs()[1]!, 'Delete');
        expect(tabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('Backspace does too: it is the key that Mac keyboards label "delete"', () => {
        press(entryTabs()[1]!, 'Backspace');
        expect(tabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('a held Delete closes one tab, not the ones the focus moves to', () => {
        press(entryTabs()[2]!, 'Delete');
        expect(document.activeElement).toBe(entryTabs()[1]);
        expect(press(entryTabs()[1]!, 'Delete', { repeat: true })).toBe(true);
        expect(tabNames()).toEqual(['Alpha', 'Beta']);
    });

    it('the arrow keys, Home and End select another tab and move the focus to it', () => {
        press(entryTabs()[2]!, 'ArrowRight');
        expect(document.activeElement).toBe(entryTabs()[0]);
        expect(entryTabs()[0]!.getAttribute('aria-selected')).toBe('true');
        press(entryTabs()[0]!, 'End');
        expect(document.activeElement).toBe(entryTabs()[2]);
        expect(press(entryTabs()[2]!, 'Home', { ctrlKey: true })).toBe(false);
        expect(document.activeElement).toBe(entryTabs()[2]);
    });
});

describe('dragging', () => {
    beforeEach(() => {
        add('folder', 'Box');
        add('composite', 'Order');
    });

    it('starts when a row is dragged', () => {
        drag('dragstart', row('Order'));
        expect(store.state.trees.Schema.drag).not.toBeNull();
    });

    it('does not start when what is dragged is text selected in a row', () => {
        drag('dragstart', row('Order').querySelector('.folder-tree--name')!.firstChild as unknown as Element);
        drag('dragstart', row('Order').querySelector('.folder-tree--name')!);
        expect(store.state.trees.Schema.drag).toBeNull();
    });

    it('allows a drop only where the item can go', () => {
        drag('dragstart', row('Order'));
        expect(drag('dragover', row('Box')).defaultPrevented).toBe(true);
        expect(drag('dragover', row('Order')).defaultPrevented).toBe(false); // the top of the tree: where it already is
    });

    it('ignores what is dragged in from outside the tree', () => {
        expect(drag('dragover', row('Box')).defaultPrevented).toBe(false);
        drag('drop', row('Box'));
        expect(treeItem('Order').parentElement?.getAttribute('role')).toBe('tree');
    });

    it('moves the item into the folder it is dropped on, and nowhere else on the way up', () => {
        drag('dragstart', row('Order'));
        drag('dragover', row('Box'));
        drag('drop', row('Box'));
        expect(treeItem('Order').parentElement?.closest('[role="treeitem"]')).toBe(treeItem('Box'));
        expect(document.activeElement).toBe(treeItem('Order'));
    });

    it('opens a closed folder that the item rests on for a moment', () => {
        vi.useFakeTimers();
        drag('dragstart', row('Order'));
        drag('dragover', row('Box'));
        vi.advanceTimersByTime(OPEN_FOLDER_AFTER_MS - 1);
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('false');
        vi.advanceTimersByTime(1);
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('keeps counting while the pointer rests, whatever else changes', () => {
        vi.useFakeTimers();
        drag('dragstart', row('Order'));
        drag('dragover', row('Box'));
        vi.advanceTimersByTime(OPEN_FOLDER_AFTER_MS - 1);
        drag('dragover', row('Box')); // the browser repeats the event
        store.dispatch({ type: 'panelsMeasured', navigation: 300, available: 1000 }); // e.g. the window was resized
        vi.advanceTimersByTime(1);
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('starts over when the pointer moves to another folder', () => {
        vi.useFakeTimers();
        add('folder', 'Crate');
        drag('dragstart', row('Order'));
        drag('dragover', row('Box'));
        vi.advanceTimersByTime(OPEN_FOLDER_AFTER_MS - 1);
        drag('dragover', row('Crate'));
        vi.advanceTimersByTime(OPEN_FOLDER_AFTER_MS - 1);
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('false');
        expect(treeItem('Crate').getAttribute('aria-expanded')).toBe('false');
        vi.advanceTimersByTime(1);
        expect(treeItem('Crate').getAttribute('aria-expanded')).toBe('true');
    });

    it('does not open a folder once the pointer has left the tree', () => {
        vi.useFakeTimers();
        drag('dragstart', row('Order'));
        drag('dragover', row('Box'));
        document.getElementById('Schema-Tree')!.dispatchEvent(new Event('dragleave', { bubbles: true }));
        vi.advanceTimersByTime(OPEN_FOLDER_AFTER_MS);
        expect(treeItem('Box').getAttribute('aria-expanded')).toBe('false');
    });
});
