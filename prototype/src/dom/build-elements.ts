/**
 * Functions that build page elements.
 *
 * The views (src/views/) use them to DESCRIBE the page: every time the state changes, the views build
 * the elements of the whole page again, from scratch. Those freshly built elements are never shown as they are.
 * They are a description of what the page should look like, and `updateElementInPage`
 * (update-element-in-page.ts) changes the real page until it matches.
 *
 *     htmlElement('button', { type: 'button', class: 'primary' }, 'Save')
 *
 * builds   <button type="button" class="primary">Save</button>
 *
 * EVENT LISTENERS
 *
 * A view gives an element its listeners where it builds it, with `htmlElementWithEventListeners`.
 * They are not attached with `addEventListener` directly, for a reason explained on `replaceEventListeners`.
 *
 * PARTS OF THE PAGE THAT ARE BUILT ONLY WHEN THEY HAVE TO BE
 *
 * A view can also say "this part of the page only depends on these values" with
 * `htmlElementBuiltOnlyWhenInputsChange`. See that function.
 */

/**
 * What can be given as a child of an element: another element, or text.
 * `false`, `null` and `undefined` are accepted and left out, so that a view can write
 * `isFolder(treeItem) && iconView('chevron')` for a child that is only there sometimes.
 */
export type ElementChild = Node | string | false | null | undefined;

/**
 * The attributes of an element, by name. An attribute whose value is `false`, `null` or `undefined`
 * is left out altogether, so that a view can write `{ 'aria-invalid': hasError && 'true' }`.
 */
export type ElementAttributes = Readonly<Record<string, string | false | null | undefined>>;

/**
 * Builds an HTML element.
 *
 * @param tagName    'div', 'button', 'li', ...
 * @param attributes the element's attributes. See `ElementAttributes` for the values that are left out.
 * @param children   the element's children, in order. An array among them is flattened, so the result
 *                   of `someList.map(...)` can be passed as one child.
 */
export function htmlElement<TagName extends keyof HTMLElementTagNameMap>(
    tagName: TagName,
    attributes: ElementAttributes = {},
    ...children: readonly (ElementChild | readonly ElementChild[])[]
): HTMLElementTagNameMap[TagName] {
    const element = document.createElement(tagName);
    setAttributes(element, attributes);
    element.append(...children.flat().filter(isChildToKeep));
    return element;
}

/**
 * Builds an HTML element that reacts to events: the same as `htmlElement`, with the element's listeners
 * given between its attributes and its children.
 *
 *     htmlElementWithEventListeners('button', { type: 'button' }, { click: () => ... }, 'Close')
 *
 * In a listener, `event.currentTarget` is the element that is being built here, with its own type:
 * the listener of an <input> reads `event.currentTarget.value` with no check and no cast.
 *
 * @param eventListeners what the element does for each type of event. See `EventListenersOf`.
 */
export function htmlElementWithEventListeners<TagName extends keyof HTMLElementTagNameMap>(
    tagName: TagName,
    attributes: ElementAttributes,
    eventListeners: EventListenersOf<HTMLElementTagNameMap[TagName]>,
    ...children: readonly (ElementChild | readonly ElementChild[])[]
): HTMLElementTagNameMap[TagName] {
    const element = htmlElement(tagName, attributes, ...children);
    replaceEventListeners(element, eventListeners);
    return element;
}

/**
 * Builds an SVG element: <svg> itself, or one of the shapes inside it.
 * It is a separate function because SVG elements must be created in the SVG namespace:
 * `document.createElement('circle')` gives an element that draws nothing.
 */
export function svgElement(tagName: string, attributes: ElementAttributes = {}, ...children: readonly Node[]): SVGElement {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tagName);
    setAttributes(element, attributes);
    element.append(...children);
    return element;
}

function setAttributes(element: HTMLElement | SVGElement, attributes: ElementAttributes): void {
    for (const [attributeName, attributeValue] of Object.entries(attributes)) {
        if (attributeValue !== false && attributeValue !== null && attributeValue !== undefined) {
            setAttributeOfElement(element, attributeName, attributeValue);
        }
    }
}

/**
 * Gives an attribute of an element a value.
 *
 * It is `element.setAttribute`, except for the `style` attribute. The page forbids styles written in
 * attributes (the Content-Security-Policy of prototype.html: an attacker who managed to put markup in
 * the page could otherwise restyle it), and the browser enforces that on `setAttribute('style', ...)` too.
 * A style set through the element's `style` object is the code's own doing, and is allowed.
 * The result is the same: the element ends up with the `style` attribute that was asked for.
 */
export function setAttributeOfElement(element: HTMLElement | SVGElement, attributeName: string, attributeValue: string): void {
    if (attributeName === 'style') {
        element.style.cssText = attributeValue;
    } else {
        element.setAttribute(attributeName, attributeValue);
    }
}

function isChildToKeep(child: ElementChild): child is Node | string {
    return child !== false && child !== null && child !== undefined;
}

/**
 * The value of a `class` attribute, from the class names that apply.
 * Names that are `false`, `null` or `undefined` are left out, so a view can write
 * `joinClassNames('folder-tree', isDropTarget && 'folder-tree--drop-target')`.
 *
 * Returns `false` when no name applies, which makes `htmlElement` leave the attribute out
 * instead of writing an empty `class=""`.
 */
export function joinClassNames(...classNames: readonly (string | false | null | undefined)[]): string | false {
    return classNames.filter(Boolean).join(' ') || false;
}

// ---------------------------------------------------------------------------------------------------------------------
// Event listeners
// ---------------------------------------------------------------------------------------------------------------------

/**
 * What an element does for each type of event: `{ click: event => ..., keydown: event => ... }`.
 * At most one listener per type of event.
 *
 * @template SomeElement the element that the listeners are for. It is the type of `event.currentTarget`
 *                       in each listener: the element that the listener was given to, whatever element
 *                       inside it the event started on.
 */
export type EventListenersOf<SomeElement extends Element> = {
    readonly [EventType in keyof HTMLElementEventMap]?:
        (event: HTMLElementEventMap[EventType] & { readonly currentTarget: SomeElement }) => void;
};

/** The listeners of an element whose type is not known: what the functions below, which handle any element, work with. */
type EventListenersOfAnyElement = EventListenersOf<never>;

/**
 * The listeners of every element that has some. A WeakMap, so that an element that is no longer in the page
 * or used anywhere is forgotten together with its listeners.
 */
const eventListenersByElement = new WeakMap<Element, EventListenersOfAnyElement>();

/** What an element with no listener has. */
const NO_EVENT_LISTENERS: EventListenersOfAnyElement = {};

/** The listeners that were given to an element; an empty object when it has none. */
export function getEventListeners(element: Element): EventListenersOfAnyElement {
    return eventListenersByElement.get(element) ?? NO_EVENT_LISTENERS;
}

/**
 * Replaces all the listeners of an element by the given ones.
 *
 * WHY LISTENERS ARE KEPT IN A MAP INSTEAD OF ATTACHED DIRECTLY
 *
 * Elements stay in the page from one drawing to the next, but their listeners must not: each listener was
 * written by a view for one particular state, and remembers that state. After the state changes, an old
 * listener would act on what the page looked like before.
 *
 * So `updateElementInPage` hands the listeners of each freshly built element to the element in the page
 * that it stands for. With `addEventListener` alone that is not possible: the browser offers no way to list
 * or remove the listeners that are already on an element. Hence this map. Each element gets ONE real
 * listener per type of event (`callCurrentEventListener`), which looks up in the map what to do right now.
 *
 * A LISTENER THEREFORE NEVER REFERS TO THE ELEMENT IT WAS BUILT WITH: that element is only a description,
 * and the listener ends up on another element, the one in the page. It reads `event.currentTarget` instead.
 */
export function replaceEventListeners(element: Element, newEventListeners: EventListenersOfAnyElement): void {
    const previousEventListeners = getEventListeners(element);
    // Stop listening to the types of event that are no longer wanted...
    for (const eventType of Object.keys(previousEventListeners)) {
        if (!(eventType in newEventListeners)) {
            element.removeEventListener(eventType, callCurrentEventListener);
        }
    }
    // ...and start listening to the ones that are new
    for (const eventType of Object.keys(newEventListeners)) {
        if (!(eventType in previousEventListeners)) {
            element.addEventListener(eventType, callCurrentEventListener);
        }
    }
    eventListenersByElement.set(element, newEventListeners);
}

/**
 * The one function that is really attached to the elements, for every type of event.
 * When an event arrives, it calls the listener that the element has for that type of event at this moment.
 * (`this` is the element the listener was attached to: the browser sets it.)
 */
function callCurrentEventListener(this: Element, event: Event): void {
    // The one cast of this file. The listeners are stored by the type of event they are for, and the browser
    // calls this function for an event of a given type with the element as `currentTarget`: so the listener
    // found under `event.type` is a listener for this very event. The compiler can't follow that through a
    // lookup by a text that is only known when the event arrives.
    const eventListenersByEventType =
        getEventListeners(this) as Readonly<Record<string, ((event: Event) => void) | undefined>>;
    eventListenersByEventType[event.type]?.(event);
}

// ---------------------------------------------------------------------------------------------------------------------
// Elements that are built only when what they are built from has changed
// ---------------------------------------------------------------------------------------------------------------------

/**
 * What stands behind an element made by `htmlElementBuiltOnlyWhenInputsChange`: the values that the real
 * element is built from, and the function that builds it.
 */
export interface ElementToBuildWhenInputsChange {
    /** The values that the element is built from. Two lists are "the same" when each value is the very same (`Object.is`). */
    readonly inputs: readonly unknown[];
    /** Builds the real element. */
    readonly buildElement: () => HTMLElement;
}

/** What stands behind each stand-in element. A WeakMap, so that it is forgotten with its element. */
const elementToBuildByStandInElement = new WeakMap<Element, ElementToBuildWhenInputsChange>();

/**
 * Describes a part of the page WITHOUT BUILDING IT: the part is only built if the values it is built from
 * are not the very same as the last time.
 *
 * WHY
 *
 * The views describe the whole page again after every change of the state, and most of the page does not
 * depend on what changed: a tree does not depend on the width of the panels, and the tree of the layer
 * that is not on screen does not depend on a drag in the other tree. Building those parts again, and
 * comparing them again with the page, is work whose result is known in advance: nothing changes.
 *
 * HOW
 *
 * This returns a STAND-IN: an empty element with the tag and the id of the real one. When
 * `updateElementInPage` meets it, it compares `inputs` with the inputs that the element in the page was
 * last built from. If each is the very same value, the element in the page is left alone, with everything
 * in it. If not, `buildElement` is called, and the page is brought up to date with what it returns.
 *
 * WHAT THE CALLER MUST SEE TO
 *
 *   - `inputs` holds EVERYTHING that `buildElement` reads to build the element, the function that
 *     dispatches included. A value that is read and is not among the inputs can change without the page following.
 *   - `buildElement` returns an element with this same tag and this same id (it is checked).
 *
 * The state is never changed in place (see src/state/application-state.ts), which is what makes "the very
 * same value" mean "nothing in it has changed".
 *
 * @param id the id of the element. A stand-in is matched with the element in the page by it.
 */
export function htmlElementBuiltOnlyWhenInputsChange<TagName extends keyof HTMLElementTagNameMap>(
    tagName: TagName,
    id: string,
    inputs: readonly unknown[],
    buildElement: () => HTMLElementTagNameMap[TagName],
): HTMLElementTagNameMap[TagName] {
    const standInElement = htmlElement(tagName, { id });
    elementToBuildByStandInElement.set(standInElement, { inputs, buildElement });
    return standInElement;
}

/**
 * What stands behind an element, if the element is a stand-in made by `htmlElementBuiltOnlyWhenInputsChange`;
 * `undefined` for any other element.
 */
export function getElementToBuildWhenInputsChange(element: Element): ElementToBuildWhenInputsChange | undefined {
    return elementToBuildByStandInElement.get(element);
}
