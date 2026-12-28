/**
 * The configuration of oxlint, the linter (`npm run lint`).
 *
 * It refuses null in the code of the project (A-21), and holds the import rules between the architectural
 * layers (A-1 to A-5). The linter keeps, for one rule,
 * only the options of the last override that matches a file, so each layer's override lists every pattern
 * that the layer must refuse; the patterns that several layers share are written once, below, and each
 * override takes the ones it needs.
 */
import { defineConfig } from 'oxlint';

/** React and React DOM, which only the GUI may import. */
const REACT_PACKAGES = ['react', 'react/*', 'react-dom', 'react-dom/*'];

/** Nothing imports the entry point: it is where the layers are put together (A-4). */
const ENTRY_POINT_IS_IMPORTED_BY_NOTHING = {
    group: ['**/main', '**/main.tsx'],
    message: 'Nothing imports the entry point: it is where the layers are put together (A-4).',
};

export default defineConfig({
    plugins: ['typescript', 'unicorn', 'oxc', 'import', 'react', 'vitest'],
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
            files: ['src/core/**'],
            rules: {
                'no-restricted-imports': ['error', {
                    patterns: [
                        { group: ['**/storage', '**/storage/**', '**/gui', '**/gui/**'], message: 'core/ imports nothing from the other layers (A-1).' },
                        { group: REACT_PACKAGES, message: 'core/ is pure TypeScript: it knows nothing of React (A-1).' },
                        ENTRY_POINT_IS_IMPORTED_BY_NOTHING,
                    ],
                }],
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
                        { group: ['**/*-tree-repository'], message: 'gui/ knows no repository: it is given the operations of the core, never what the core reads the trees from (A-3).' },
                        ENTRY_POINT_IS_IMPORTED_BY_NOTHING,
                    ],
                }],
            },
        },
    ],
});
