/**
 * Helpers for the acceptance tests that check where the parts of the page are drawn.
 */
import type { Locator } from '@playwright/test';

/** The box in which the browser drew a part of the page, in pixels from the top left of the page. */
export type BoxOfAPartOfThePage = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

/**
 * Where a part of the page is drawn. A part that is not drawn has no box, and the test that
 * asked for it fails with an error that names the part.
 */
export async function boxOf(partOfThePage: Locator): Promise<BoxOfAPartOfThePage> {
    const box = await partOfThePage.boundingBox();
    if (box === null) {
        throw new Error(`${partOfThePage.toString()} is not drawn, so it has no box`);
    }
    return box;
}
