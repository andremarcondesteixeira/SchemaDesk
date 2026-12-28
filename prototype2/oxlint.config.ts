/**
 * The configuration of oxlint, the linter (`npm run lint`).
 *
 * It refuses null in the code of the project (A-21), holds the import rules between the architectural
 * layers (A-1 to A-5), and keeps the functional core pure, as far as it can see (A-7). The linter
 * keeps, for one rule, only the options of the last override that matches a file, so each layer's
 * override lists every pattern that the layer must refuse; the patterns that several layers share are
 * written once, below, and each override takes the ones it needs.
 */
import { defineConfig } from 'oxlint';

/** React and React DOM, which only the GUI may import. */
const REACT_PACKAGES = ['react', 'react/*', 'react-dom', 'react-dom/*'];

/** Nothing imports the entry point: it is where the layers are put together (A-4). */
const ENTRY_POINT_IS_IMPORTED_BY_NOTHING = {
    group: ['**/main', '**/main.tsx'],
    message: 'Nothing imports the entry point: it is where the layers are put together (A-4).',
};

/** What no file of core/ imports: the other layers, React, and the entry point (A-1). */
const WHAT_THE_CORE_IMPORTS_NOT = [
    { group: ['**/storage', '**/storage/**', '**/gui', '**/gui/**'], message: 'core/ imports nothing from the other layers (A-1).' },
    { group: REACT_PACKAGES, message: 'core/ is pure TypeScript: it knows nothing of React (A-1).' },
    ENTRY_POINT_IS_IMPORTED_BY_NOTHING,
];

/**
 * The files of core/ that are not its functional core: the shell of each tree, the repository each
 * shell declares, and the tests, which may await what they test.
 */
const WHAT_OF_THE_CORE_IS_NOT_ITS_FUNCTIONAL_CORE = ['src/core/**/*-shell.ts', 'src/core/**/*-repository.ts', 'src/core/**/*.test.ts'];

/**
 * The constructors of the errors built into JavaScript. The functional core makes none, since its
 * errors are values (A-22), so a `throw new Error(…)` there is refused through them: oxlint has no
 * rule that refuses every `throw`.
 */
const THE_BUILT_IN_ERRORS = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'EvalError', 'URIError', 'AggregateError'];

export default defineConfig({
    plugins: ['typescript', 'unicorn', 'oxc', 'import', 'react', 'vitest', 'node'],
    categories: {
        correctness: 'error',
        suspicious: 'error',
    },
    rules: {
        // A function that uses nothing of its scope may still read best next to the one code that calls it
        'unicorn/consistent-function-scoping': 'off',
        // The automatic JSX runtime needs no React in scope
        'react/react-in-jsx-scope': 'off',
    },
    ignorePatterns: ['dist', 'coverage', 'test-results', 'playwright-report'],
    overrides: [
        {
            // No code of ours uses null to mean "no value": a value that may be absent is an Option (A-21). The
            // rule leaves alone a strict comparison with null and a type that holds it, which is how the null
            // that the browser or React hand us is met where it comes in. The configurations of the tools are
            // not ours: stylelint, for one, turns a rule off with null.
            files: ['src/**'],
            rules: {
                'unicorn/no-null': 'error',
            },
        },
        {
            // The functional core is pure: values in, values out (A-7). It imports no shell and no
            // repository, awaits nothing, in a function or at the top of the module, and throws
            // nothing, as far as oxlint can see a throw: a literal, or an error built into JavaScript. The next override gives the rest of core/
            // back what is refused here
            files: ['src/core/**'],
            rules: {
                'no-restricted-imports': ['error', {
                    patterns: [
                        ...WHAT_THE_CORE_IMPORTS_NOT,
                        { group: ['**/*-shell', '**/*-repository'], message: 'The functional core imports nothing from the shell, nor the repositories the shell declares: values in, values out (A-7).' },
                    ],
                }],
                'oxc/no-async-await': 'error',
                'node/no-top-level-await': 'error',
                'no-throw-literal': 'error',
                'no-restricted-globals': ['error', ...THE_BUILT_IN_ERRORS.map((name) => ({ name, message: 'The functional core throws nothing: an error of the core is a value, the Err of a Result (A-7, A-22).' }))],
            },
        },
        {
            // The shell, the repositories it declares, and the tests: core/ still, but not its
            // functional core, so they may await and know the shell
            files: WHAT_OF_THE_CORE_IS_NOT_ITS_FUNCTIONAL_CORE,
            rules: {
                'no-restricted-imports': ['error', { patterns: WHAT_THE_CORE_IMPORTS_NOT }],
                'oxc/no-async-await': 'off',
                'node/no-top-level-await': 'off',
                'no-throw-literal': 'off',
                'no-restricted-globals': 'off',
            },
        },
        {
            files: ['src/storage/**'],
            rules: {
                'no-restricted-imports': ['error', {
                    patterns: [
                        { group: ['**/gui', '**/gui/**'], message: 'storage/ imports core/ only (A-2).' },
                        { group: REACT_PACKAGES, message: 'storage/ imports core/ only: it knows nothing of React (A-2).' },
                        ENTRY_POINT_IS_IMPORTED_BY_NOTHING,
                    ],
                }],
            },
        },
        {
            files: ['src/gui/**'],
            rules: {
                'no-restricted-imports': ['error', {
                    patterns: [
                        { group: ['**/storage', '**/storage/**', '**/in-memory-*'], message: 'gui/ imports core/ only: it talks to the core, and is given what the core offers (A-3).' },
                        { group: ['**/*-tree-repository'], message: 'gui/ knows no repository: it is given the shell of each tree, never what the core reads the trees from (A-3).' },
                        ENTRY_POINT_IS_IMPORTED_BY_NOTHING,
                    ],
                }],
            },
        },
    ],
});
