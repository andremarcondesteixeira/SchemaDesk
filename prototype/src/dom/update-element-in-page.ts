import { getListeners, setListeners } from './build-elements';

/**
 * Makes `live`, an element of the page, look like `wanted`, a freshly built description of it,
 * by changing only what differs. Elements that stay are never removed or rebuilt, so the page keeps
 * what isn't in the state: the keyboard focus, the text being typed, a drag in progress.
 *
 * Children are matched by id where they have one, else by position and tag.
 * Give an id to every child of a list whose children come, go or move.
 */
export function patch(live: Element, wanted: Element): void {
    for (const { name } of Array.from(live.attributes)) {
        if (!wanted.hasAttribute(name)) {
            live.removeAttribute(name);
        }
    }
    for (const { name, value } of Array.from(wanted.attributes)) {
        if (live.getAttribute(name) !== value) {
            live.setAttribute(name, value);
        }
    }
    setListeners(live, getListeners(wanted));
    patchChildren(live, wanted);
}

function patchChildren(live: Element, wanted: Element): void {
    const liveById = new Map(Array.from(live.children).filter(child => child.id).map(child => [child.id, child]));
    const wantedIds = new Set(Array.from(wanted.children).map(child => child.id));

    let position = live.firstChild; // the live node where the next wanted child belongs
    for (const wantedChild of Array.from(wanted.childNodes)) {
        // Children that are gone are removed first, so that the ones that stay don't have to move
        while (position instanceof Element && position.id && !wantedIds.has(position.id)) {
            position = removeAndGetNext(position);
        }

        const match = matchFor(wantedChild, position, liveById);
        if (!match) {
            live.insertBefore(wantedChild, position); // new: the description's own node goes into the page
        } else if (match === position) {
            position = position.nextSibling;
        } else {
            live.insertBefore(match, position); // it changed places
        }

        if (match instanceof Element) {
            patch(match, wantedChild as Element);
        } else if (match && match.nodeValue !== wantedChild.nodeValue) {
            match.nodeValue = wantedChild.nodeValue;
        }
    }
    while (position) {
        position = removeAndGetNext(position);
    }
}

/** The live node that stands for the wanted one, if there is one. */
function matchFor(wanted: Node, position: Node | null, liveById: Map<string, Element>): Node | null {
    if (wanted instanceof Element && wanted.id) {
        const sameId = liveById.get(wanted.id);
        return sameId?.nodeName === wanted.nodeName ? sameId : null;
    }
    const hasId = position instanceof Element && position.id !== '';
    return position && !hasId && position.nodeName === wanted.nodeName ? position : null;
}

function removeAndGetNext(node: ChildNode): ChildNode | null {
    const next = node.nextSibling;
    node.remove();
    return next;
}
