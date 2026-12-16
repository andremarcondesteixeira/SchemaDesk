/**
 * `updateElementInPage`: makes the real page match what the views have just built.
 *
 * WHY THIS EXISTS
 *
 * The views build the whole page again every time the state changes. Simply replacing the old elements
 * by the new ones would work, but the user would lose everything that lives in the elements themselves
 * and not in the state: the keyboard focus, the text being typed in an input, the scroll position,
 * a drag in progress.
 *
 * So the old elements STAY in the page. This function compares each one with the newly built element that
 * stands for it, and changes only what differs: an attribute, a text, a child added or removed.
 * (This technique is often called "patching" or "DOM diffing".)
 *
 * HOW AN ELEMENT IN THE PAGE IS MATCHED WITH A NEWLY BUILT ONE
 *
 *   - If the new element has an `id`: with the child in the page that has the same id and the same tag,
 *     wherever it is among its siblings. This is what lets a list reorder, gain and lose children
 *     without rebuilding the ones that stay.
 *   - If it has no `id`: with the child at the same position, if that child has the same tag and no id.
 *
 * So the rule for the views is: GIVE AN ID TO EVERY CHILD OF A LIST WHOSE CHILDREN COME, GO OR MOVE
 * (the items of a tree, the tabs). Children that are always there, in the same order, need none.
 */
import { getEventListeners, replaceEventListeners } from './build-elements';

/**
 * Changes `elementInPage` until it is the same as `wantedElement`: same attributes, same event listeners,
 * same children (and their children, at every depth).
 *
 * @param elementInPage an element that is in the page. It is changed in place, never replaced.
 * @param wantedElement a freshly built element of the same tag, describing what it should be.
 *                      It is used up: its new children are moved into the page, so it must not be reused.
 */
export function updateElementInPage(elementInPage: Element, wantedElement: Element): void {
    updateAttributes(elementInPage, wantedElement);
    replaceEventListeners(elementInPage, getEventListeners(wantedElement));
    updateChildren(elementInPage, wantedElement);
}

/** Removes the attributes that are no longer wanted, and sets the ones that are new or have another value. */
function updateAttributes(elementInPage: Element, wantedElement: Element): void {
    for (const { name } of Array.from(elementInPage.attributes)) {
        if (!wantedElement.hasAttribute(name)) {
            elementInPage.removeAttribute(name);
        }
    }
    for (const { name, value } of Array.from(wantedElement.attributes)) {
        // Only written when it differs, so that the browser is never told about a change that is not one
        if (elementInPage.getAttribute(name) !== value) {
            elementInPage.setAttribute(name, value);
        }
    }
}

/**
 * Makes the children of `elementInPage` the same as the children of `wantedElement`, in the same order,
 * keeping every child that can be matched with a wanted one (see the top of this file).
 *
 * It walks through the wanted children in order. `nodeAtCurrentPosition` is the child in the page at the place
 * where the next wanted child belongs; everything before it is already as wanted.
 */
function updateChildren(elementInPage: Element, wantedElement: Element): void {
    const childrenInPageById = new Map(
        Array.from(elementInPage.children).filter(child => child.id).map(child => [child.id, child]),
    );
    const wantedChildIds = new Set(Array.from(wantedElement.children).map(child => child.id));

    let nodeAtCurrentPosition = elementInPage.firstChild;

    // Array.from takes a copy of the list: the loop moves some wanted children into the page,
    // which removes them from `wantedElement` while the loop is running
    for (const wantedChild of Array.from(wantedElement.childNodes)) {
        // Children with an id that is no longer wanted are removed first. Otherwise a child that stays would be
        // found "in the wrong place" (after the one that is going away) and moved for nothing; and moving
        // an element takes the keyboard focus away from it.
        while (nodeAtCurrentPosition instanceof Element && nodeAtCurrentPosition.id && !wantedChildIds.has(nodeAtCurrentPosition.id)) {
            nodeAtCurrentPosition = removeNodeAndGetNextSibling(nodeAtCurrentPosition);
        }

        const matchingNodeInPage = findMatchingNodeInPage(wantedChild, nodeAtCurrentPosition, childrenInPageById);

        if (!matchingNodeInPage) {
            // Nothing in the page stands for this child: the newly built node itself goes into the page
            elementInPage.insertBefore(wantedChild, nodeAtCurrentPosition);
        } else if (matchingNodeInPage === nodeAtCurrentPosition) {
            // It is already in the right place: step over it
            nodeAtCurrentPosition = nodeAtCurrentPosition.nextSibling;
        } else {
            // It is in the page, but somewhere else among its siblings: bring it here
            elementInPage.insertBefore(matchingNodeInPage, nodeAtCurrentPosition);
        }

        // A child that was kept is brought up to date in turn
        if (matchingNodeInPage instanceof Element) {
            updateElementInPage(matchingNodeInPage, wantedChild as Element);
        } else if (matchingNodeInPage && matchingNodeInPage.nodeValue !== wantedChild.nodeValue) {
            matchingNodeInPage.nodeValue = wantedChild.nodeValue; // a piece of text whose text changed
        }
    }

    // Whatever is left in the page after the last wanted child is no longer wanted
    while (nodeAtCurrentPosition) {
        nodeAtCurrentPosition = removeNodeAndGetNextSibling(nodeAtCurrentPosition);
    }
}

/**
 * The node in the page that stands for a wanted node, or `null` when there is none and the wanted node
 * must be put into the page as it is. The two matching rules are explained at the top of this file.
 *
 * @param wantedNode            an element or a piece of text of the freshly built description.
 * @param nodeAtCurrentPosition the child in the page at the place where `wantedNode` belongs, if any.
 * @param childrenInPageById    the children in the page that have an id.
 */
function findMatchingNodeInPage(
    wantedNode: Node,
    nodeAtCurrentPosition: Node | null,
    childrenInPageById: Map<string, Element>,
): Node | null {
    if (wantedNode instanceof Element && wantedNode.id) {
        const childWithSameId = childrenInPageById.get(wantedNode.id);
        return childWithSameId?.nodeName === wantedNode.nodeName ? childWithSameId : null;
    }
    // No id: only the node at the same position can stand for it, and only if that node has no id either.
    // (A node with an id belongs to a wanted child with that same id, further down the list.)
    const hasNodeAtCurrentPositionAnId = nodeAtCurrentPosition instanceof Element && nodeAtCurrentPosition.id !== '';
    if (!nodeAtCurrentPosition || hasNodeAtCurrentPositionAnId) {
        return null;
    }
    return nodeAtCurrentPosition.nodeName === wantedNode.nodeName ? nodeAtCurrentPosition : null;
}

/** Takes a node out of the page, and returns the node that came right after it (`null` if it was the last). */
function removeNodeAndGetNextSibling(node: ChildNode): ChildNode | null {
    const nextSibling = node.nextSibling;
    node.remove();
    return nextSibling;
}
