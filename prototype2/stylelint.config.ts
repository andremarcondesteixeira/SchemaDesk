/*
 * The linter of the stylesheets (stylelint), run by `npm run check`. It holds the rules of the
 * specification that a linter can hold, with stylelint's built-in rules only, each chosen for a
 * requirement. The rules it cannot hold (every rule inside a cascade layer, the layers declared
 * first) are left to the review of the Quality Check.
 */
import type { Config } from 'stylelint';

/** The functions that write a color of their own. `color-mix()` is not one: it mixes tokens. */
const FUNCTIONS_THAT_WRITE_A_COLOR = ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'];

/** Every unit of length: a length is a size or a space, so it comes from a token (S-CSS-4) */
const UNITS_OF_LENGTH = ['px', 'rem', 'em', 'ch', 'ex', 'lh', 'rlh', 'vh', 'vw', 'vmin', 'vmax', 'dvh', 'dvw', 'svh', 'svw', 'lvh', 'lvw', 'cm', 'mm', 'q', 'in', 'pt', 'pc'];

export default {
    rules: {
        // A rule that must win goes in a later cascade layer (S-CSS-3)
        'declaration-no-important': true,
        // Outside the tokens, every color and length comes from a token (S-CSS-4)
        'color-no-hex': true,
        'color-named': 'never',
        'function-disallowed-list': FUNCTIONS_THAT_WRITE_A_COLOR,
        'unit-disallowed-list': UNITS_OF_LENGTH,
    },
    overrides: [
        {
            // The tokens are where colors and lengths are written
            files: ['styles/tokens.css'],
            rules: {
                'color-no-hex': null,
                'color-named': null,
                'function-disallowed-list': null,
                'unit-disallowed-list': null,
            },
        },
    ],
} satisfies Config;
