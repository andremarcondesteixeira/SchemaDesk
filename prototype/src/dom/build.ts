/**
 * Builds elements. The views use these to describe the whole page from the state;
 * patch() (patch.ts) then makes the page look like that description.
 */

/** Anything falsy is left out, so views can write `condition && h(...)` */
export type Child = Node | string | false | null | undefined;

/** An attribute that is false, null or undefined is left out */
export type Attributes = Record<string, string | false | null | undefined>;

export function h<Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    attributes: Attributes = {},
    ...children: (Child | Child[])[]
): HTMLElementTagNameMap[Tag] {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (value !== false && value != null) {
            element.setAttribute(name, value);
        }
    }
    element.append(...children.flat().filter(child => child !== false && child != null));
    return element;
}

/** Like h(), for the elements of a drawing: <svg> and what goes inside it. */
export function svg(tag: string, attributes: Attributes = {}, ...children: Node[]): SVGElement {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (value !== false && value != null) {
            element.setAttribute(name, value);
        }
    }
    element.append(...children);
    return element;
}

/** The class attribute for the names that apply; no attribute at all when none does. */
export function classNames(...names: (string | false | null | undefined)[]): string | false {
    return names.filter(Boolean).join(' ') || false;
}

export type Listeners = { [Type in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[Type]) => void };

const listenersOf = new WeakMap<Element, Listeners>();

/** Says what the element does for each kind of event, and returns the element. */
export function on<Target extends Element>(element: Target, listeners: Listeners): Target {
    setListeners(element, listeners);
    return element;
}

export function getListeners(element: Element): Listeners {
    return listenersOf.get(element) ?? {};
}

/** Replaces all the element's listeners. patch() uses this to hand a new description's listeners to the page. */
export function setListeners(element: Element, listeners: Listeners): void {
    const before = getListeners(element);
    for (const type of Object.keys(before)) {
        if (!(type in listeners)) {
            element.removeEventListener(type, callListener);
        }
    }
    for (const type of Object.keys(listeners)) {
        if (!(type in before)) {
            element.addEventListener(type, callListener);
        }
    }
    listenersOf.set(element, listeners);
}

// One function listens to everything, and looks up what the element does for that event right now
function callListener(this: Element, event: Event): void {
    const listener = getListeners(this)[event.type as keyof HTMLElementEventMap] as ((event: Event) => void) | undefined;
    listener?.(event);
}
