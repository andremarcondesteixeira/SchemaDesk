/** Small helpers for building DOM nodes. */

export function createElement(tag, attributes = {}, ...children) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, value);
    }
    element.append(...children);
    return element;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** An icon referencing one of the <symbol>s defined once at the top of <body>. */
export function createIcon(id, className) {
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
