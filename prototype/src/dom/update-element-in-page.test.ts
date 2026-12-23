// @vitest-environment jsdom
// Building elements, and making an element of the page match a newly built one. Run on jsdom's simulated page.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    htmlElement, htmlElementBuiltOnlyWhenInputsChange, htmlElementWithEventListeners, joinClassNames, svgElement,
    type ElementChild,
} from './build-elements';
import { updateElementInPage } from './update-element-in-page';

let elementInPage: HTMLElement;

beforeEach(() => {
    elementInPage = htmlElement('div');
    document.body.replaceChildren(elementInPage);
});

const getChildIds = () => Array.from(elementInPage.children).map(child => child.id);

/** Makes the element in the page have exactly these children: the usual thing a test here asks for. */
function showChildrenInPage(...wantedChildren: readonly (ElementChild | readonly ElementChild[])[]): void {
    updateElementInPage(elementInPage, htmlElement('div', {}, ...wantedChildren));
}

/** What the page has, as a text for the error of a test that looks for something the page has not. */
const describePage = () => elementInPage.innerHTML || 'nothing';

/** The first element with this tag inside the element in the page. Throws, showing the page, when there is none. */
function getElementInPageByTagName<TagName extends keyof HTMLElementTagNameMap>(tagName: TagName): HTMLElementTagNameMap[TagName] {
    const element = elementInPage.querySelector(tagName);
    if (!element) {
        throw new Error(`The test looks for a <${tagName}> in the page, and the page has: ${describePage()}`);
    }
    return element;
}

/** The element with this id. Throws, showing the page, when there is none. */
function getElementInPageById(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`The test looks for the element with the id "${id}" in the page, and the page has: ${describePage()}`);
    }
    return element;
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

    it('takes a list of children among the children', () => {
        showChildrenInPage(listItem('a'), ['b', 'c'].map(listItem), false);
        expect(getChildIds()).toEqual(['a', 'b', 'c']);
    });

    it('gives the element the style that the style attribute asks for, and changes it when another is asked for', () => {
        updateElementInPage(elementInPage, htmlElement('div', { style: '--navigation-panel-width: 300px' }));
        expect(elementInPage.style.getPropertyValue('--navigation-panel-width')).toBe('300px');

        updateElementInPage(elementInPage, htmlElement('div', { style: '--navigation-panel-width: 320px' }));
        expect(elementInPage.style.getPropertyValue('--navigation-panel-width')).toBe('320px');

        updateElementInPage(elementInPage, htmlElement('div'));
        expect(elementInPage.hasAttribute('style')).toBe(false);
    });
});

describe('joinClassNames', () => {
    it('joins the class names that apply, and leaves the others out', () => {
        expect(joinClassNames('folder-tree', false, null, undefined, 'is-drop-target')).toBe('folder-tree is-drop-target');
    });

    it('is false when no class name applies, so that the attribute is left out', () => {
        expect(joinClassNames(false, null)).toBe(false);
        expect(htmlElement('div', { class: joinClassNames(false) }).outerHTML).toBe('<div></div>');
    });
});

describe('children', () => {
    it('keeps the elements that stay, so that focus and typed text survive', () => {
        showChildrenInPage(htmlElement('input', { id: 'name' }), htmlElement('p', {}, 'one'));
        const input = getElementInPageByTagName('input');
        const paragraph = getElementInPageByTagName('p');
        input.value = 'typed';
        input.focus();

        showChildrenInPage(htmlElement('input', { id: 'name', class: 'invalid' }), htmlElement('p', {}, 'two'));
        expect(getElementInPageByTagName('input')).toBe(input);
        expect(getElementInPageByTagName('p')).toBe(paragraph);
        expect(input.value).toBe('typed');
        expect(document.activeElement).toBe(input);
        expect(input.className).toBe('invalid');
        expect(paragraph.textContent).toBe('two');
    });

    it('adds a child before the ones that stay, without moving them', () => {
        showChildrenInPage(focusableListItem('b'), listItem('c'));
        const childB = getElementInPageById('b');
        const childC = getElementInPageById('c');
        childB.focus();

        showChildrenInPage(listItem('a'), focusableListItem('b'), listItem('c'));
        expect(getChildIds()).toEqual(['a', 'b', 'c']);
        expect(getElementInPageById('b')).toBe(childB);
        expect(getElementInPageById('c')).toBe(childC);
        expect(document.activeElement).toBe(childB); // it never left the page
    });

    it('removes a child from the middle without moving the others', () => {
        showChildrenInPage(listItem('a'), focusableListItem('b'), focusableListItem('c'));
        const childC = getElementInPageById('c');
        childC.focus();

        showChildrenInPage(listItem('a'), focusableListItem('c'));
        expect(getChildIds()).toEqual(['a', 'c']);
        expect(document.activeElement).toBe(childC);
    });

    it('removes the children that are left after the last wanted one', () => {
        showChildrenInPage(listItem('a'), listItem('b'), 'some text');
        showChildrenInPage(listItem('a'));
        expect(elementInPage.innerHTML).toBe('<li id="a"></li>');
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

    it('does not take a child for one with the same id and another tag', () => {
        showChildrenInPage(htmlElement('p', { id: 'a' }, 'a paragraph'));
        showChildrenInPage(htmlElement('li', { id: 'a' }, 'a list item'));
        expect(elementInPage.innerHTML).toBe('<li id="a">a list item</li>');
    });

    it('keeps a child without id when a child with an id comes and goes in front of it', () => {
        // The case of a message shown above a list for a moment: the list must not be built again
        showChildrenInPage(htmlElement('ul', {}, focusableListItem('a')));
        const listElement = getElementInPageByTagName('ul');
        const childA = getElementInPageById('a');
        childA.focus();

        showChildrenInPage(htmlElement('p', { id: 'message' }, 'Not here.'), htmlElement('ul', {}, focusableListItem('a')));
        expect(elementInPage.innerHTML).toBe('<p id="message">Not here.</p><ul><li id="a" tabindex="0"></li></ul>');
        expect(getElementInPageByTagName('ul')).toBe(listElement);

        showChildrenInPage(htmlElement('ul', {}, focusableListItem('a')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a" tabindex="0"></li></ul>');
        expect(getElementInPageByTagName('ul')).toBe(listElement);
        expect(document.activeElement).toBe(childA); // it never left the page
    });

    it('builds a child without id again when a child without id goes away in front of it', () => {
        // Why the rule exists: with no ids, children are matched by position, and the two do not have the same tag
        showChildrenInPage(htmlElement('p', {}, 'Not here.'), htmlElement('ul', {}, listItem('a')));
        const listElement = getElementInPageByTagName('ul');
        showChildrenInPage(htmlElement('ul', {}, listItem('a')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"></li></ul>');
        expect(getElementInPageByTagName('ul')).not.toBe(listElement);
    });

    it('updates every level', () => {
        showChildrenInPage(htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', {}, 'one'))));
        const spanElement = getElementInPageByTagName('span');
        showChildrenInPage(htmlElement('ul', {}, htmlElement('li', { id: 'a' }, htmlElement('span', { class: 'name' }, 'two')), listItem('b')));
        expect(elementInPage.innerHTML).toBe('<ul><li id="a"><span class="name">two</span></li><li id="b"></li></ul>');
        expect(getElementInPageByTagName('span')).toBe(spanElement);
    });

    it('keeps and updates SVG elements too', () => {
        const iconWithClass = (className: string) => svgElement('svg', { class: className }, svgElement('use', { href: '#icon-folder' }));
        showChildrenInPage(iconWithClass('icon'));
        const svgElementInPage = elementInPage.firstElementChild;

        showChildrenInPage(iconWithClass('icon is-open'));
        expect(elementInPage.innerHTML).toBe('<svg class="icon is-open"><use href="#icon-folder"></use></svg>');
        expect(elementInPage.firstElementChild).toBe(svgElementInPage);
        expect(svgElementInPage?.namespaceURI).toBe('http://www.w3.org/2000/svg');
    });
});

describe('listeners', () => {
    const clickButtonInPage = () => getElementInPageByTagName('button').click();
    const buttonWithClickListener = (clickListener: () => void) => htmlElementWithEventListeners('button', {}, { click: clickListener });

    it('work on elements that were put into the page as they were built', () => {
        const clickListener = vi.fn();
        showChildrenInPage(buttonWithClickListener(clickListener));
        clickButtonInPage();
        expect(clickListener).toHaveBeenCalledOnce();
    });

    it('are replaced by those of the latest description, on elements that stay', () => {
        const firstClickListener = vi.fn();
        const secondClickListener = vi.fn();
        showChildrenInPage(buttonWithClickListener(firstClickListener));
        showChildrenInPage(buttonWithClickListener(secondClickListener));
        clickButtonInPage();
        expect(firstClickListener).not.toHaveBeenCalled();
        expect(secondClickListener).toHaveBeenCalledOnce();
    });

    it('stop when the latest description has none', () => {
        const clickListener = vi.fn();
        showChildrenInPage(buttonWithClickListener(clickListener));
        showChildrenInPage(htmlElement('button'));
        clickButtonInPage();
        expect(clickListener).not.toHaveBeenCalled();
    });

    it('receive the event, with the element in the page as its currentTarget, and with the children it was built with', () => {
        const textOfCurrentTargetSeen = vi.fn();
        showChildrenInPage(htmlElementWithEventListeners(
            'button', { type: 'button' }, { click: event => textOfCurrentTargetSeen(event.currentTarget.textContent, event.currentTarget.type) }, 'Close',
        ));
        clickButtonInPage();
        expect(textOfCurrentTargetSeen).toHaveBeenCalledExactlyOnceWith('Close', 'button');
    });
});

describe('elements that are built only when their inputs change', () => {
    /** A stand-in for <section id="part">, built from these inputs. */
    const sectionBuiltOnlyWhenInputsChange = (inputs: readonly unknown[], buildSection: () => HTMLElement) =>
        htmlElementBuiltOnlyWhenInputsChange('section', 'part', inputs, buildSection);

    const sectionWithText = (text: string) => htmlElement('section', { id: 'part' }, text);

    it('are built when they first go into the page', () => {
        const buildSection = vi.fn(() => sectionWithText('first'));
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], buildSection));
        expect(elementInPage.innerHTML).toBe('<section id="part">first</section>');
        expect(buildSection).toHaveBeenCalledOnce();
    });

    it('are left alone, and not built, while each input is the very same value', () => {
        const input = { text: 'first' };
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([input, 2], () => sectionWithText('first')));

        const buildSectionAgain = vi.fn(() => sectionWithText('second'));
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([input, 2], buildSectionAgain));
        expect(buildSectionAgain).not.toHaveBeenCalled();
        expect(elementInPage.innerHTML).toBe('<section id="part">first</section>');
    });

    it('are built again when an input is another value, even an equal one, and the element in the page is kept', () => {
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([{ text: 'first' }], () => sectionWithText('first')));
        const sectionInPage = getElementInPageById('part');

        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([{ text: 'first' }], () => sectionWithText('second')));
        expect(elementInPage.innerHTML).toBe('<section id="part">second</section>');
        expect(getElementInPageById('part')).toBe(sectionInPage);
    });

    it('are built again when the number of inputs changes', () => {
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], () => sectionWithText('first')));
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1, 2], () => sectionWithText('second')));
        expect(elementInPage.innerHTML).toBe('<section id="part">second</section>');
    });

    it('are built when they are inside an element that goes into the page as it was built, and left alone afterwards', () => {
        showChildrenInPage(htmlElement('main', {}, sectionBuiltOnlyWhenInputsChange([1], () => sectionWithText('first'))));
        expect(elementInPage.innerHTML).toBe('<main><section id="part">first</section></main>');

        const buildSectionAgain = vi.fn(() => sectionWithText('second'));
        showChildrenInPage(htmlElement('main', {}, sectionBuiltOnlyWhenInputsChange([1], buildSectionAgain)));
        expect(buildSectionAgain).not.toHaveBeenCalled();
        expect(elementInPage.innerHTML).toBe('<main><section id="part">first</section></main>');
    });

    it('can contain others, which are built with them', () => {
        const buildSectionWithPartInside = () => htmlElement(
            'section', { id: 'part' }, htmlElementBuiltOnlyWhenInputsChange('p', 'part-inside', [1], () => htmlElement('p', { id: 'part-inside' }, 'inside')),
        );
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], buildSectionWithPartInside));
        expect(elementInPage.innerHTML).toBe('<section id="part"><p id="part-inside">inside</p></section>');
    });

    it('can be the very element that the page is updated with', () => {
        const pageBuiltFrom = (inputs: readonly unknown[], text: string) =>
            htmlElementBuiltOnlyWhenInputsChange('div', 'page', inputs, () => htmlElement('div', { id: 'page' }, text));

        updateElementInPage(elementInPage, pageBuiltFrom([1], 'first'));
        expect(elementInPage.outerHTML).toBe('<div id="page">first</div>');

        updateElementInPage(elementInPage, pageBuiltFrom([1], 'second'));
        expect(elementInPage.outerHTML).toBe('<div id="page">first</div>');

        updateElementInPage(elementInPage, pageBuiltFrom([2], 'third'));
        expect(elementInPage.outerHTML).toBe('<div id="page">third</div>');
    });

    it('keep the listeners that their element was built with', () => {
        const clickListener = vi.fn();
        const buildSectionWithListener = () => htmlElementWithEventListeners('section', { id: 'part' }, { click: clickListener });
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], buildSectionWithListener));
        showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], buildSectionWithListener));
        getElementInPageById('part').click();
        expect(clickListener).toHaveBeenCalledOnce();
    });

    it('refuse an element built with another id or another tag than the one that was announced', () => {
        expect(() => showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], () => htmlElement('section', { id: 'other' }))))
            .toThrow('was announced as <section id="part">, but what was built is <section id="other">.');
        expect(() => showChildrenInPage(sectionBuiltOnlyWhenInputsChange([1], () => htmlElement('p', { id: 'part' }))))
            .toThrow('was announced as <section id="part">, but what was built is <p id="part">.');
    });
});

describe('the helpers of this file, which find elements for the tests', () => {
    it('show what the page has when it has not what a test looks for', () => {
        expect(() => getElementInPageByTagName('button')).toThrow('The test looks for a <button> in the page, and the page has: nothing');
        showChildrenInPage(listItem('a'));
        expect(() => getElementInPageById('b'))
            .toThrow('The test looks for the element with the id "b" in the page, and the page has: <li id="a"></li>');
    });
});
