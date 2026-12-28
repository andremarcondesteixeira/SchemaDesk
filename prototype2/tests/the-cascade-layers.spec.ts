/**
 * The page's styles are organized in cascade layers (S-CSS-1 to S-CSS-4).
 * The order of the layers is declared once, by the first rule of the first stylesheet, and every
 * other style rule is inside one of them, with no `!important`. Outside the `tokens` layer, no
 * rule writes a color or a length of its own: each comes from a token.
 *
 * The user does not see how the styles are organized, so these tests read the stylesheets as the
 * browser parsed them (`document.styleSheets`): what the page really loads, in the order it loads it.
 */
import { expect, test } from '@playwright/test';

test('the first rule of the page\'s styles declares the six cascade layers, in their order', async ({ page }) => {
    await page.goto('/');

    const declaredLayers = await page.evaluate(() => {
        const firstRule = document.styleSheets[0]?.cssRules[0];
        return firstRule instanceof CSSLayerStatementRule ? [...firstRule.nameList] : `not a declaration of layers: ${firstRule?.cssText}`;
    });
    expect(declaredLayers).toEqual(['reset', 'tokens', 'base', 'layout', 'components', 'states']);
});

test('every style rule of the page is inside a cascade layer, and no declaration is !important', async ({ page }) => {
    await page.goto('/');

    const rulesThatBreakTheLayers = await page.evaluate(() => {
        const brokenRules: string[] = [];
        const visit = (rule: CSSRule, isInsideALayer: boolean): void => {
            if (rule instanceof CSSStyleRule) {
                if (!isInsideALayer) brokenRules.push(`outside every layer: ${rule.cssText}`);
                for (const property of rule.style) {
                    if (rule.style.getPropertyPriority(property) === 'important') brokenRules.push(`!important: ${rule.cssText}`);
                }
            }
            if (rule instanceof CSSGroupingRule) {
                for (const innerRule of rule.cssRules) visit(innerRule, isInsideALayer || rule instanceof CSSLayerBlockRule);
            }
        };
        for (const styleSheet of document.styleSheets) {
            for (const rule of styleSheet.cssRules) visit(rule, false);
        }
        return brokenRules;
    });
    expect(rulesThatBreakTheLayers).toEqual([]);
});

test('outside the tokens layer, every color and every length comes from a token', async ({ page }) => {
    await page.goto('/');

    const declarationsWithAValueOfTheirOwn = await page.evaluate(() => {
        // A length with a unit of its own, a hexadecimal color or a color function. Percentages and
        // `fr` are shares of the space there is, not sizes of their own. A zero is no size either,
        // though the browser writes `margin: 0` back as `0px`. A named color (`red`) is not caught:
        // the list of names is long, and a hexadecimal value or a color function is what is written.
        const VALUE_THAT_SHOULD_BE_A_TOKEN = /(?<![\w.])(?!0+(?:\.0+)?[a-z])\d*\.?\d+(px|r?em|ch|ex|r?lh|vh|vw|dvh|dvw|svh|svw|lvh|lvw|vmin|vmax|cm|mm|in|pt|pc|q)\b|#[\da-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i;
        const found: string[] = [];
        const visit = (rule: CSSRule, layer: string): void => {
            if (rule instanceof CSSStyleRule && layer !== 'tokens') {
                for (const property of rule.style) {
                    const value = rule.style.getPropertyValue(property);
                    if (VALUE_THAT_SHOULD_BE_A_TOKEN.test(value)) found.push(`${layer}: ${rule.selectorText} { ${property}: ${value} }`);
                }
            }
            if (rule instanceof CSSGroupingRule) {
                for (const innerRule of rule.cssRules) visit(innerRule, rule instanceof CSSLayerBlockRule ? rule.name : layer);
            }
        };
        for (const styleSheet of document.styleSheets) {
            for (const rule of styleSheet.cssRules) visit(rule, '');
        }
        return found;
    });
    expect(declarationsWithAValueOfTheirOwn).toEqual([]);
});
