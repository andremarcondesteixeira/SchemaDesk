// The rules about names: what a name is, when two names are the same, and how names are ordered.
// Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import { toTreeItemName } from './build-tree-items-for-tests';
import { areNamesTheSame, compareNamesForDisplayOrder, parseTypedName } from './tree-item-names';

describe('parseTypedName', () => {
    it('makes a name of what was typed, without the spaces around it', () => {
        expect(parseTypedName('Order')).toEqual({ outcome: 'accepted', name: 'Order' });
        expect(parseTypedName('  Order entry  ')).toEqual({ outcome: 'accepted', name: 'Order entry' });
    });

    it('refuses a text with nothing in it, or with spaces alone, and says what to do', () => {
        expect(parseTypedName('')).toEqual({ outcome: 'refused', errorMessage: 'Enter a name.' });
        expect(parseTypedName('   ')).toEqual({ outcome: 'refused', errorMessage: 'Enter a name.' });
    });
});

describe('areNamesTheSame', () => {
    const areTextsTheSameName = (firstText: string, secondText: string) =>
        areNamesTheSame(toTreeItemName(firstText), toTreeItemName(secondText));

    it('ignores upper and lower case', () => {
        expect(areTextsTheSameName('order', 'ORDER')).toBe(true);
    });

    it('takes the same letter stored in two ways for the same name, and another accent for another name', () => {
        // é as one character, then E followed by a separate (combining) accent character
        expect(areTextsTheSameName('Caf\u00E9', 'CAFE\u0301')).toBe(true);
        expect(areTextsTheSameName('Caf\u00E9', 'Cafe')).toBe(false);
    });

    it('takes names that only resemble each other for two names', () => {
        // Each pair is "equal" for the browser's own comparison of text, in some language or in all of them
        expect(areTextsTheSameName('\u304B\u306A', '\u30AB\u30CA')).toBe(false); // "kana" in each Japanese syllabary
        expect(areTextsTheSameName('Item 2', 'Item \u00B2')).toBe(false); // 2 and superscript 2
        expect(areTextsTheSameName('ab', 'a\u200Bb')).toBe(false); // an invisible character between the two letters
        expect(areTextsTheSameName('ab', '\uFF41\uFF42')).toBe(false); // full-width letters
    });
});

describe('compareNamesForDisplayOrder', () => {
    const sortTextsAsNames = (...texts: readonly string[]) => texts.map(toTreeItemName).toSorted(compareNamesForDisplayOrder);

    it('mixes upper and lower case', () => {
        expect(sortTextsAsNames('beta', 'Alpha', 'gamma')).toEqual(['Alpha', 'beta', 'gamma']);
    });

    it('puts numbers in the order of their value', () => {
        expect(sortTextsAsNames('Item 10', 'item 2', 'Item 1')).toEqual(['Item 1', 'item 2', 'Item 10']);
    });
});

describe('toTreeItemName, which the tests use to write names', () => {
    it('refuses a text that is not a name, and says why', () => {
        expect(() => toTreeItemName('  ')).toThrow('The test uses "  " as the name of a tree item, and it is not one: Enter a name.');
    });
});
