/** Small helpers for building and finding DOM nodes. */

export function createElement<Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    attributes: Record<string, string> = {},
    ...children: (Node | string)[]
): HTMLElementTagNameMap[Tag] {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, value);
    }
    element.append(...children);
    return element;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** An icon referencing one of the <symbol>s defined once at the top of <body>. */
export function createIcon(id: string, className?: string): SVGSVGElement {
    const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    if (className) {
        svg.setAttribute('class', className);
    }
    const use = document.createElementNS(SVG_NAMESPACE, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
}

/** Like getElementById, but fails loudly when the markup is missing the element. */
export function requireElementById(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`Missing element #${id}`);
    }
    return element;
}

/** Like querySelector, but fails loudly when nothing matches. */
export function requireElement<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
    const element = root.querySelector<T>(selector);
    if (!element) {
        throw new Error(`Missing element ${selector}`);
    }
    return element;
}
