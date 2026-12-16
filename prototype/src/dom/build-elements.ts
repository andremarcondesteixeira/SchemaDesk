/**
 * Functions that build page elements.
 *
 * The views (src/views/) use them to DESCRIBE the page: every time the state changes, the views build
 * the elements of the whole page again, from scratch. Those freshly built elements are never shown as they are.
 * They are a description of what the page should look like, and `updateElementInPage`
 * (update-element-in-page.ts) changes the real page until it matches.
 *
 *     htmlElement('button', { type: 'button', class: 'toolbar--button' }, 'Save')
 *
 * builds   <button type="button" class="toolbar--button">Save</button>
 *
 * EVENT LISTENERS
 *
 * A view attaches listeners with `withEventListeners(element, { click: ..., keydown: ... })`.
 * They are not attached with `addEventListener` directly, for a reason explained on `replaceEventListeners`.
 */

/**
 * What can be given as a child of an element: another element, or text.
 * `false`, `null` and `undefined` are accepted and left out, so that a view can write
 * `isFolder(item) && iconView('chevron')` for a child that is only there sometimes.
 */
export type ElementChild = Node | string | false | null | undefined;

/**
 * The attributes of an element, by name. An attribute whose value is `false`, `null` or `undefined`
 * is left out altogether, so that a view can write `{ 'aria-invalid': hasError && 'true' }`.
 */
export type ElementAttributes = Record<string, string | false | null | undefined>;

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
    ...children: (ElementChild | ElementChild[])[]
): HTMLElementTagNameMap[TagName] {
    const element = document.createElement(tagName);
    setAttributes(element, attributes);
    element.append(...children.flat().filter(isChildToKeep));
    return element;
}

/**
 * Builds an SVG element: <svg> itself, or one of the shapes inside it.
 * It is a separate function because SVG elements must be created in the SVG namespace:
 * `document.createElement('circle')` gives an element that draws nothing.
 */
export function svgElement(tagName: string, attributes: ElementAttributes = {}, ...children: Node[]): SVGElement {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tagName);
    setAttributes(element, attributes);
    element.append(...children);
    return element;
}

function setAttributes(element: Element, attributes: ElementAttributes): void {
    for (const [attributeName, attributeValue] of Object.entries(attributes)) {
        if (attributeValue !== false && attributeValue !== null && attributeValue !== undefined) {
            element.setAttribute(attributeName, attributeValue);
        }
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
export function joinClassNames(...classNames: (string | false | null | undefined)[]): string | false {
    return classNames.filter(Boolean).join(' ') || false;
}

// ---------------------------------------------------------------------------------------------------------------------
// Event listeners
// ---------------------------------------------------------------------------------------------------------------------

/**
 * What an element does for each type of event: `{ click: event => ..., keydown: event => ... }`.
 * At most one listener per type of event.
 */
export type EventListenersByEventType = {
    [EventType in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[EventType]) => void;
};

/**
 * The listeners of every element that has some. A WeakMap, so that an element that is no longer in the page
 * or used anywhere is forgotten together with its listeners.
 */
const eventListenersByElement = new WeakMap<Element, EventListenersByEventType>();

/**
 * Gives an element its event listeners, and returns the same element, so that it can wrap an element
 * right where the element is built:
 *
 *     withEventListeners(htmlElement('button', {}, 'Close'), { click: () => ... })
 */
export function withEventListeners<SomeElement extends Element>(
    element: SomeElement,
    eventListeners: EventListenersByEventType,
): SomeElement {
    replaceEventListeners(element, eventListeners);
    return element;
}

/** The listeners that were given to an element; an empty object when it has none. */
export function getEventListeners(element: Element): EventListenersByEventType {
    return eventListenersByElement.get(element) ?? {};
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
 */
export function replaceEventListeners(element: Element, newEventListeners: EventListenersByEventType): void {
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
    const eventListeners = getEventListeners(this) as Record<string, ((event: Event) => void) | undefined>;
    eventListeners[event.type]?.(event);
}
