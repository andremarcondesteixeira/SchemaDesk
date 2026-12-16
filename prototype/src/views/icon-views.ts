import { svg } from '../dom/build-elements';
import type { ItemKind } from '../domain/item-kinds';

/**
 * An icon drawn from one of the <symbol>s at the top of prototype.html.
 * Hidden from assistive technology: what an icon says is always in an accessible name too.
 */
export function icon(symbol: ItemKind | 'chevron' | 'unsaved' | 'close', className?: string): SVGElement {
    return svg('svg', { class: className ? `icon ${className}` : 'icon', 'aria-hidden': 'true' },
        svg('use', { href: `#icon-${symbol}` }));
}

/** The dot marking an entry that isn't saved yet. */
export function unsavedIndicator(): SVGElement {
    return icon('unsaved', 'unsaved-indicator');
}
