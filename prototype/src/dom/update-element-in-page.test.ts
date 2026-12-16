// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, on } from './build-elements';
import { patch } from './update-element-in-page';

let live: HTMLElement;

beforeEach(() => {
    live = h('div');
    document.body.replaceChildren(live);
});

const childIds = () => Array.from(live.children).map(child => child.id);

describe('attributes and text', () => {
    it('sets new and changed attributes, and removes those no longer wanted', () => {
        patch(live, h('div', { class: 'a', title: 'old', hidden: '' }));
        patch(live, h('div', { class: 'b', title: 'old', role: 'tree' }));
        expect(live.outerHTML).toBe('<div class="b" title="old" role="tree"></div>');
    });

    it('changes text in place', () => {
        patch(live, h('div', {}, 'before'));
        const text = live.firstChild;
        patch(live, h('div', {}, 'after'));
        expect(live.textContent).toBe('after');
        expect(live.firstChild).toBe(text);
    });

    it('leaves out attributes and children that are false, null or undefined', () => {
        patch(live, h('div', { class: false, title: null, role: undefined }, false, null, undefined, 'kept'));
        expect(live.outerHTML).toBe('<div>kept</div>');
    });
});

describe('children', () => {
    it('keeps the elements that stay, so that focus and typed text survive', () => {
        patch(live, h('div', {}, h('input', { id: 'name' }), h('p', {}, 'one')));
        const input = live.querySelector('input')!;
        const paragraph = live.querySelector('p')!;
        input.value = 'typed';
        input.focus();

        patch(live, h('div', {}, h('input', { id: 'name', class: 'invalid' }), h('p', {}, 'two')));
        expect(live.querySelector('input')).toBe(input);
        expect(live.querySelector('p')).toBe(paragraph);
        expect(input.value).toBe('typed');
        expect(document.activeElement).toBe(input);
        expect(input.className).toBe('invalid');
        expect(paragraph.textContent).toBe('two');
    });

    it('adds a child before the ones that stay, without moving them', () => {
        patch(live, h('div', {}, h('li', { id: 'b' }), h('li', { id: 'c' })));
        const [b, c] = Array.from(live.children);
        (b as HTMLElement).tabIndex = 0;
        (b as HTMLElement).focus();

        patch(live, h('div', {}, h('li', { id: 'a' }), h('li', { id: 'b', tabindex: '0' }), h('li', { id: 'c' })));
        expect(childIds()).toEqual(['a', 'b', 'c']);
        expect(live.children[1]).toBe(b);
        expect(live.children[2]).toBe(c);
        expect(document.activeElement).toBe(b); // it never left the page
    });

    it('removes a child from the middle without moving the others', () => {
        patch(live, h('div', {}, h('li', { id: 'a' }), h('li', { id: 'b', tabindex: '0' }), h('li', { id: 'c', tabindex: '0' })));
        const c = live.children[2] as HTMLElement;
        c.focus();

        patch(live, h('div', {}, h('li', { id: 'a' }), h('li', { id: 'c', tabindex: '0' })));
        expect(childIds()).toEqual(['a', 'c']);
        expect(document.activeElement).toBe(c);
    });

    it('puts children that changed places in the wanted order, reusing them', () => {
        patch(live, h('div', {}, h('li', { id: 'a' }), h('li', { id: 'b' }), h('li', { id: 'c' })));
        const [a, b, c] = Array.from(live.children);
        patch(live, h('div', {}, h('li', { id: 'c' }), h('li', { id: 'a' }), h('li', { id: 'b' })));
        expect(Array.from(live.children)).toEqual([c, a, b]);
    });

    it('replaces a child without id by one of another tag', () => {
        patch(live, h('div', {}, h('p', {}, 'Nothing yet.')));
        patch(live, h('div', {}, h('ul', {}, h('li', { id: 'a' }))));
        expect(live.innerHTML).toBe('<ul><li id="a"></li></ul>');
    });

    it('does not take a child with an id for one without', () => {
        patch(live, h('div', {}, h('li', { id: 'a' }, 'item')));
        const a = live.firstElementChild;
        patch(live, h('div', {}, h('li', {}, 'Empty')));
        expect(live.innerHTML).toBe('<li>Empty</li>');
        expect(live.firstElementChild).not.toBe(a);
    });

    it('patches every level', () => {
        patch(live, h('div', {}, h('ul', {}, h('li', { id: 'a' }, h('span', {}, 'one')))));
        const span = live.querySelector('span');
        patch(live, h('div', {}, h('ul', {}, h('li', { id: 'a' }, h('span', { class: 'name' }, 'two')), h('li', { id: 'b' }))));
        expect(live.innerHTML).toBe('<ul><li id="a"><span class="name">two</span></li><li id="b"></li></ul>');
        expect(live.querySelector('span')).toBe(span);
    });
});

describe('listeners', () => {
    const click = () => live.querySelector('button')!.click();

    it('work on elements that patch put into the page', () => {
        const listener = vi.fn();
        patch(live, h('div', {}, on(h('button'), { click: listener })));
        click();
        expect(listener).toHaveBeenCalledOnce();
    });

    it('are replaced by those of the latest description, on elements that stay', () => {
        const first = vi.fn();
        const second = vi.fn();
        patch(live, h('div', {}, on(h('button'), { click: first })));
        patch(live, h('div', {}, on(h('button'), { click: second })));
        click();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });

    it('stop when the latest description has none', () => {
        const listener = vi.fn();
        patch(live, h('div', {}, on(h('button'), { click: listener })));
        patch(live, h('div', {}, h('button')));
        click();
        expect(listener).not.toHaveBeenCalled();
    });

    it('receive the event, with the element as its currentTarget', () => {
        let seen: EventTarget | null = null;
        patch(live, h('div', {}, on(h('button'), { click: event => seen = event.currentTarget })));
        click();
        expect(seen).toBe(live.querySelector('button'));
    });
});
