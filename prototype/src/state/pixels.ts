/**
 * The two kinds of number of pixels that the state holds: a width, and a position.
 *
 * Both are numbers, and a plain `number` would let one be passed where the other is expected: the position
 * of the pointer given as the width of a panel, for example. So each has a type of its own, which a plain
 * number is not assignable to, and which is not assignable to the other.
 *
 * At run time they ARE plain numbers: they are added, compared and written into the page as any number.
 * Arithmetic gives back a plain `number`, so its result goes through `toPixelWidth` again: that is where
 * the code says what the number it has just computed is.
 */

/** The keys of two properties that exist for the compiler only: they are what makes the two types different. */
declare const A_WIDTH_IN_PIXELS: unique symbol;
declare const A_HORIZONTAL_POSITION_IN_PIXELS: unique symbol;

/** How wide something is on screen, in pixels. */
export type PixelWidth = number & { readonly [A_WIDTH_IN_PIXELS]: true };

/** How far something is from the left edge of the window, in pixels. */
export type PixelPosition = number & { readonly [A_HORIZONTAL_POSITION_IN_PIXELS]: true };

/** Says that a number is a width in pixels. */
export function toPixelWidth(numberOfPixels: number): PixelWidth {
    return numberOfPixels as PixelWidth;
}

/** Says that a number is a horizontal position in pixels, counted from the left edge of the window. */
export function toPixelPosition(numberOfPixels: number): PixelPosition {
    return numberOfPixels as PixelPosition;
}
