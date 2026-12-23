/**
 * The names of tree items: what a name is, how a typed text becomes one, and when two names are the same.
 *
 * A NAME IS NOT ANY TEXT. A name has at least one character that is not a space, and no spaces around it.
 * The type `TreeItemName` stands for a text that is known to be like that. Only `parseTypedName` gives one,
 * after it has checked: so whatever holds a `TreeItemName` never has to check it again, or trim it again.
 *
 * The rule that two tree items of one folder can't share a name needs the tree, so it is with the tree:
 * see `parseNameOfNewTreeItem` in tree-items.ts.
 *
 * This file is pure: it never touches the page.
 */

/**
 * The key of a property that exists for the compiler only. No object really has it: it is what makes
 * `TreeItemName` a type that a plain `string` is not assignable to.
 */
declare const PROOF_THAT_THE_NAME_WAS_PARSED: unique symbol;

/**
 * The name of a tree item: a text with at least one character that is not a space, and no spaces around it.
 * It is used as a `string` everywhere a string is needed. The only way to get one is `parseTypedName`.
 */
export type TreeItemName = string & { readonly [PROOF_THAT_THE_NAME_WAS_PARSED]: true };

/**
 * What comes of a text that the user typed as a name: the name it is, or the reason it is refused,
 * as a sentence to show the user.
 */
export type TypedNameParsingResult =
    | { readonly outcome: 'accepted'; readonly name: TreeItemName }
    | { readonly outcome: 'refused'; readonly errorMessage: string };

/**
 * Makes a name of a text exactly as the user typed it. This is the one place where typed text is accepted
 * with the spaces it came with: " Order " and "Order" give the same name, and a text made of spaces alone
 * gives none.
 */
export function parseTypedName(typedName: string): TypedNameParsingResult {
    const typedNameWithoutSpacesAround = typedName.trim();
    if (typedNameWithoutSpacesAround === '') {
        return { outcome: 'refused', errorMessage: 'Enter a name.' };
    }
    // The one cast of the application's names: the two rules of a name have just been checked
    return { outcome: 'accepted', name: typedNameWithoutSpacesAround as TreeItemName };
}

/**
 * Whether two names are "the same name": whether they differ at most by upper and lower case.
 * "order" and "Order" are the same name; "Cafe" and "Café" are two names.
 *
 * Two things are done to each name before the two are compared:
 *
 *   - `toLowerCase()` removes the difference between upper and lower case.
 *   - `normalize('NFC')` gives every letter a single way of being stored. The same letter can be stored
 *     in two ways (é as one character, or as e followed by a separate accent character); what the user
 *     typed and sees is the same name either way, so it must count as the same name here.
 *
 * Everything else makes two names different, on purpose. The browser's own comparison of text
 * (`Intl.Collator`) is not used here: it also treats as equal some characters that only resemble each other
 * (the two Japanese syllabaries, "2" and "²"), and what it treats as equal changes with the language
 * of the browser, so a name could be accepted on one computer and refused on another.
 */
export function areNamesTheSame(firstName: TreeItemName, secondName: TreeItemName): boolean {
    const getFormToCompare = (name: TreeItemName) => name.toLowerCase().normalize('NFC');
    return getFormToCompare(firstName) === getFormToCompare(secondName);
}

/**
 * Puts names in the order people expect: "Item 2" before "Item 10" (numbers are compared as numbers),
 * and upper and lower case mixed together rather than all capitals first.
 */
const nameSortingCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * Says which of two names comes first where names are listed: a negative number when it is the first one,
 * a positive number when it is the second, zero when neither. It is what `Array.prototype.toSorted` asks for.
 */
export function compareNamesForDisplayOrder(firstName: TreeItemName, secondName: TreeItemName): number {
    return nameSortingCollator.compare(firstName, secondName);
}
