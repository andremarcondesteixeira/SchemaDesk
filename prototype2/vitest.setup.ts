/**
 * Runs before each test file of Vitest.
 *
 * React Testing Library removes what a test rendered after each test only when the test functions are
 * global, which they are not here: so it is done here, explicitly.
 */
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
    cleanup();
});
