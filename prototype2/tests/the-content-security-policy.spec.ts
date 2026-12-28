/**
 * The page's Content-Security-Policy (T-9): scripts, stylesheets and fonts come only from the
 * page's own server, and a script or a style written in the page is refused. Each test adds to
 * the page what the policy must refuse, and checks both that it had no effect and that the
 * browser reported the refusal, naming the directive that refused it and what it refused. One
 * more test shows that the page itself, as it opens, breaks no rule of its own policy.
 *
 * The addresses of "another site" end in `.invalid`, which never resolves: no site is reached,
 * even when the policy is missing.
 */
import { expect, test, type Page } from '@playwright/test';

/**
 * Opens the page with a listener that keeps every refusal the browser reports, from before the
 * page's first script, as its directive and what it refused: an address, or `inline`
 */
async function openThePageAndCollectTheRefusals(page: Page): Promise<void> {
    await page.addInitScript(() => {
        const refusals: string[] = [];
        Object.assign(window, { refusalsOfTheContentSecurityPolicy: refusals });
        document.addEventListener('securitypolicyviolation', (violation) => refusals.push(`${violation.effectiveDirective} ${violation.blockedURI}`));
    });
    await page.goto('/');
}

/** The refusals reported so far, sorted, as the order the browser reports them in is not fixed */
async function refusalsReported(page: Page): Promise<string[]> {
    return page.evaluate(() => (Reflect.get(window, 'refusalsOfTheContentSecurityPolicy') as string[]).toSorted());
}

test('the page as it opens breaks no rule of its own policy', async ({ page }) => {
    await openThePageAndCollectTheRefusals(page);
    await expect(page.getByRole('main')).toBeVisible();
    await page.evaluate(async () => document.fonts.load(`1rem ${getComputedStyle(document.body).fontFamily}`, 'SchemaDesk'));

    expect(await refusalsReported(page)).toEqual([]);
});

test('a style written in the page is refused', async ({ page }) => {
    await openThePageAndCollectTheRefusals(page);

    const colorOfTheBody = await page.evaluate(async () => {
        const style = document.createElement('style');
        style.textContent = 'body { color: rgb(255, 0, 0); }';
        document.head.append(style);
        await new Promise(requestAnimationFrame);
        return getComputedStyle(document.body).color;
    });
    expect(colorOfTheBody).not.toBe('rgb(255, 0, 0)');
    await expect.poll(() => refusalsReported(page)).toEqual(['style-src-elem inline']);
});

test('a script written in the page is refused', async ({ page }) => {
    await openThePageAndCollectTheRefusals(page);

    const theScriptRan = await page.evaluate(async () => {
        const script = document.createElement('script');
        script.textContent = 'window.theInlineScriptRan = true;';
        document.head.append(script);
        await new Promise(requestAnimationFrame);
        return Reflect.get(window, 'theInlineScriptRan') === true;
    });
    expect(theScriptRan).toBe(false);
    await expect.poll(() => refusalsReported(page)).toEqual(['script-src-elem inline']);
});

test('a stylesheet, a script and a font from another site are refused', async ({ page }) => {
    await openThePageAndCollectTheRefusals(page);

    await page.evaluate(() => {
        const stylesheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://another-site.invalid/styles.css' });
        const script = Object.assign(document.createElement('script'), { src: 'https://another-site.invalid/script.js' });
        const font = new FontFace('A font of another site', 'url(https://another-site.invalid/font.woff2)');
        document.head.append(stylesheet, script);
        void font.load().catch(() => undefined);
    });
    await expect.poll(() => refusalsReported(page)).toEqual([
        'font-src https://another-site.invalid/font.woff2',
        'script-src-elem https://another-site.invalid/script.js',
        'style-src-elem https://another-site.invalid/styles.css',
    ]);
});
