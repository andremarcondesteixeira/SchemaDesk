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
 * (the tree items, the tabs). Children that are always there, in the same order, need none.
 *
 * PARTS OF THE PAGE THAT ARE LEFT ALONE
 *
 * A newly built element may be a stand-in for a part of the page that is only built when the values
 * it is built from have changed (see `htmlElementBuiltOnlyWhenInputsChange` in build-elements.ts).
 * When they have not, the element in the page is not compared with anything: it is left as it is,
 * with everything in it.
 */
import {
    getElementToBuildWhenInputsChange, getEventListeners, replaceEventListeners, setAttributeOfElement,
    type ElementToBuildWhenInputsChange,
} from './build-elements';

/**
 * The values that each element of the page was last built from, for the elements that are built only
 * when those values change. A WeakMap, so that an element that left the page is forgotten with its inputs.
 */
const inputsLastBuiltFromByElementInPage = new WeakMap<Element, readonly unknown[]>();

/**
 * Changes `elementInPage` until it is the same as `wantedElement`: same attributes, same event listeners,
 * same children (and their children, at every depth).
 *
 * @param elementInPage an element that is in the page. It is changed in place, never replaced.
 * @param wantedElement a freshly built element of the same tag, describing what it should be, or a stand-in
 *                      for one (see the top of this file).
 *                      It is used up: its new children are moved into the page, so it must not be reused.
 */
export function updateElementInPage(elementInPage: HTMLElement | SVGElement, wantedElement: HTMLElement | SVGElement): void {
    const elementToBuild = getElementToBuildWhenInputsChange(wantedElement);
    if (!elementToBuild) {
        makeElementInPageTheSameAs(elementInPage, wantedElement);
        return;
    }
    // `wantedElement` is a stand-in: the real element is built only if what it is built from has changed
    const inputsLastBuiltFrom = inputsLastBuiltFromByElementInPage.get(elementInPage);
    if (inputsLastBuiltFrom && areInputsTheVerySame(inputsLastBuiltFrom, elementToBuild.inputs)) {
        return; // nothing it is built from has changed: this part of the page is left alone
    }
    makeElementInPageTheSameAs(elementInPage, buildElementStoodInFor(wantedElement, elementToBuild));
    inputsLastBuiltFromByElementInPage.set(elementInPage, elementToBuild.inputs);
}

/** Whether two lists of inputs have the same length and, at each place, the very same value. */
function areInputsTheVerySame(firstInputs: readonly unknown[], secondInputs: readonly unknown[]): boolean {
    return firstInputs.length === secondInputs.length
        && firstInputs.every((input, index) => Object.is(input, secondInputs[index]));
}

/**
 * Builds the real element that a stand-in stands for.
 *
 * @throws when the element that was built has another tag or another id than its stand-in. The stand-in was
 *         matched with an element of the page by those two, so the page would be given the content of
 *         another element: a mistake in the view that made the stand-in.
 */
function buildElementStoodInFor(standInElement: Element, elementToBuild: ElementToBuildWhenInputsChange): HTMLElement {
    const builtElement = elementToBuild.buildElement();
    if (builtElement.nodeName !== standInElement.nodeName || builtElement.id !== standInElement.id) {
        throw new Error(
            `An element that is built only when its inputs change was announced as <${standInElement.nodeName.toLowerCase()} `
            + `id="${standInElement.id}">, but what was built is <${builtElement.nodeName.toLowerCase()} id="${builtElement.id}">. `
            + 'The view must build an element with the tag and the id that it gave to htmlElementBuiltOnlyWhenInputsChange.',
        );
    }
    return builtElement;
}

/**
 * A newly built node, ready to go into the page as it is: the same node, in which every stand-in
 * (see the top of this file) has been replaced by the real element, which is built now.
 * Nothing in the page stands for this node yet, so there are no earlier inputs to compare with.
 */
function getNodeWithStandInsBuilt(wantedNode: Node): Node {
    if (!isHtmlOrSvgElement(wantedNode)) {
        return wantedNode; // a piece of text
    }
    const elementToBuild = getElementToBuildWhenInputsChange(wantedNode);
    const element = elementToBuild ? buildElementStoodInFor(wantedNode, elementToBuild) : wantedNode;
    if (elementToBuild) {
        inputsLastBuiltFromByElementInPage.set(element, elementToBuild.inputs);
    }
    for (const child of Array.from(element.children)) {
        const childWithStandInsBuilt = getNodeWithStandInsBuilt(child);
        if (childWithStandInsBuilt !== child) {
            element.replaceChild(childWithStandInsBuilt, child);
        }
    }
    return element;
}

/** Gives `elementInPage` the attributes, the event listeners and the children of `wantedElement`. */
function makeElementInPageTheSameAs(elementInPage: HTMLElement | SVGElement, wantedElement: HTMLElement | SVGElement): void {
    updateAttributes(elementInPage, wantedElement);
    replaceEventListeners(elementInPage, getEventListeners(wantedElement));
    updateChildren(elementInPage, wantedElement);
}

/** Removes the attributes that are no longer wanted, and sets the ones that are new or have another value. */
function updateAttributes(elementInPage: HTMLElement | SVGElement, wantedElement: Element): void {
    for (const { name } of Array.from(elementInPage.attributes)) {
        if (!wantedElement.hasAttribute(name)) {
            elementInPage.removeAttribute(name);
        }
    }
    for (const { name, value } of Array.from(wantedElement.attributes)) {
        // Only written when it differs, so that the browser is never told about a change that is not one
        if (elementInPage.getAttribute(name) !== value) {
            setAttributeOfElement(elementInPage, name, value);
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
            const nodeNoLongerWanted = nodeAtCurrentPosition;
            nodeAtCurrentPosition = nodeNoLongerWanted.nextSibling;
            nodeNoLongerWanted.remove();
        }

        const matchingNodeInPage = findMatchingNodeInPage(wantedChild, nodeAtCurrentPosition, childrenInPageById);

        if (!matchingNodeInPage) {
            // Nothing in the page stands for this child: the newly built node itself goes into the page
            elementInPage.insertBefore(getNodeWithStandInsBuilt(wantedChild), nodeAtCurrentPosition);
        } else if (matchingNodeInPage === nodeAtCurrentPosition) {
            // It is already in the right place: step over it
            nodeAtCurrentPosition = nodeAtCurrentPosition.nextSibling;
        } else {
            // It is in the page, but somewhere else among its siblings: bring it here
            elementInPage.insertBefore(matchingNodeInPage, nodeAtCurrentPosition);
        }

        // A child that was kept is brought up to date in turn
        if (isHtmlOrSvgElement(matchingNodeInPage) && isHtmlOrSvgElement(wantedChild)) {
            updateElementInPage(matchingNodeInPage, wantedChild);
        } else if (matchingNodeInPage && matchingNodeInPage.nodeValue !== wantedChild.nodeValue) {
            matchingNodeInPage.nodeValue = wantedChild.nodeValue; // a piece of text whose text changed
        }
    }

    // Whatever is left in the page after the last wanted child is no longer wanted
    while (nodeAtCurrentPosition) {
        const nodeNoLongerWanted = nodeAtCurrentPosition;
        nodeAtCurrentPosition = nodeNoLongerWanted.nextSibling;
        nodeNoLongerWanted.remove();
    }
}

/** Whether a node is an element that the views build: an HTML element or an SVG element, and not a piece of text. */
function isHtmlOrSvgElement(node: Node | null): node is HTMLElement | SVGElement {
    return node instanceof HTMLElement || node instanceof SVGElement;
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
