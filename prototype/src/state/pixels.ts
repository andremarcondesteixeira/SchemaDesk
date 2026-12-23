/**
 * The two kinds of number of pixels that the state holds: a width, and a position.
 *
 * Both are numbers, and a plain `number` would let one be passed where the other is expected: the position
 * of the pointer given as the width of a panel, for example. So each has a type of its own, which a plain
 * number is not assignable to, and which is not assignable to the other.
 *
 * At run time they ARE plain numbers: they are compared and written into the page as any number.
 *
 * Arithmetic on them gives back a plain `number`, which says nothing about what was computed. So the
 * arithmetic that the application needs is done HERE, by functions that take widths and positions and
 * return a width: the rest of the code never holds a number of pixels that the compiler knows nothing about.
 *
 * One function here returns something that is NOT a number of pixels: the share that one width is of
 * another, in percent. It has a type of its own as well (`Percentage`), for the same reason: 38 percent
 * is not 38 pixels, and a plain `number` would let the one be passed as the other.
 */

/** The keys of three properties that exist for the compiler only: they are what makes the three types different. */
declare const A_WIDTH_IN_PIXELS: unique symbol;
declare const A_HORIZONTAL_POSITION_IN_PIXELS: unique symbol;
declare const A_PERCENTAGE: unique symbol;

/** How wide something is on screen, in pixels. */
export type PixelWidth = number & { readonly [A_WIDTH_IN_PIXELS]: true };

/** How far something is from the left edge of the window, in pixels. */
export type PixelPosition = number & { readonly [A_HORIZONTAL_POSITION_IN_PIXELS]: true };

/**
 * How large a part is, counted in hundredths of the whole it is a part of: 33 for a third, 100 for all of it.
 * A whole number. Only `getPercentageOfPixelWidth` makes one.
 *
 * Not exported: no other file names this type. The one file that gets a percentage turns it into text at once.
 */
type Percentage = number & { readonly [A_PERCENTAGE]: true };

/** Says that a number is a width in pixels. */
export function toPixelWidth(numberOfPixels: number): PixelWidth {
    return numberOfPixels as PixelWidth;
}

/** Says that a number is a horizontal position in pixels, counted from the left edge of the window. */
export function toPixelPosition(numberOfPixels: number): PixelPosition {
    return numberOfPixels as PixelPosition;
}

/** The width of two things side by side: the sum of their widths. */
export function addPixelWidths(firstWidth: PixelWidth, secondWidth: PixelWidth): PixelWidth {
    return toPixelWidth(firstWidth + secondWidth);
}

/**
 * The width that is left of `width` once `widthToTakeAway` is taken away from it.
 * Below zero when there is more to take away than there is: a caller that can meet this limits the result
 * (see `limitPixelWidth`).
 */
export function subtractPixelWidths(width: PixelWidth, widthToTakeAway: PixelWidth): PixelWidth {
    return toPixelWidth(width - widthToTakeAway);
}

/**
 * The width that something had at the start of a drag of its right edge, made as much wider (or narrower)
 * as the pointer is now to the right (or to the left) of where it was when the drag started.
 */
export function getWidthAfterPointerMoved(
    widthAtStart: PixelWidth,
    pointerPositionAtStart: PixelPosition,
    pointerPositionNow: PixelPosition,
): PixelWidth {
    return toPixelWidth(widthAtStart + (pointerPositionNow - pointerPositionAtStart));
}

/**
 * The width, brought back within two limits: never narrower than the narrowest allowed, never wider than
 * the widest allowed. When the two limits can't both be kept (the widest allowed is narrower than the
 * narrowest allowed), the narrowest allowed wins.
 */
export function limitPixelWidth(width: PixelWidth, narrowestAllowed: PixelWidth, widestAllowed: PixelWidth): PixelWidth {
    return toPixelWidth(Math.max(narrowestAllowed, Math.min(width, widestAllowed)));
}

/** How many percent of `wholeWidth` the `partWidth` is, rounded to a whole number: 33 for a third. */
export function getPercentageOfPixelWidth(partWidth: PixelWidth, wholeWidth: PixelWidth): Percentage {
    return Math.round(partWidth / wholeWidth * 100) as Percentage;
}
