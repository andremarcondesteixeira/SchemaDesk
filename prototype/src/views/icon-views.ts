/**
 * The views of the icons.
 *
 * The drawings themselves are not here. Each one is a <symbol> at the top of prototype.html, and an icon
 * in the page is a tiny <svg> that points at its symbol: <svg><use href="#icon-folder"></use></svg>.
 * That way each drawing is written once, however many times it is shown.
 */
import { svgElement } from '../dom/build-elements';
import type { TreeItemKind } from '../domain/tree-item-kinds';

/**
 * The names of the icons that exist. Each must have a <symbol id="icon-<name>"> in prototype.html:
 * one per kind of tree item, plus
 *   - 'chevron': the small arrow in front of a folder, which turns when the folder is expanded;
 *   - 'unsaved': the dot that marks an entry with unsaved changes;
 *   - 'close':   the cross on a tab's close button.
 */
export type IconName = TreeItemKind | 'chevron' | 'unsaved' | 'close';

/**
 * An icon.
 *
 * Icons are hidden from assistive technology (`aria-hidden`): whatever an icon tells a sighted user
 * is always said in words too, in the accessible name of the element the icon is in.
 *
 * @param additionalClassName a CSS class for this particular use of the icon, on top of the `icon` class
 *                            that every icon has.
 */
export function iconView(iconName: IconName, additionalClassName?: string): SVGElement {
    return svgElement('svg', {
        class: additionalClassName ? `icon ${additionalClassName}` : 'icon',
        'aria-hidden': 'true',
    },
        svgElement('use', { href: `#icon-${iconName}` }));
}

/** The dot shown next to the name of an entry that has unsaved changes, in its tree row and on its tab. */
export function unsavedChangesIndicatorView(): SVGElement {
    return iconView('unsaved', 'unsaved-changes-indicator');
}
