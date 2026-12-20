// @vitest-environment jsdom
// The whole loop, on jsdom's simulated page: the views, the store and the services working together.
// It checks which actions the views send for what the user does, and that the page and the keyboard focus follow
// the state. The rules themselves are tested in state/update-application-state.test.ts; layout and real dragging,
// in the Playwright suite (tests/).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TreeItemKind } from './domain/tree-item-kinds';
import {
    DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS,
} from './services/state-following/folder-auto-opening-service';
import { startApplication } from './start-application';
import type { ApplicationStore } from './state/application-store';
import { getAddTreeItemButtonId, getNewTreeItemNameInputId } from './state/focus-request-element-ids';
import { APPLICATION_ELEMENT_ID } from './views/application-view';
import { getFolderTreeId } from './views/folder-tree-view';
import { MAIN_PANEL_ID } from './views/main-panel-view';
import { NAVIGATION_PANEL_ID } from './views/navigation-panel-view';

/** Shorter to read in the tests about the timer */
const DELAY = DELAY_BEFORE_OPENING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS;

/** The store of the application started for the current test. Each test gets a new one. */
let store: ApplicationStore;

/**
 * Says "the browser gave the observed elements another size" to the application started for the current test.
 * Each test gets a new one, from `createResizeObserverControlledByTheTest`.
 */
let tellObserversThatSizesChanged: () => void;

/**
 * jsdom lays nothing out, so it has no ResizeObserver. This makes one that stands in for it: a class that
 * does nothing by itself, and a function with which the test plays the browser's part.
 *
 * Each call returns a new class with its own list of observers. A test that gets its own class can only
 * reach the observers that were created during that test: nothing is shared between two tests, so there is
 * nothing to empty between them.
 */
function createResizeObserverControlledByTheTest() {
    /** What each observer created from the class below asked to be called with, when a size changes. */
    const callbacksOfObserversCreatedFromThisClass: Array<() => void> = [];

    class ResizeObserverControlledByTheTest {
        constructor(callback: () => void) {
            callbacksOfObserversCreatedFromThisClass.push(callback);
        }

        // The real ones say which elements to watch. The test decides when sizes change, whatever the element.
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    }

    return {
        ResizeObserverControlledByTheTest,
        tellObserversThatSizesChanged: () => callbacksOfObserversCreatedFromThisClass.forEach(callback => callback()),
    };
}

beforeEach(() => {
    const resizeObserverOfThisTest = createResizeObserverControlledByTheTest();
    tellObserversThatSizesChanged = resizeObserverOfThisTest.tellObserversThatSizesChanged;
    vi.stubGlobal('ResizeObserver', resizeObserverOfThisTest.ResizeObserverControlledByTheTest);

    document.body.innerHTML = `<div id="${APPLICATION_ELEMENT_ID}"></div>`;
    store = startApplication(document.getElementById(APPLICATION_ELEMENT_ID)!);
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

// ---------------------------------------------------------------------------------------------------------------------
// Helpers. They find elements of the Schema layer, which is the one on screen, and do what a user does to them.
// ---------------------------------------------------------------------------------------------------------------------

const getNameInput = () => document.getElementById(getNewTreeItemNameInputId('Schema')) as HTMLInputElement | null;
const getAddTreeItemButton = (treeItemKind: TreeItemKind) =>
    document.getElementById(getAddTreeItemButtonId('Schema', treeItemKind))!;
const getSchemaTreeElement = () => document.getElementById(getFolderTreeId('Schema'))!;

/** Adds a tree item the way a user does: the "+" button, the name, Enter. */
function addTreeItem(treeItemKind: TreeItemKind, name: string): void {
    getAddTreeItemButton(treeItemKind).click();
    getNameInput()!.value = name;
    pressKey(getNameInput()!, 'Enter');
}

/** The <li> of the tree item with this name. */
function getTreeItem(name: string): HTMLElement {
    const treeItem = Array.from(document.querySelectorAll<HTMLElement>('[role="treeitem"]'))
        .find(element => element.getAttribute('aria-label')?.startsWith(`${name}, `));
    if (!treeItem) {
        throw new Error(`No tree item named "${name}"`);
    }
    return treeItem;
}

/** The row of the tree item with this name: the part of the item that is clicked and dragged. */
const getTreeItemRow = (name: string) => getTreeItem(name).querySelector<HTMLElement>(':scope > .folder-tree--row')!;

/** The names shown in the Schema tree, from top to bottom. */
const getVisibleTreeItemNames = () => Array.from(getSchemaTreeElement().querySelectorAll('[role="treeitem"]'))
    .map(element => element.querySelector('.folder-tree--name')!.textContent);

/**
 * Presses a key on an element. Returns whether the page took the key for itself (it called preventDefault),
 * which means that the browser must not act on it too.
 */
function pressKey(target: Element, key: string, modifiers: KeyboardEventInit = {}): boolean {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

/** Sends a drag event to an element. jsdom has no DragEvent, so a plain event is given the one property the views use. */
function sendDragEvent(eventType: string, target: Element): Event {
    const event = new Event(eventType, { bubbles: true, cancelable: true });
    Object.assign(event, { dataTransfer: { setData: () => {}, effectAllowed: 'none', dropEffect: 'none' } });
    target.dispatchEvent(event);
    return event;
}

// ---------------------------------------------------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------------------------------------------------


describe('the page', () => {
    it('is drawn from the state as soon as it starts', () => {
        expect(getSchemaTreeElement().textContent).toBe('No schema items yet.');
        expect(document.querySelector('.tab-panel_main')?.textContent).toBe('No entry open.');
    });

    it('follows every action', () => {
        addTreeItem('composite', 'Order');
        expect(getVisibleTreeItemNames()).toEqual(['Order']);
        expect(document.querySelector('.tab-panel_main [role="tab"]')?.getAttribute('aria-label')).toBe('Order, Composite, unsaved');
    });

    it('moves the keyboard focus where the action asks', () => {
        getAddTreeItemButton('composite').click();
        expect(document.activeElement).toBe(getNameInput());
        getNameInput()!.value = 'Order';
        pressKey(getNameInput()!, 'Enter');
        expect(document.activeElement).toBe(getAddTreeItemButton('composite'));
    });

    it('keeps the text being typed when it is redrawn', () => {
        addTreeItem('composite', 'Order');
        getAddTreeItemButton('enumeration').click();
        getNameInput()!.value = 'order';
        pressKey(getNameInput()!, 'Enter');
        expect(document.querySelector('.folder-tree--error-message')?.textContent).toBe('"order" already exists in this folder.');
        expect(getNameInput()!.value).toBe('order');
        expect(document.activeElement).toBe(getNameInput());
    });

    it('gives a new name input no text left from the one before', () => {
        getAddTreeItemButton('composite').click();
        getNameInput()!.value = 'Unfinished';
        getAddTreeItemButton('folder').click();
        expect(getNameInput()!.value).toBe('');
    });
});

describe('keys in the tree', () => {
    beforeEach(() => {
        addTreeItem('composite', 'Alpha');
        addTreeItem('composite', 'Beta');
        getTreeItem('Alpha').focus();
    });

    it('move the focus, and are not left to the browser', () => {
        expect(pressKey(getTreeItem('Alpha'), 'ArrowDown')).toBe(true);
        expect(document.activeElement).toBe(getTreeItem('Beta'));
    });

    it('are left to the browser when Ctrl, Alt or the Meta key is held', () => {
        for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
            expect(pressKey(getTreeItem('Alpha'), 'ArrowDown', { [modifier]: true })).toBe(false);
            expect(pressKey(getTreeItem('Alpha'), 'Enter', { [modifier]: true })).toBe(false);
        }
        expect(document.activeElement).toBe(getTreeItem('Alpha'));
    });

    it('toggle a folder once, however long Enter or Space is held', () => {
        addTreeItem('folder', 'Box');
        getTreeItem('Box').focus();
        pressKey(getTreeItem('Box'), 'Enter');
        expect(pressKey(getTreeItem('Box'), 'Enter', { repeat: true })).toBe(true); // taken, so the page doesn't scroll
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
        pressKey(getTreeItem('Box'), ' ', { repeat: true });
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('are left alone when they mean nothing in a tree', () => {
        expect(pressKey(getTreeItem('Alpha'), 'a')).toBe(false);
    });

    it('typed in the name input do not move through the tree', () => {
        addTreeItem('folder', 'Box');
        getTreeItemRow('Box').click(); // opens Box, and new tree items go into it
        addTreeItem('composite', 'Inside');
        getAddTreeItemButton('composite').click(); // the input is inside Box now, next to Inside
        const stateBefore = store.getCurrentState();

        expect(pressKey(getNameInput()!, 'ArrowLeft')).toBe(false); // would close Box, if the tree took it
        expect(pressKey(getNameInput()!, 'ArrowDown')).toBe(false);
        expect(pressKey(getNameInput()!, ' ')).toBe(false);
        expect(store.getCurrentState()).toBe(stateBefore);
    });
});

describe('keys in the name input', () => {
    beforeEach(() => getAddTreeItemButton('composite').click());

    it('Enter adds the tree item, Escape gives up', () => {
        getNameInput()!.value = 'Order';
        pressKey(getNameInput()!, 'Enter');
        expect(getVisibleTreeItemNames()).toEqual(['Order']);

        getAddTreeItemButton('composite').click();
        pressKey(getNameInput()!, 'Escape');
        expect(getNameInput()).toBeNull();
        expect(getVisibleTreeItemNames()).toEqual(['Order']);
    });

    it('Enter and Escape that confirm or cancel what an IME is composing do neither', () => {
        getNameInput()!.value = 'ちゅ';
        expect(pressKey(getNameInput()!, 'Enter', { isComposing: true })).toBe(false);
        expect(pressKey(getNameInput()!, 'Escape', { isComposing: true })).toBe(false);
        expect(getVisibleTreeItemNames()).toEqual([]);
        expect(getNameInput()!.value).toBe('ちゅ');
    });

    it('Enter held after the tree item is added does not press the "+" button again', () => {
        getNameInput()!.value = 'Order';
        pressKey(getNameInput()!, 'Enter');
        expect(document.activeElement).toBe(getAddTreeItemButton('composite'));
        expect(pressKey(getAddTreeItemButton('composite'), 'Enter', { repeat: true })).toBe(true); // taken: the browser won't click
        expect(pressKey(getAddTreeItemButton('composite'), 'Enter')).toBe(false); // a new press is the button's to handle
    });

    it('any other key held on a "+" button is left to the browser: a held Tab goes on through the page', () => {
        expect(pressKey(getAddTreeItemButton('composite'), 'Tab', { repeat: true })).toBe(false);
        expect(pressKey(getAddTreeItemButton('composite'), 'Tab', { repeat: true, shiftKey: true })).toBe(false);
    });

    it('Enter held a moment too long on a "+" button does not submit the name before any is typed', () => {
        pressKey(getNameInput()!, 'Enter', { repeat: true });
        expect(getNameInput()!.getAttribute('aria-invalid')).toBeNull();
        expect(document.querySelector('.folder-tree--error-message')?.textContent).toBe('');

        pressKey(getNameInput()!, 'Enter'); // a press of its own does submit, and an empty name is refused
        expect(document.querySelector('.folder-tree--error-message')?.textContent).toBe('Enter a name.');
    });

    it('the Enter that confirms an IME character in Safari, which no longer says it is composing, adds nothing', () => {
        getNameInput()!.value = 'ちゅ';
        pressKey(getNameInput()!, 'Enter', { isComposing: false, keyCode: 229 });
        expect(getVisibleTreeItemNames()).toEqual([]);
        expect(getNameInput()!.value).toBe('ちゅ');
    });
});

describe('leaving the name input', () => {
    const sendMouseEvent = (eventType: 'mousedown' | 'mouseup') =>
        document.body.dispatchEvent(new MouseEvent(eventType, { bubbles: true }));

    beforeEach(() => {
        addTreeItem('composite', 'Order');
        getAddTreeItemButton('composite').click();
        getNameInput()!.value = 'Unfinished';
    });

    it('with the keyboard gives up the name at once', () => {
        getAddTreeItemButton('folder').focus();
        expect(getNameInput()).toBeNull();
    });

    it('with a click gives up the name once the click is over, so that the click lands on what was pressed', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getTreeItem('Order').focus(); // what the browser does on a press: the input loses the focus
        expect(getNameInput()).not.toBeNull();

        sendMouseEvent('mouseup');
        getTreeItemRow('Order').click();
        expect(getNameInput()).not.toBeNull(); // the click was handled with the rows still where they were
        vi.runAllTimers();
        expect(getNameInput()).toBeNull();
        expect(getTreeItem('Order').getAttribute('aria-selected')).toBe('true');
    });

    it('for its own "+" button keeps the input, and what was typed', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getAddTreeItemButton('composite').focus();
        sendMouseEvent('mouseup');
        getAddTreeItemButton('composite').click();
        vi.runAllTimers();
        expect(getNameInput()?.value).toBe('Unfinished');
        expect(document.activeElement).toBe(getNameInput());
    });

    it('for another "+" button names a tree item of that kind instead', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getAddTreeItemButton('folder').focus();
        sendMouseEvent('mouseup');
        getAddTreeItemButton('folder').click();
        vi.runAllTimers();
        expect(getNameInput()?.getAttribute('aria-label')).toBe('New folder name');
        expect(getNameInput()?.value).toBe('');
    });

    it('with a click that closes the folder the input is in gives up the name too', () => {
        vi.useFakeTimers();
        pressKey(getNameInput()!, 'Escape');
        addTreeItem('folder', 'Box');
        getTreeItemRow('Box').click(); // opens Box: the next tree item goes into it
        getAddTreeItemButton('composite').click();
        expect(getTreeItem('Box').contains(getNameInput())).toBe(true);

        sendMouseEvent('mousedown');
        getTreeItem('Box').focus();
        sendMouseEvent('mouseup');
        getTreeItemRow('Box').click(); // closes Box: the input leaves the page with what Box contains
        vi.runAllTimers();
        expect(store.getCurrentState().treeByLayer.Schema.newTreeItemBeingNamed).toBeNull();

        getTreeItemRow('Box').click(); // opens Box again
        expect(getNameInput()).toBeNull();
    });

    it('after a tree item was dropped into a folder, still gives up the name at once when left with the keyboard', () => {
        pressKey(getNameInput()!, 'Escape');
        addTreeItem('folder', 'Box');

        // A whole drag and drop, as the browser reports it: no "mouseup", and the "dragend" goes to the row
        // that was dragged, which the drop has taken out of the page
        const draggedRow = getTreeItemRow('Order');
        sendMouseEvent('mousedown');
        sendDragEvent('dragstart', draggedRow);
        sendDragEvent('dragover', getTreeItemRow('Box'));
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(draggedRow.isConnected).toBe(false);
        sendDragEvent('dragend', draggedRow);

        getAddTreeItemButton('composite').click();
        getAddTreeItemButton('folder').focus(); // Shift+Tab, say
        expect(getNameInput()).toBeNull();
    });

    it('is given up at once after the context menu was opened, even on a system that sends no "mouseup" for it', () => {
        sendMouseEvent('mousedown');
        document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
        getAddTreeItemButton('folder').focus();
        expect(getNameInput()).toBeNull();
    });

    it('for a drag gives up the name when the drag ends', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getTreeItem('Order').focus();
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(getNameInput()).not.toBeNull();
        sendDragEvent('dragend', getTreeItemRow('Order'));
        vi.runAllTimers();
        expect(getNameInput()).toBeNull();
    });
});

describe('keys on an entry tab', () => {
    const getEntryTabs = () => Array.from(document.querySelectorAll<HTMLElement>('.tab-panel_main [role="tab"]'));
    const getEntryTabNames = () => getEntryTabs().map(tab => tab.textContent);

    beforeEach(() => {
        addTreeItem('composite', 'Alpha');
        addTreeItem('composite', 'Beta');
        addTreeItem('composite', 'Gamma');
    });

    it('Delete closes the tab', () => {
        pressKey(getEntryTabs()[1]!, 'Delete');
        expect(getEntryTabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('Backspace does too: it is the key that Mac keyboards label "delete"', () => {
        pressKey(getEntryTabs()[1]!, 'Backspace');
        expect(getEntryTabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('a held Delete closes one tab, not the ones the focus moves to', () => {
        pressKey(getEntryTabs()[2]!, 'Delete');
        expect(document.activeElement).toBe(getEntryTabs()[1]);
        expect(pressKey(getEntryTabs()[1]!, 'Delete', { repeat: true })).toBe(true);
        expect(getEntryTabNames()).toEqual(['Alpha', 'Beta']);
    });

    it('the arrow keys, Home and End select another tab and move the focus to it', () => {
        pressKey(getEntryTabs()[2]!, 'ArrowRight');
        expect(document.activeElement).toBe(getEntryTabs()[0]);
        expect(getEntryTabs()[0]!.getAttribute('aria-selected')).toBe('true');
        pressKey(getEntryTabs()[0]!, 'End');
        expect(document.activeElement).toBe(getEntryTabs()[2]);
        expect(pressKey(getEntryTabs()[2]!, 'Home', { ctrlKey: true })).toBe(false);
        expect(document.activeElement).toBe(getEntryTabs()[2]);
    });
});

describe('dragging', () => {
    beforeEach(() => {
        addTreeItem('folder', 'Box');
        addTreeItem('composite', 'Order');
    });

    it('starts when a row is dragged', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).not.toBeNull();
    });

    it('does not start when what is dragged is text selected in a row', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order').querySelector('.folder-tree--name')!.firstChild as unknown as Element);
        sendDragEvent('dragstart', getTreeItemRow('Order').querySelector('.folder-tree--name')!);
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).toBeNull();
    });

    it('allows a drop only where the tree item can go', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(sendDragEvent('dragover', getTreeItemRow('Box')).defaultPrevented).toBe(true);
        expect(sendDragEvent('dragover', getTreeItemRow('Order')).defaultPrevented).toBe(false); // the root folder: where it already is
    });

    it('ignores what is dragged in from outside the tree', () => {
        expect(sendDragEvent('dragover', getTreeItemRow('Box')).defaultPrevented).toBe(false);
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(getTreeItem('Order').parentElement?.getAttribute('role')).toBe('tree');
    });

    it('moves the tree item into the folder it is dropped on, and nowhere else on the way up', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(getTreeItem('Order').parentElement?.closest('[role="treeitem"]')).toBe(getTreeItem('Box'));
        expect(document.activeElement).toBe(getTreeItem('Order'));
    });

    it('ends when the browser says so, even if the dragged row has left the page meanwhile', () => {
        const draggedRow = getTreeItemRow('Order');
        sendDragEvent('dragstart', draggedRow);
        draggedRow.remove(); // an event sent to an element out of the page reaches that element only
        sendDragEvent('dragend', draggedRow);
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).toBeNull();
    });

    describe('onto a folder that has a tree item of that name', () => {
        const getRefusedDropExplanation = () => document.querySelector('.folder-tree--refused-drop-explanation');

        // Box (open)
        // └─ Order   <- the one that is dragged
        // Order
        beforeEach(() => {
            getTreeItemRow('Box').click(); // opens Box, and the next tree item goes into it
            addTreeItem('composite', 'Order');
        });
        const getOrderInsideBox = () => getTreeItem('Box').querySelector<HTMLElement>('[role="treeitem"]')!;
        const getRowOfOrderInsideBox = () => getOrderInsideBox().querySelector<HTMLElement>('.folder-tree--row')!;

        /** Ends the drag with the pointer over the tree. (For jsdom, the tree is a box of no size at 0,0.) */
        const releaseDraggedRowInsideTree = (draggedRow: Element) =>
            draggedRow.dispatchEvent(new MouseEvent('dragend', { bubbles: true, clientX: 0, clientY: 0 }));

        it('explains the refusal, and takes the explanation away, without rebuilding the row being dragged', () => {
            const draggedRow = getRowOfOrderInsideBox();
            sendDragEvent('dragstart', draggedRow);

            sendDragEvent('dragover', getSchemaTreeElement()); // over the root folder, which has an "Order"
            expect(getRefusedDropExplanation()?.textContent).toBe('"Order" already exists in this folder.');
            expect(getRowOfOrderInsideBox()).toBe(draggedRow);

            sendDragEvent('dragover', getTreeItemRow('Box')); // back over the folder it is in
            expect(getRefusedDropExplanation()).toBeNull();
            expect(getRowOfOrderInsideBox()).toBe(draggedRow);
        });

        it('keeps the keyboard focus on a tree item of the tree when the explanation goes away', () => {
            const draggedTreeItem = getOrderInsideBox();
            draggedTreeItem.focus();
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            releaseDraggedRowInsideTree(getRowOfOrderInsideBox());
            expect(getRefusedDropExplanation()).not.toBeNull();

            // The user does something else, which changes nothing but takes the explanation away:
            // the right arrow opens a folder, and this is an entry
            pressKey(draggedTreeItem, 'ArrowRight');
            expect(getRefusedDropExplanation()).toBeNull();
            expect(document.activeElement).toBe(draggedTreeItem);
        });

        it('hides the explanation while the dragged tree item is outside the tree', () => {
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            getSchemaTreeElement().dispatchEvent(new Event('dragleave', { bubbles: true }));
            expect(getRefusedDropExplanation()).toBeNull();
            expect(getSchemaTreeElement().classList.contains('folder-tree--drop-refused')).toBe(false);
        });

        it('keeps the explanation when a name is given up or the panels are measured right after the drag', () => {
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            releaseDraggedRowInsideTree(getRowOfOrderInsideBox());
            store.dispatch({ type: 'cancelNamingNewTreeItem', layer: 'Schema', returnFocusToAddTreeItemButton: false });
            store.dispatch({ type: 'recordMeasuredPanelWidths', navigationPanelWidth: 300, bothPanelsWidth: 1000 });
            expect(getRefusedDropExplanation()?.textContent).toBe('"Order" already exists in this folder.');
        });
    });

    it('opens a closed folder that the tree item rests on for a moment', () => {
        vi.useFakeTimers();
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        vi.advanceTimersByTime(DELAY - 1);
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
        vi.advanceTimersByTime(1);
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('keeps counting while the pointer rests, whatever else changes', () => {
        vi.useFakeTimers();
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        vi.advanceTimersByTime(DELAY - 1);
        sendDragEvent('dragover', getTreeItemRow('Box')); // the browser repeats the event
        store.dispatch({ type: 'recordMeasuredPanelWidths', navigationPanelWidth: 300, bothPanelsWidth: 1000 }); // e.g. the window was resized
        vi.advanceTimersByTime(1);
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
    });

    it('starts over when the pointer moves to another folder', () => {
        vi.useFakeTimers();
        addTreeItem('folder', 'Crate');
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        vi.advanceTimersByTime(DELAY - 1);
        sendDragEvent('dragover', getTreeItemRow('Crate'));
        vi.advanceTimersByTime(DELAY - 1);
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
        expect(getTreeItem('Crate').getAttribute('aria-expanded')).toBe('false');
        vi.advanceTimersByTime(1);
        expect(getTreeItem('Crate').getAttribute('aria-expanded')).toBe('true');
    });

    it('does not open a folder once the pointer has left the tree', () => {
        vi.useFakeTimers();
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        getSchemaTreeElement().dispatchEvent(new Event('dragleave', { bubbles: true }));
        vi.advanceTimersByTime(DELAY);
        expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
    });
});

describe('the widths of the panels', () => {
    /** jsdom gives every element a width of 0. This says what the browser would have measured. */
    const setWidthOnScreen = (elementId: string, widthInPixels: number) =>
        Object.defineProperty(document.getElementById(elementId), 'offsetWidth', { value: widthInPixels, configurable: true });

    it('are measured again whenever the browser gives a panel another size, whatever the reason', () => {
        setWidthOnScreen(NAVIGATION_PANEL_ID, 480);
        setWidthOnScreen(MAIN_PANEL_ID, 720);
        tellObserversThatSizesChanged();
        expect(store.getCurrentState().measuredPanelWidths).toEqual({ navigationPanel: 480, bothPanels: 1200 });
    });

    it('are measured again right after the user asks for another width, without waiting for the browser', () => {
        setWidthOnScreen(NAVIGATION_PANEL_ID, 480);
        setWidthOnScreen(MAIN_PANEL_ID, 720);
        tellObserversThatSizesChanged();

        const resizeHandle = document.querySelector('[role="separator"]')!;
        setWidthOnScreen(NAVIGATION_PANEL_ID, 496); // what the stylesheet will have made of the width asked for
        setWidthOnScreen(MAIN_PANEL_ID, 704);
        pressKey(resizeHandle, 'ArrowRight');
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBe(496);
        expect(store.getCurrentState().measuredPanelWidths).toEqual({ navigationPanel: 496, bothPanels: 1200 });
    });
});
