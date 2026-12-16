// @vitest-environment jsdom
// Building elements, and making an element of the page match a newly built one. Run on jsdom's simulated page.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { htmlElement, withEventListeners, type ElementChild } from './build-elements';
import { updateElementInPage } from './update-element-in-page';

let elementInPage: HTMLElement;

beforeEach(() => {
    elementInPage = htmlElement('div');
    document.body.replaceChildren(elementInPage);
});

const getChildIds = () => Array.from(elementInPage.children).map(child => child.id);

/** Makes the element in the page have exactly these children: the usual thing a test here asks for. */
function showChildrenInPage(...wantedChildren: ElementChild[]): void {
    updateElementInPage(elementInPage, htmlElement('div', {}, ...wantedChildren));
}

/** An <li> with an id: the smallest element that can be told apart from its siblings. */
const listItem = (id: string) => htmlElement('li', { id });

/** The same, but able to take the keyboard focus, for the tests that check that the focus is not lost. */
const focusableListItem = (id: string) => htmlElement('li', { id, tabindex: '0' });

describe('attributes and text', () => {
    it('sets new and changed attributes, and removes those no longer wanted', () => {
        updateElementInPage(elementInPage, htmlElement('div', { class: 'a', title: 'old', hidden: '' }));
        updateElementInPage(elementInPage, htmlElement('div', { class: 'b', title: 'old', role: 'tree' }));
        expect(elementInPage.outerHTML).toBe('<div class="b" title="old" role="tree"></div>');
    });

    it('changes text in place', () => {
        showChildrenInPage('before');
        const textNode = elementInPage.firstChild;
        showChildrenInPage('after');
        expect(elementInPage.textContent).toBe('after');
        expect(elementInPage.firstChild).toBe(textNode);
    });

    it('leaves out attributes and children that are false, null or undefined', () => {
        updateElementInPage(elementInPage, htmlElement('div', { class: false, title: null, role: undefined }, false, null, undefined, 'kept'));
        expect(elementInPage.outerHTML).toBe('<div>kept</div>');
    });
});

describe('children', () => {
    it('keeps the elements that stay, so that focus and typed text survive', () => {
        showChildrenInPage(htmlElement('input', { id: 'name' }), htmlElement('p', {}, 'one'));
        const input = elementInPage.querySelector('input')!;
        const paragraph = elementInPage.querySelector('p')!;
        input.value = 'typed';
        input.focus();

        showChildrenInPage(htmlElement('input', { id: 'name', class: 'invalid' }), htmlElement('p', {}, 'two'));
        expect(elementInPage.querySelector('input')).toBe(input);
        expect(elementInPage.querySelector('p')).toBe(paragraph);
        expect(input.value).toBe('typed');
        expect(document.activeElement).toBe(input);
        expect(input.className).toBe('invalid');
        expect(paragraph.textContent).toBe('two');
    });

    it('adds a child before the ones that stay, without moving them', () => {
        showChildrenInPage(listItem('b'), listItem('c'));
        const [childB, childC] = Array.from(elementInPage.children);
        (childB as HTMLElement).tabIndex = 0;
        (childB as HTMLElement).focus();

        showChildrenInPage(listItem('a'), focusableListItem('b'), listItem('c'));
        expect(getChildIds()).toEqual(['a', 'b', 'c']);
        expect(elementInPage.children[1]).toBe(childB);
        expect(elementInPage.children[2]).toBe(childC);
        expect(document.activeElement).toBe(childB); // it never left the page
    });

    it('removes a child from the middle without moving the others', () => {
        showChildrenInPage(listItem('a'), focusableListItem('b'), focusableListItem('c'));
        const childC = elementInPage.children[2] as HTMLElement;
        childC.focus();

        showChildrenInPage(listItem('a'), focusableListItem('c'));
        expect(getChildIds()).toEqual(['a', 'c']);
        expect(document.activeElement).toBe(childC);
    });

    it('puts children that changed places in the wanted order, reusing them', () => {
        showChildrenInPage(listItem('a'), listItem('b'), listItem('c'));
        const [childA, childB, childC] = Array.from(elementInPage.children);
        showChildrenInPage(listItem('c'), listItem('a'), listItem('b'));
        expect(Array.from(elementInPage.children)).toEqual([childC, childA, childB]);
    });

    it('replaces a child without id by one of another tag', () => {
        showChildrenInPage(htmlElement('p', {}, 'Nothing yet.'));
        showChildrenInPage(htmlElement('ul', {}, listItem('a')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"></li></ul>');
    });

    it('does not take a child with an id for one without', () => {
        showChildrenInPage(htmlElement('li', { id: 'a' }, 'item'));
        const childA = elementInPage.firstElementChild;
        showChildrenInPage(htmlElement('li', {}, 'Empty'));
        expect(elementInPage.innerHTML).toBe('<li>Empty</li>');
        expect(elementInPage.firstElementChild).not.toBe(childA);
    });

    it('keeps a child without id when a child with an id comes and goes in front of it', () => {
        // The case of a message shown above a list for a moment: the list must not be built again
        showChildrenInPage(htmlElement('ul', {}, focusableListItem('a')));
        const listElement = elementInPage.querySelector('ul')!;
        const childA = listElement.firstElementChild as HTMLElement;
        childA.focus();

        showChildrenInPage(htmlElement('p', { id: 'message' }, 'Not here.'), htmlElement('ul', {}, focusableListItem('a')));
        expect(elementInPage.innerHTML).toBe('<p id="message">Not here.</p><ul><li id="a" tabindex="0"></li></ul>');
        expect(elementInPage.querySelector('ul')).toBe(listElement);

        showChildrenInPage(htmlElement('ul', {}, focusableListItem('a')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a" tabindex="0"></li></ul>');
        expect(elementInPage.querySelector('ul')).toBe(listElement);
        expect(document.activeElement).toBe(childA); // it never left the page
    });

    it('builds a child without id again when a child without id goes away in front of it', () => {
        // Why the rule exists: with no ids, children are matched by position, and the two do not have the same tag
        showChildrenInPage(htmlElement('p', {}, 'Not here.'), htmlElement('ul', {}, listItem('a')));
        const listElement = elementInPage.querySelector('ul');
        showChildrenInPage(htmlElement('ul', {}, listItem('a')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"></li></ul>');
        expect(elementInPage.querySelector('ul')).not.toBe(listElement);
    });

    it('updates every level', () => {
        showChildrenInPage(htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', {}, 'one'))));
        const spanElement = elementInPage.querySelector('span');
        showChildrenInPage(htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', { class: 'name' }, 'two')), listItem('b')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"><span class="name">two</span></li><li id="b"></li></ul>');
        expect(elementInPage.querySelector('span')).toBe(spanElement);
    });
});

describe('listeners', () => {
    const clickButton = () => elementInPage.querySelector('button')!.click();

    it('work on elements that were put into the page as they were built', () => {
        const listener = vi.fn();
        showChildrenInPage(withEventListeners(htmlElement('button'), { click: listener }));
        clickButton();
        expect(listener).toHaveBeenCalledOnce();
    });

    it('are replaced by those of the latest description, on elements that stay', () => {
        const first = vi.fn();
        const second = vi.fn();
        showChildrenInPage(withEventListeners(htmlElement('button'), { click: first }));
        showChildrenInPage(withEventListeners(htmlElement('button'), { click: second }));
        clickButton();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });

    it('stop when the latest description has none', () => {
        const listener = vi.fn();
        showChildrenInPage(withEventListeners(htmlElement('button'), { click: listener }));
        showChildrenInPage(htmlElement('button'));
        clickButton();
        expect(listener).not.toHaveBeenCalled();
    });

    it('receive the event, with the element as its currentTarget', () => {
        let currentTargetSeen: EventTarget | null = null;
        showChildrenInPage(withEventListeners(htmlElement('button'), { click: event => currentTargetSeen = event.currentTarget }));
        clickButton();
        expect(currentTargetSeen).toBe(elementInPage.querySelector('button'));
    });
});
