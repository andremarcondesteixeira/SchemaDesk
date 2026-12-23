// @vitest-environment jsdom
// The whole loop, on jsdom's simulated page: the views, the store and the services working together.
// It checks which actions the views send for what the user does, and that the page and the keyboard focus follow
// the state. The rules themselves are tested in state/update-application-state.test.ts; layout and real dragging,
// in the Playwright suite (tests/).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TreeItemKindByLayer } from './domain/layers';
import {
    DELAY_BEFORE_EXPANDING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS,
} from './services/state-following/folder-auto-expanding-service';
import { startApplication } from './start-application';
import type { ApplicationStore } from './state/application-store';
import { getAddTreeItemButtonId, getLayerTabId, getNewTreeItemNameInputId } from './state/focus-request-element-ids';
import { toPixelWidth } from './state/pixels';
import { APPLICATION_ELEMENT_ID } from './views/application-view';
import { getFolderTreeId } from './views/folder-tree-view';
import { MAIN_PANEL_ID } from './views/main-panel-view';
import { NAVIGATION_PANEL_ID } from './views/navigation-panel-view';

/** The store of the application started for the current test. Each test gets a new one. */
let store: ApplicationStore;

// ---------------------------------------------------------------------------------------------------------------------
// What jsdom does not do, and the tests do in its place. jsdom lays nothing out: no element has a size,
// nothing scrolls, and a pointer can't be captured.
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Says "the browser gave the observed elements another size" to the application started for the current test.
 * Each test gets a new one, from `createFakeResizeObserver`.
 */
let tellObserversThatSizesChanged: () => void;

/**
 * jsdom has no ResizeObserver. This makes one that stands in for it: a class that does nothing by itself,
 * and a function with which the test plays the browser's part.
 *
 * Each call returns a new class with its own list of observers. A test that gets its own class can only
 * reach the observers that were created during that test: nothing is shared between two tests, so there is
 * nothing to empty between them.
 */
function createFakeResizeObserver() {
    /** What each observer created from the class below asked to be called with, when a size changes. */
    const callbacksOfObserversCreatedFromThisClass: Array<() => void> = [];

    class FakeResizeObserver {
        constructor(callback: () => void) {
            callbacksOfObserversCreatedFromThisClass.push(callback);
        }

        // The real ones say which elements to watch. The test decides when sizes change, whatever the element.
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    }

    return {
        FakeResizeObserver,
        tellObserversThatSizesChanged: () => callbacksOfObserversCreatedFromThisClass.forEach(callback => callback()),
    };
}

/**
 * The width that the browser would have given each element on screen, by the id of the element.
 * (jsdom gives every element a width of 0.) An element that is not listed has a width of 0.
 */
let widthOnScreenByElementId: Map<string, number>;

/** The widths of the two panels when the application starts, and until a test gives them others. */
const NAVIGATION_PANEL_WIDTH_AT_START = 384;
const MAIN_PANEL_WIDTH_AT_START = 616;

/** Says what the browser would measure for the two panels from now on. */
function setPanelWidthsOnScreen(navigationPanelWidth: number, mainPanelWidth: number): void {
    widthOnScreenByElementId.set(NAVIGATION_PANEL_ID, navigationPanelWidth);
    widthOnScreenByElementId.set(MAIN_PANEL_ID, mainPanelWidth);
}

/** The elements that the application asked the browser to bring into sight, in the order it asked. */
let elementsScrolledIntoView: Element[];

/** The ids of the pointers that the application asked the browser to capture, in the order it asked. */
let idsOfCapturedPointers: number[];

beforeEach(() => {
    const fakeResizeObserver = createFakeResizeObserver();
    tellObserversThatSizesChanged = fakeResizeObserver.tellObserversThatSizesChanged;
    vi.stubGlobal('ResizeObserver', fakeResizeObserver.FakeResizeObserver);

    widthOnScreenByElementId = new Map();
    setPanelWidthsOnScreen(NAVIGATION_PANEL_WIDTH_AT_START, MAIN_PANEL_WIDTH_AT_START);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function getWidthOnScreen(this: HTMLElement) {
        return widthOnScreenByElementId.get(this.id) ?? 0;
    });

    // jsdom has neither of these two functions, so they are added for the test and taken away after it
    elementsScrolledIntoView = [];
    idsOfCapturedPointers = [];
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
        configurable: true,
        value: function rememberElementScrolledIntoView(this: Element) { elementsScrolledIntoView.push(this); },
    });
    Object.defineProperty(Element.prototype, 'setPointerCapture', {
        configurable: true,
        value: (pointerId: number) => { idsOfCapturedPointers.push(pointerId); },
    });

    document.body.innerHTML = `<div id="${APPLICATION_ELEMENT_ID}"></div>`;
    store = startApplication(getElementById(APPLICATION_ELEMENT_ID));
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    Reflect.deleteProperty(Element.prototype, 'setPointerCapture');
});

// ---------------------------------------------------------------------------------------------------------------------
// Helpers. They find elements of the Schema layer, which is the one on screen, and do what a user does to them.
// ---------------------------------------------------------------------------------------------------------------------

/** The element of the page with this id. Throws when the page has none. */
function getElementById(elementId: string): HTMLElement {
    const element = document.getElementById(elementId);
    if (!element) {
        throw new Error(`The test looks for the element with the id "${elementId}", and the page has none.`);
    }
    return element;
}

/**
 * The first HTML element that matches a CSS selector. Throws when there is none.
 *
 * @param container where to look. Left out, the whole page.
 */
function getElementBySelector(selector: string, container: ParentNode = document): HTMLElement {
    const element = container.querySelector(selector);
    if (!(element instanceof HTMLElement)) {
        throw new Error(`The test looks for an HTML element that matches "${selector}", and there is none where it looks.`);
    }
    return element;
}

/** Every HTML element of the page that matches a CSS selector, from top to bottom. */
function getAllElementsBySelector(selector: string): readonly HTMLElement[] {
    return Array.from(document.querySelectorAll(selector)).filter(element => element instanceof HTMLElement);
}

/** The name input of the Schema tree, or `null` while no tree item is being named. */
const findNameInput = () => document.getElementById(getNewTreeItemNameInputId('Schema'));

/** The name input of the Schema tree. Throws while no tree item is being named. */
function getNameInput(): HTMLInputElement {
    const nameInput = findNameInput();
    if (!(nameInput instanceof HTMLInputElement)) {
        throw new Error('The test looks for the name input of the Schema tree, and no tree item is being named there.');
    }
    return nameInput;
}

type SchemaTreeItemKind = TreeItemKindByLayer['Schema'];

const getAddTreeItemButton = (treeItemKind: SchemaTreeItemKind) => getElementById(getAddTreeItemButtonId('Schema', treeItemKind));
const getSchemaTreeElement = () => getElementById(getFolderTreeId('Schema'));

/** Adds a tree item the way a user does: the "+" button, the name, Enter. */
function addTreeItem(treeItemKind: SchemaTreeItemKind, name: string): void {
    getAddTreeItemButton(treeItemKind).click();
    getNameInput().value = name;
    pressKey(getNameInput(), 'Enter');
}

/** The <li> of the tree item with this name. Throws, saying what the trees show, when there is none. */
function getTreeItem(name: string): HTMLElement {
    const treeItems = getAllElementsBySelector('[role="treeitem"]');
    const treeItem = treeItems.find(element => element.getAttribute('aria-label')?.startsWith(`${name}, `));
    if (!treeItem) {
        const accessibleNamesShown = treeItems.map(element => `"${element.getAttribute('aria-label')}"`).join(', ');
        throw new Error(`The test looks for the tree item named "${name}", and the trees show: ${accessibleNamesShown || 'no tree item'}.`);
    }
    return treeItem;
}

/** The row of the tree item with this name: the part of the item that is clicked and dragged. */
const getTreeItemRow = (name: string) => getElementBySelector(':scope > .folder-tree--row', getTreeItem(name));

/** The names shown in the Schema tree, from top to bottom. */
const getVisibleTreeItemNames = () => Array.from(getSchemaTreeElement().querySelectorAll('[role="treeitem"]'))
    .map(treeItemElement => getElementBySelector('.folder-tree--name', treeItemElement).textContent);

/** The name of the folder that the tree item is shown in; `null` when it is directly in the root folder. */
const getNameOfFolderAround = (name: string) =>
    getTreeItem(name).parentElement?.closest('[role="treeitem"]')?.querySelector('.folder-tree--name')?.textContent ?? null;

/** What was last said to assistive technology: the text of the page's live region. */
const getAnnouncedText = () => getElementBySelector('[aria-live="polite"]').textContent;

/**
 * Presses a key on an element. Returns whether the page took the key for itself (it called preventDefault),
 * which means that the browser must not act on it too.
 */
function pressKey(target: Element, key: string, modifiers: KeyboardEventInit = {}): boolean {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
    target.dispatchEvent(event);
    return event.defaultPrevented;
}

/**
 * Sends a drag event to an element, or to a piece of text. jsdom has no DragEvent, so a plain event is given
 * the one property the views use.
 */
function sendDragEvent(eventType: string, target: EventTarget): Event {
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
        expect(getElementBySelector('.tab-panel_main').textContent).toBe('No entry open.');
    });

    it('follows every action', () => {
        addTreeItem('composite', 'Order');
        expect(getVisibleTreeItemNames()).toEqual(['Order']);
        expect(getElementBySelector('.tab-panel_main [role="tab"]').getAttribute('aria-label')).toBe('Order, Composite, unsaved');
    });

    it('moves the keyboard focus where the action asks', () => {
        getAddTreeItemButton('composite').click();
        expect(document.activeElement).toBe(getNameInput());
        getNameInput().value = 'Order';
        pressKey(getNameInput(), 'Enter');
        expect(document.activeElement).toBe(getAddTreeItemButton('composite'));
    });

    it('keeps the text being typed when it is redrawn', () => {
        addTreeItem('composite', 'Order');
        getAddTreeItemButton('enumeration').click();
        getNameInput().value = 'order';
        pressKey(getNameInput(), 'Enter');
        expect(getElementBySelector('.folder-tree--error-message').textContent).toBe('"order" already exists in this folder.');
        expect(getNameInput().value).toBe('order');
        expect(document.activeElement).toBe(getNameInput());
    });

    it('takes the error away as soon as the name is typed again', () => {
        getAddTreeItemButton('composite').click();
        pressKey(getNameInput(), 'Enter');
        expect(getElementBySelector('.folder-tree--error-message').textContent).toBe('Enter a name.');

        getNameInput().value = 'O';
        getNameInput().dispatchEvent(new Event('input', { bubbles: true }));
        expect(getElementBySelector('.folder-tree--error-message').textContent).toBe('');
    });

    it('gives a new name input no text left from the one before', () => {
        getAddTreeItemButton('composite').click();
        getNameInput().value = 'Unfinished';
        getAddTreeItemButton('folder').click();
        expect(getNameInput().value).toBe('');
    });

    it('says to assistive technology what it has just done, in a part of the page that was there from the start', () => {
        const liveRegionAtStart = getElementBySelector('[aria-live="polite"]');
        expect(getAnnouncedText()).toBe('');

        addTreeItem('composite', 'Order');
        expect(getAnnouncedText()).toBe('"Order" added to "Schema".');
        expect(getElementBySelector('[aria-live="polite"]')).toBe(liveRegionAtStart);
    });

    it('shows the tree of the other layer when its tab is clicked, and the arrow keys go from one layer tab to the other', () => {
        getElementById(getLayerTabId('Data')).click();
        expect(getElementById(getFolderTreeId('Data')).textContent).toBe('No data items yet.');
        expect(getElementById(getLayerTabId('Data')).getAttribute('aria-selected')).toBe('true');

        expect(pressKey(getElementById(getLayerTabId('Data')), 'ArrowLeft')).toBe(true);
        expect(getElementById(getLayerTabId('Schema')).getAttribute('aria-selected')).toBe('true');
        expect(document.activeElement).toBe(getElementById(getLayerTabId('Schema')));
    });
});

describe('a click in the tree', () => {
    beforeEach(() => {
        addTreeItem('folder', 'Box');
        addTreeItem('composite', 'Order');
    });

    it('on a row highlights the tree item; on the empty space of the tree, takes the highlight away', () => {
        getTreeItemRow('Order').click();
        expect(getTreeItem('Order').getAttribute('aria-selected')).toBe('true');

        getSchemaTreeElement().click();
        expect(getTreeItem('Order').getAttribute('aria-selected')).toBe('false');
    });

    it('on the "Empty" line of an expanded folder changes nothing', () => {
        getTreeItemRow('Box').click(); // expands Box
        const stateBefore = store.getCurrentState();
        getElementBySelector('.folder-tree--empty-folder-message').click();
        expect(store.getCurrentState()).toBe(stateBefore);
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
        getTreeItemRow('Box').click(); // expands Box, and new tree items go into it
        addTreeItem('composite', 'Inside');
        getAddTreeItemButton('composite').click(); // the input is inside Box now, next to Inside
        const stateBefore = store.getCurrentState();

        expect(pressKey(getNameInput(), 'ArrowLeft')).toBe(false); // would collapse Box, if the tree took it
        expect(pressKey(getNameInput(), 'ArrowDown')).toBe(false);
        expect(pressKey(getNameInput(), ' ')).toBe(false);
        expect(pressKey(getNameInput(), 'x', { ctrlKey: true })).toBe(false); // cuts the typed text, not Box
        expect(store.getCurrentState()).toBe(stateBefore);
    });
});

describe('moving a tree item with the keyboard', () => {
    const getCutTreeItemReminder = () => document.querySelector('.folder-tree--cut-tree-item-reminder');

    // Box
    // Crate
    // Order
    beforeEach(() => {
        addTreeItem('folder', 'Box');
        addTreeItem('folder', 'Crate');
        addTreeItem('composite', 'Order');
        getTreeItem('Order').focus();
    });

    it('Ctrl+X cuts the tree item: it is shown as cut, and a line under the tree says which keys move it', () => {
        expect(pressKey(getTreeItem('Order'), 'x', { ctrlKey: true })).toBe(true);
        expect(getTreeItem('Order').classList.contains('folder-tree--cut-tree-item')).toBe(true);
        expect(getCutTreeItemReminder()?.textContent).toBe(
            '"Order" is cut. Ctrl+V on a folder moves it there, Ctrl+Shift+V moves it to "Schema", Esc leaves it where it is.');
        expect(getAnnouncedText()).toBe(
            '"Order" is cut. Press Control+V on a folder to move it there, Control+Shift+V to move it to "Schema", '
            + 'or Escape to leave it where it is.');
    });

    it('Ctrl+V on a folder moves the cut tree item into it, and the focus follows the item', () => {
        pressKey(getTreeItem('Order'), 'x', { ctrlKey: true });
        expect(pressKey(getTreeItem('Box'), 'v', { ctrlKey: true })).toBe(true);
        expect(getNameOfFolderAround('Order')).toBe('Box');
        expect(document.activeElement).toBe(getTreeItem('Order'));
        expect(getTreeItem('Order').classList.contains('folder-tree--cut-tree-item')).toBe(false);
        expect(getCutTreeItemReminder()).toBeNull();
        expect(getAnnouncedText()).toBe('"Order" moved to "Box".');
    });

    it('Ctrl+V on an entry moves the cut tree item next to it: into the folder that the entry is in', () => {
        pressKey(getTreeItem('Order'), 'x', { ctrlKey: true });
        pressKey(getTreeItem('Box'), 'v', { ctrlKey: true }); // Order is in Box now
        pressKey(getTreeItem('Crate'), 'x', { ctrlKey: true });
        pressKey(getTreeItem('Order'), 'v', { ctrlKey: true });
        expect(getNameOfFolderAround('Crate')).toBe('Box');
    });

    it('Ctrl+Shift+V moves the cut tree item to the root folder, whatever tree item the key is pressed on', () => {
        pressKey(getTreeItem('Order'), 'x', { ctrlKey: true });
        pressKey(getTreeItem('Box'), 'v', { ctrlKey: true });
        expect(getNameOfFolderAround('Order')).toBe('Box');

        pressKey(getTreeItem('Order'), 'x', { ctrlKey: true });
        expect(pressKey(getTreeItem('Crate'), 'V', { ctrlKey: true, shiftKey: true })).toBe(true); // with Shift, the key is "V"
        expect(getNameOfFolderAround('Order')).toBeNull();
    });

    it('the Command key of a Mac does what Ctrl does', () => {
        pressKey(getTreeItem('Order'), 'x', { metaKey: true });
        pressKey(getTreeItem('Box'), 'v', { metaKey: true });
        expect(getNameOfFolderAround('Order')).toBe('Box');
    });

    it('Escape gives up: the tree item stays where it is, and is no longer cut', () => {
        pressKey(getTreeItem('Order'), 'x', { ctrlKey: true });
        pressKey(getTreeItem('Order'), 'Escape');
        expect(getCutTreeItemReminder()).toBeNull();
        expect(getAnnouncedText()).toBe('"Order" stays where it is.');

        pressKey(getTreeItem('Box'), 'v', { ctrlKey: true }); // nothing is cut any more
        expect(getNameOfFolderAround('Order')).toBeNull();
    });

    it('a held key cuts or moves once, and is still not left to the browser', () => {
        expect(pressKey(getTreeItem('Order'), 'x', { ctrlKey: true, repeat: true })).toBe(true);
        expect(getCutTreeItemReminder()).toBeNull();
    });

    it('with Alt held as well, the keys are left to the browser', () => {
        expect(pressKey(getTreeItem('Order'), 'x', { ctrlKey: true, altKey: true })).toBe(false);
        expect(getCutTreeItemReminder()).toBeNull();
    });

    it('a folder that has a tree item of that name refuses the move, and says why under its row', () => {
        getTreeItemRow('Box').click(); // expands Box, and the next tree item goes into it
        addTreeItem('composite', 'Order');
        const orderInRootFolder = getAllElementsBySelector('[role="tree"] > [role="treeitem"]')
            .find(treeItemElement => treeItemElement.getAttribute('aria-label') === 'Order, Composite, unsaved');
        expect(orderInRootFolder).toBeDefined();

        pressKey(getTreeItem('Crate'), 'x', { ctrlKey: true }); // any tree item: only what the key is pressed on matters
        pressKey(orderInRootFolder ?? getTreeItem('Order'), 'x', { ctrlKey: true });
        pressKey(getTreeItem('Box'), 'v', { ctrlKey: true });
        expect(getElementBySelector('.folder-tree--refused-drop-explanation', getTreeItem('Box')).textContent)
            .toBe('"Order" already exists in this folder.');
        expect(getAnnouncedText()).toBe('"Order" was not moved to "Box": "Order" already exists in this folder.');
        expect(getCutTreeItemReminder()).not.toBeNull(); // still cut: another folder can be tried
    });
});

describe('keys in the name input', () => {
    beforeEach(() => getAddTreeItemButton('composite').click());

    it('Enter adds the tree item, Escape gives up', () => {
        getNameInput().value = 'Order';
        pressKey(getNameInput(), 'Enter');
        expect(getVisibleTreeItemNames()).toEqual(['Order']);

        getAddTreeItemButton('composite').click();
        pressKey(getNameInput(), 'Escape');
        expect(findNameInput()).toBeNull();
        expect(getVisibleTreeItemNames()).toEqual(['Order']);
        expect(document.activeElement).toBe(getAddTreeItemButton('composite'));
    });

    it('Enter and Escape that confirm or cancel what an IME is composing do neither', () => {
        getNameInput().value = 'ちゅ';
        expect(pressKey(getNameInput(), 'Enter', { isComposing: true })).toBe(false);
        expect(pressKey(getNameInput(), 'Escape', { isComposing: true })).toBe(false);
        expect(getVisibleTreeItemNames()).toEqual([]);
        expect(getNameInput().value).toBe('ちゅ');
    });

    it('Enter held after the tree item is added does not press the "+" button again', () => {
        getNameInput().value = 'Order';
        pressKey(getNameInput(), 'Enter');
        expect(document.activeElement).toBe(getAddTreeItemButton('composite'));
        expect(pressKey(getAddTreeItemButton('composite'), 'Enter', { repeat: true })).toBe(true); // taken: the browser won't click
        expect(pressKey(getAddTreeItemButton('composite'), 'Enter')).toBe(false); // a new press is the button's to handle
    });

    it('any other key held on a "+" button is left to the browser: a held Tab goes on through the page', () => {
        expect(pressKey(getAddTreeItemButton('composite'), 'Tab', { repeat: true })).toBe(false);
        expect(pressKey(getAddTreeItemButton('composite'), 'Tab', { repeat: true, shiftKey: true })).toBe(false);
    });

    it('Enter held a moment too long on a "+" button does not submit the name before any is typed', () => {
        pressKey(getNameInput(), 'Enter', { repeat: true });
        expect(getNameInput().getAttribute('aria-invalid')).toBeNull();
        expect(getElementBySelector('.folder-tree--error-message').textContent).toBe('');

        pressKey(getNameInput(), 'Enter'); // a press of its own does submit, and an empty name is refused
        expect(getElementBySelector('.folder-tree--error-message').textContent).toBe('Enter a name.');
    });

    it('the Enter that confirms an IME character in Safari, which no longer says it is composing, adds nothing', () => {
        getNameInput().value = 'ちゅ';
        pressKey(getNameInput(), 'Enter', { isComposing: false, keyCode: 229 });
        expect(getVisibleTreeItemNames()).toEqual([]);
        expect(getNameInput().value).toBe('ちゅ');
    });
});

describe('leaving the name input', () => {
    const sendMouseEvent = (eventType: 'mousedown' | 'mouseup') =>
        document.body.dispatchEvent(new MouseEvent(eventType, { bubbles: true }));

    beforeEach(() => {
        addTreeItem('composite', 'Order');
        getAddTreeItemButton('composite').click();
        getNameInput().value = 'Unfinished';
    });

    it('with the keyboard gives up the name at once', () => {
        getAddTreeItemButton('folder').focus();
        expect(findNameInput()).toBeNull();
    });

    it('for another window or another browser tab keeps the name: it is still there when the user comes back', () => {
        vi.spyOn(document, 'hasFocus').mockReturnValue(false);
        getNameInput().blur(); // what the browser does to the focused element when its window is left
        expect(getNameInput().value).toBe('Unfinished');
    });

    it('is not what happens when something else than the name input loses the focus', () => {
        getTreeItem('Order').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        // An event can also be sent to a piece of text, which is not an element and has no id to look at
        getElementBySelector('.folder-tree--name', getTreeItem('Order')).firstChild?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        expect(getNameInput().value).toBe('Unfinished');
    });

    it('with a click gives up the name once the click is over, so that the click lands on what was pressed', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getTreeItem('Order').focus(); // what the browser does on a press: the input loses the focus
        expect(findNameInput()).not.toBeNull();

        sendMouseEvent('mouseup');
        getTreeItemRow('Order').click();
        expect(findNameInput()).not.toBeNull(); // the click was handled with the rows still where they were
        vi.runAllTimers();
        expect(findNameInput()).toBeNull();
        expect(getTreeItem('Order').getAttribute('aria-selected')).toBe('true');
    });

    it('for its own "+" button keeps the input, and what was typed', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getAddTreeItemButton('composite').focus();
        sendMouseEvent('mouseup');
        getAddTreeItemButton('composite').click();
        vi.runAllTimers();
        expect(getNameInput().value).toBe('Unfinished');
        expect(document.activeElement).toBe(getNameInput());
    });

    it('for another "+" button names a tree item of that kind instead', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getAddTreeItemButton('folder').focus();
        sendMouseEvent('mouseup');
        getAddTreeItemButton('folder').click();
        vi.runAllTimers();
        expect(getNameInput().getAttribute('aria-label')).toBe('New folder name');
        expect(getNameInput().value).toBe('');
    });

    it('with a click that collapses the folder the input is in gives up the name too', () => {
        vi.useFakeTimers();
        pressKey(getNameInput(), 'Escape');
        addTreeItem('folder', 'Box');
        getTreeItemRow('Box').click(); // expands Box: the next tree item goes into it
        getAddTreeItemButton('composite').click();
        expect(getTreeItem('Box').contains(getNameInput())).toBe(true);

        sendMouseEvent('mousedown');
        getTreeItem('Box').focus();
        sendMouseEvent('mouseup');
        getTreeItemRow('Box').click(); // collapses Box: the input leaves the page with what Box contains
        vi.runAllTimers();
        expect(store.getCurrentState().treeByLayer.Schema.newTreeItemBeingNamed).toBeNull();

        getTreeItemRow('Box').click(); // expands Box again
        expect(findNameInput()).toBeNull();
    });

    it('after a tree item was dropped into a folder, still gives up the name at once when left with the keyboard', () => {
        pressKey(getNameInput(), 'Escape');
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
        expect(findNameInput()).toBeNull();
    });

    it('is given up at once after the context menu was opened, even on a system that sends no "mouseup" for it', () => {
        sendMouseEvent('mousedown');
        document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
        getAddTreeItemButton('folder').focus();
        expect(findNameInput()).toBeNull();
    });

    it('for a drag gives up the name when the drag ends', () => {
        vi.useFakeTimers();
        sendMouseEvent('mousedown');
        getTreeItem('Order').focus();
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(findNameInput()).not.toBeNull();
        sendDragEvent('dragend', getTreeItemRow('Order'));
        vi.runAllTimers();
        expect(findNameInput()).toBeNull();
    });
});

describe('the entry tabs', () => {
    const getEntryTabs = () => getAllElementsBySelector('.tab-panel_main [role="tab"]');
    const getEntryTabNames = () => getEntryTabs().map(tab => tab.textContent);

    /** The tab of the entry with this name. Throws, saying which tabs are open, when the entry has none. */
    function getEntryTab(entryName: string): HTMLElement {
        const entryTab = getEntryTabs().find(tab => tab.textContent === entryName);
        if (!entryTab) {
            throw new Error(`The test looks for the tab of "${entryName}", and the open tabs are: ${getEntryTabNames().join(', ') || 'none'}.`);
        }
        return entryTab;
    }

    /** The button that closes the tab of the entry with this name. */
    const getCloseButtonOfEntryTab = (entryName: string) =>
        getElementBySelector('.tab-panel--close-button', getEntryTab(entryName).parentElement ?? document);

    beforeEach(() => {
        addTreeItem('composite', 'Alpha');
        addTreeItem('composite', 'Beta');
        addTreeItem('composite', 'Gamma');
    });

    it('Delete closes the tab', () => {
        pressKey(getEntryTab('Beta'), 'Delete');
        expect(getEntryTabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('Backspace does too: it is the key that Mac keyboards label "delete"', () => {
        pressKey(getEntryTab('Beta'), 'Backspace');
        expect(getEntryTabNames()).toEqual(['Alpha', 'Gamma']);
    });

    it('a held Delete closes one tab, not the ones the focus moves to', () => {
        pressKey(getEntryTab('Gamma'), 'Delete');
        expect(document.activeElement).toBe(getEntryTab('Beta'));
        expect(pressKey(getEntryTab('Beta'), 'Delete', { repeat: true })).toBe(true);
        expect(getEntryTabNames()).toEqual(['Alpha', 'Beta']);
    });

    it('the arrow keys, Home and End select another tab and move the focus to it', () => {
        pressKey(getEntryTab('Gamma'), 'ArrowRight');
        expect(document.activeElement).toBe(getEntryTab('Alpha'));
        expect(getEntryTab('Alpha').getAttribute('aria-selected')).toBe('true');
        pressKey(getEntryTab('Alpha'), 'End');
        expect(document.activeElement).toBe(getEntryTab('Gamma'));
        expect(pressKey(getEntryTab('Gamma'), 'Home', { ctrlKey: true })).toBe(false);
        expect(document.activeElement).toBe(getEntryTab('Gamma'));
    });

    it('a click on a tab selects it, and shows its entry in the tree', () => {
        getEntryTab('Alpha').click();
        expect(getEntryTab('Alpha').getAttribute('aria-selected')).toBe('true');
        expect(getEntryTab('Gamma').getAttribute('aria-selected')).toBe('false');
        expect(getTreeItem('Alpha').getAttribute('aria-selected')).toBe('true');
    });

    it('the close button says that the entry goes away with its tab, when the entry was never saved', () => {
        expect(getCloseButtonOfEntryTab('Beta').getAttribute('aria-label'))
            .toBe('Close Beta, Composite, unsaved, and remove it: it was never saved');
        expect(getCloseButtonOfEntryTab('Beta').title).toBe('Close and remove: it was never saved (Delete)');

        getCloseButtonOfEntryTab('Beta').click();
        expect(getEntryTabNames()).toEqual(['Alpha', 'Gamma']);
        expect(getVisibleTreeItemNames()).toEqual(['Alpha', 'Gamma']);
        expect(getAnnouncedText()).toBe('"Beta" was never saved, and is gone.');
    });

    it('the tab that becomes the selected one is brought into sight, and only then', () => {
        // Each of the three entries was brought into sight when it was added, which opened and selected its tab
        expect(elementsScrolledIntoView).toEqual([getEntryTab('Alpha'), getEntryTab('Beta'), getEntryTab('Gamma')]);

        getEntryTab('Alpha').click();
        expect(elementsScrolledIntoView.at(-1)).toBe(getEntryTab('Alpha'));
        expect(elementsScrolledIntoView).toHaveLength(4);

        getEntryTab('Alpha').click(); // selected already
        getTreeItem('Beta').focus(); // changes the state, and not which tab is selected
        expect(elementsScrolledIntoView).toHaveLength(4);
    });

    it('when the last tab is closed, nothing is brought into sight', () => {
        for (const entryName of ['Gamma', 'Beta', 'Alpha']) {
            pressKey(getEntryTab(entryName), 'Delete');
        }
        expect(getEntryTabNames()).toEqual([]);
        expect(getElementBySelector('.tab-panel_main').textContent).toBe('No entry open.');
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
        const nameElement = getElementBySelector('.folder-tree--name', getTreeItemRow('Order'));
        const textOfName = nameElement.firstChild;
        expect(textOfName?.nodeValue).toBe('Order');

        sendDragEvent('dragstart', textOfName ?? nameElement);
        sendDragEvent('dragstart', nameElement);
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).toBeNull();
    });

    it('does not start for a drag event that carries no data', () => {
        getTreeItemRow('Order').dispatchEvent(new Event('dragstart', { bubbles: true }));
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).toBeNull();
    });

    it('allows a drop for a drag event that carries no data, too: only the cursor can not be set', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        const dragOverWithoutData = new Event('dragover', { bubbles: true, cancelable: true });
        getTreeItemRow('Box').dispatchEvent(dragOverWithoutData);
        expect(dragOverWithoutData.defaultPrevented).toBe(true);
    });

    it('allows a drop only where the tree item can go', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(sendDragEvent('dragover', getTreeItemRow('Box')).defaultPrevented).toBe(true);
        expect(sendDragEvent('dragover', getTreeItemRow('Order')).defaultPrevented).toBe(false); // the root folder: where it already is
    });

    it('ignores what is dragged in from outside the tree', () => {
        expect(sendDragEvent('dragover', getTreeItemRow('Box')).defaultPrevented).toBe(false);
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(getNameOfFolderAround('Order')).toBeNull();
    });

    it('moves the tree item into the folder it is dropped on, and nowhere else on the way up', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(getNameOfFolderAround('Order')).toBe('Box');
        expect(document.activeElement).toBe(getTreeItem('Order'));
    });

    it('moves the tree item to the root folder when it is dropped on the empty space of the tree', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('drop', getTreeItemRow('Box'));
        expect(getNameOfFolderAround('Order')).toBe('Box');

        sendDragEvent('dragstart', getTreeItemRow('Order'));
        expect(sendDragEvent('dragover', getSchemaTreeElement()).defaultPrevented).toBe(true);
        expect(getSchemaTreeElement().classList.contains('folder-tree--drop-target')).toBe(true);
        sendDragEvent('drop', getSchemaTreeElement());
        expect(getNameOfFolderAround('Order')).toBeNull();
    });

    it('ends when the browser says so, even if the dragged row has left the page meanwhile', () => {
        const draggedRow = getTreeItemRow('Order');
        sendDragEvent('dragstart', draggedRow);
        draggedRow.remove(); // an event sent to an element out of the page reaches that element only
        sendDragEvent('dragend', draggedRow);
        expect(store.getCurrentState().treeByLayer.Schema.treeItemDrag).toBeNull();
    });

    it('goes on while the pointer goes from one row of the tree to another, and is told when the pointer leaves the tree', () => {
        sendDragEvent('dragstart', getTreeItemRow('Order'));
        sendDragEvent('dragover', getTreeItemRow('Box'));

        const leaveBoxForOrder = new MouseEvent('dragleave', { bubbles: true, relatedTarget: getTreeItemRow('Order') });
        getTreeItemRow('Box').dispatchEvent(leaveBoxForOrder);
        expect(getTreeItem('Box').classList.contains('folder-tree--drop-target')).toBe(true);

        const leaveBoxForOutsideOfTree = new MouseEvent('dragleave', { bubbles: true, relatedTarget: document.body });
        getTreeItemRow('Box').dispatchEvent(leaveBoxForOutsideOfTree);
        expect(getTreeItem('Box').classList.contains('folder-tree--drop-target')).toBe(false);
    });

    describe('onto a folder that has a tree item of that name', () => {
        const getRefusedDropExplanation = () => document.querySelector('.folder-tree--refused-drop-explanation');

        // Box (expanded)
        // └─ Order   <- the one that is dragged
        // Order
        beforeEach(() => {
            getTreeItemRow('Box').click(); // expands Box, and the next tree item goes into it
            addTreeItem('composite', 'Order');
        });
        const getOrderInsideBox = () => getElementBySelector('[role="treeitem"]', getTreeItem('Box'));
        const getRowOfOrderInsideBox = () => getElementBySelector('.folder-tree--row', getOrderInsideBox());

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

        it('puts the explanation of the root folder under the tree items, so that no row moves when it comes and goes', () => {
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            expect(getSchemaTreeElement().lastElementChild).toBe(getRefusedDropExplanation());
            expect(getSchemaTreeElement().firstElementChild?.getAttribute('role')).toBe('tree');
        });

        it('keeps the keyboard focus on a tree item of the tree when the explanation goes away', () => {
            const draggedTreeItem = getOrderInsideBox();
            draggedTreeItem.focus();
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            releaseDraggedRowInsideTree(getRowOfOrderInsideBox());
            expect(getRefusedDropExplanation()).not.toBeNull();

            // The user does something else, which changes nothing but takes the explanation away:
            // the right arrow expands a folder, and this is an entry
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
            store.dispatch({ type: 'cancelNamingNewTreeItem', layer: 'Schema', keyboardFocus: 'stays-where-the-user-put-it' });
            store.dispatch({
                type: 'recordMeasuredPanelWidths',
                measuredPanelWidths: { navigationPanel: toPixelWidth(300), bothPanels: toPixelWidth(1000) },
            });
            expect(getRefusedDropExplanation()?.textContent).toBe('"Order" already exists in this folder.');
        });

        it('takes the explanation away when the tree item is released outside the tree', () => {
            sendDragEvent('dragstart', getRowOfOrderInsideBox());
            sendDragEvent('dragover', getSchemaTreeElement());
            getRowOfOrderInsideBox().dispatchEvent(new MouseEvent('dragend', { bubbles: true, clientX: 500, clientY: 500 }));
            expect(getRefusedDropExplanation()).toBeNull();
        });
    });

    describe('over a collapsed folder', () => {
        const getMillisecondsBeforeFolderExpands = () => DELAY_BEFORE_EXPANDING_FOLDER_UNDER_DRAGGED_TREE_ITEM_IN_MILLISECONDS;

        beforeEach(() => {
            vi.useFakeTimers();
        });

        it('expands the folder that the tree item rests on for a moment', () => {
            sendDragEvent('dragstart', getTreeItemRow('Order'));
            sendDragEvent('dragover', getTreeItemRow('Box'));
            vi.advanceTimersByTime(getMillisecondsBeforeFolderExpands() - 1);
            expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
            vi.advanceTimersByTime(1);
            expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
        });

        it('keeps counting while the pointer rests, whatever else changes', () => {
            sendDragEvent('dragstart', getTreeItemRow('Order'));
            sendDragEvent('dragover', getTreeItemRow('Box'));
            vi.advanceTimersByTime(getMillisecondsBeforeFolderExpands() - 1);
            sendDragEvent('dragover', getTreeItemRow('Box')); // the browser repeats the event
            setPanelWidthsOnScreen(300, 700); // the window was resized, say
            tellObserversThatSizesChanged();
            vi.advanceTimersByTime(1);
            expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('true');
        });

        it('starts over when the pointer moves to another folder', () => {
            addTreeItem('folder', 'Crate');
            sendDragEvent('dragstart', getTreeItemRow('Order'));
            sendDragEvent('dragover', getTreeItemRow('Box'));
            vi.advanceTimersByTime(getMillisecondsBeforeFolderExpands() - 1);
            sendDragEvent('dragover', getTreeItemRow('Crate'));
            vi.advanceTimersByTime(getMillisecondsBeforeFolderExpands() - 1);
            expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
            expect(getTreeItem('Crate').getAttribute('aria-expanded')).toBe('false');
            vi.advanceTimersByTime(1);
            expect(getTreeItem('Crate').getAttribute('aria-expanded')).toBe('true');
        });

        it('does not expand the folder once the pointer has left the tree', () => {
            sendDragEvent('dragstart', getTreeItemRow('Order'));
            sendDragEvent('dragover', getTreeItemRow('Box'));
            getSchemaTreeElement().dispatchEvent(new Event('dragleave', { bubbles: true }));
            vi.advanceTimersByTime(getMillisecondsBeforeFolderExpands());
            expect(getTreeItem('Box').getAttribute('aria-expanded')).toBe('false');
        });
    });
});

describe('the widths of the panels', () => {
    const getResizeHandle = () => getElementBySelector('[role="separator"]');

    /** Sends a pointer event to the resize handle, with the pointer at a distance from the left edge of the page. */
    function sendPointerEventToResizeHandle(eventType: string, pointerX: number, button = 0): void {
        getResizeHandle().dispatchEvent(new PointerEvent(eventType, { bubbles: true, clientX: pointerX, button, pointerId: 7 }));
    }

    it('are measured before the application has a state: the first state has the widths of the panels', () => {
        expect(store.getCurrentState().measuredPanelWidths)
            .toEqual({ navigationPanel: NAVIGATION_PANEL_WIDTH_AT_START, bothPanels: NAVIGATION_PANEL_WIDTH_AT_START + MAIN_PANEL_WIDTH_AT_START });
        expect(getResizeHandle().getAttribute('aria-valuenow')).not.toBeNull();
    });

    it('are measured again whenever the browser gives a panel another size, whatever the reason', () => {
        setPanelWidthsOnScreen(480, 720);
        tellObserversThatSizesChanged();
        expect(store.getCurrentState().measuredPanelWidths).toEqual({ navigationPanel: 480, bothPanels: 1200 });
    });

    it('are measured again right after the user asks for another width, without waiting for the browser', () => {
        setPanelWidthsOnScreen(480, 720);
        tellObserversThatSizesChanged();

        setPanelWidthsOnScreen(496, 704); // what the stylesheet will have made of the width asked for
        expect(pressKey(getResizeHandle(), 'ArrowRight')).toBe(true);
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBe(496);
        expect(store.getCurrentState().measuredPanelWidths).toEqual({ navigationPanel: 496, bothPanels: 1200 });
        expect(getElementById(NAVIGATION_PANEL_ID).style.getPropertyValue('--navigation-panel-width')).toBe('496px');
    });

    it('do not change for a key that means nothing on the resize handle, or for an arrow key pressed with Ctrl', () => {
        expect(pressKey(getResizeHandle(), 'a')).toBe(false);
        expect(pressKey(getResizeHandle(), 'ArrowRight', { ctrlKey: true })).toBe(false);
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBeNull();
    });

    it('follow the pointer while the resize handle is dragged with the main button, and stop when the pointer is let go', () => {
        sendPointerEventToResizeHandle('pointermove', 300); // only passing over the handle: not a drag
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBeNull();

        sendPointerEventToResizeHandle('pointerdown', 384);
        expect(idsOfCapturedPointers).toEqual([7]);
        expect(getElementById(APPLICATION_ELEMENT_ID).className).toBe('application is-resizing');

        sendPointerEventToResizeHandle('pointermove', 424);
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBe(NAVIGATION_PANEL_WIDTH_AT_START + 40);

        sendPointerEventToResizeHandle('lostpointercapture', 424);
        expect(getElementById(APPLICATION_ELEMENT_ID).className).toBe('application');
        sendPointerEventToResizeHandle('pointermove', 600);
        expect(store.getCurrentState().requestedNavigationPanelWidth).toBe(NAVIGATION_PANEL_WIDTH_AT_START + 40);
    });

    it('do not follow a pointer pressed with another button: a right click opens the menu of the browser', () => {
        sendPointerEventToResizeHandle('pointerdown', 384, 2);
        expect(idsOfCapturedPointers).toEqual([]);
        expect(store.getCurrentState().resizeHandleDrag).toBeNull();
    });
});

describe('the helpers of this file, which find elements for the tests', () => {
    it('say what they were looking for when the page has not got it', () => {
        expect(() => getElementById('missing')).toThrow('The test looks for the element with the id "missing", and the page has none.');
        expect(() => getElementBySelector('.missing')).toThrow('The test looks for an HTML element that matches ".missing"');
        expect(() => getNameInput()).toThrow('no tree item is being named there');
        expect(() => getTreeItem('Missing')).toThrow('The test looks for the tree item named "Missing", and the trees show: no tree item.');
        addTreeItem('composite', 'Order');
        expect(() => getTreeItem('Missing')).toThrow('and the trees show: "Order, Composite, unsaved".');
    });
});
