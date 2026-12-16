// @vitest-environment jsdom
// Building elements, and making an element of the page match a newly built one. Run on jsdom's simulated page.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { htmlElement, withEventListeners } from './build-elements';
import { updateElementInPage } from './update-element-in-page';

let elementInPage: HTMLElement;

beforeEach(() => {
    elementInPage = htmlElement('div');
    document.body.replaceChildren(elementInPage);
});

const getChildIds = () => Array.from(elementInPage.children).map(child => child.id);

describe('attributes and text', () => {
    it('sets new and changed attributes, and removes those no longer wanted', () => {
        updateElementInPage(elementInPage, htmlElement('div', { class: 'a', title: 'old', hidden: '' }));
        updateElementInPage(elementInPage, htmlElement('div', { class: 'b', title: 'old', role: 'tree' }));
        expect(elementInPage.outerHTML).toBe('<div class="b" title="old" role="tree"></div>');
    });

    it('changes text in place', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, 'before'));
        const textNode = elementInPage.firstChild;
        updateElementInPage(elementInPage, htmlElement('div', {}, 'after'));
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
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('input', { id: 'name' }), htmlElement('p', {}, 'one')));
        const input = elementInPage.querySelector('input')!;
        const paragraph = elementInPage.querySelector('p')!;
        input.value = 'typed';
        input.focus();

        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('input', { id: 'name', class: 'invalid' }), htmlElement('p', {}, 'two')));
        expect(elementInPage.querySelector('input')).toBe(input);
        expect(elementInPage.querySelector('p')).toBe(paragraph);
        expect(input.value).toBe('typed');
        expect(document.activeElement).toBe(input);
        expect(input.className).toBe('invalid');
        expect(paragraph.textContent).toBe('two');
    });

    it('adds a child before the ones that stay, without moving them', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'b' }), htmlElement('li', { id: 'c' })));
        const [childB, childC] = Array.from(elementInPage.children);
        (childB as HTMLElement).tabIndex = 0;
        (childB as HTMLElement).focus();

        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'a' }), htmlElement('li', { id: 'b', tabindex: '0' }), htmlElement('li', { id: 'c' })));
        expect(getChildIds()).toEqual(['a', 'b', 'c']);
        expect(elementInPage.children[1]).toBe(childB);
        expect(elementInPage.children[2]).toBe(childC);
        expect(document.activeElement).toBe(childB); // it never left the page
    });

    it('removes a child from the middle without moving the others', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'a' }), htmlElement('li', { id: 'b', tabindex: '0' }), htmlElement('li', { id: 'c', tabindex: '0' })));
        const childC = elementInPage.children[2] as HTMLElement;
        childC.focus();

        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'a' }), htmlElement('li', { id: 'c', tabindex: '0' })));
        expect(getChildIds()).toEqual(['a', 'c']);
        expect(document.activeElement).toBe(childC);
    });

    it('puts children that changed places in the wanted order, reusing them', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'a' }), htmlElement('li', { id: 'b' }), htmlElement('li', { id: 'c' })));
        const [childA, childB, childC] = Array.from(elementInPage.children);
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'c' }), htmlElement('li', { id: 'a' }), htmlElement('li', { id: 'b' })));
        expect(Array.from(elementInPage.children)).toEqual([childC, childA, childB]);
    });

    it('replaces a child without id by one of another tag', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('p', {}, 'Nothing yet.')));
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('ul', {}, htmlElement('li', { id: 'a' }))));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"></li></ul>');
    });

    it('does not take a child with an id for one without', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', { id: 'a' }, 'item')));
        const childA = elementInPage.firstElementChild;
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('li', {}, 'Empty')));
        expect(elementInPage.innerHTML).toBe('<li>Empty</li>');
        expect(elementInPage.firstElementChild).not.toBe(childA);
    });

    it('updates every level', () => {
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', {}, 'one')))));
        const spanElement = elementInPage.querySelector('span');
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', { class: 'name' }, 'two')), htmlElement('li', { id: 'b' }))));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"><span class="name">two</span></li><li id="b"></li></ul>');
        expect(elementInPage.querySelector('span')).toBe(spanElement);
    });
});

describe('listeners', () => {
    const clickButton = () => elementInPage.querySelector('button')!.click();

    it('work on elements that were put into the page as they were built', () => {
        const listener = vi.fn();
        updateElementInPage(elementInPage, htmlElement('div', {}, withEventListeners(htmlElement('button'), { click: listener })));
        clickButton();
        expect(listener).toHaveBeenCalledOnce();
    });

    it('are replaced by those of the latest description, on elements that stay', () => {
        const first = vi.fn();
        const second = vi.fn();
        updateElementInPage(elementInPage, htmlElement('div', {}, withEventListeners(htmlElement('button'), { click: first })));
        updateElementInPage(elementInPage, htmlElement('div', {}, withEventListeners(htmlElement('button'), { click: second })));
        clickButton();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });

    it('stop when the latest description has none', () => {
        const listener = vi.fn();
        updateElementInPage(elementInPage, htmlElement('div', {}, withEventListeners(htmlElement('button'), { click: listener })));
        updateElementInPage(elementInPage, htmlElement('div', {}, htmlElement('button')));
        clickButton();
        expect(listener).not.toHaveBeenCalled();
    });

    it('receive the event, with the element as its currentTarget', () => {
        let currentTargetSeen: EventTarget | null = null;
        updateElementInPage(elementInPage, htmlElement('div', {}, withEventListeners(htmlElement('button'), { click: event => currentTargetSeen = event.currentTarget })));
        clickButton();
        expect(currentTargetSeen).toBe(elementInPage.querySelector('button'));
    });
});
