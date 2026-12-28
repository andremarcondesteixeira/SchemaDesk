/**
 * T01.07: the script that index.html loads draws the application into the page's element.
 */
import { screen } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

beforeEach(() => {
    // main.tsx does its work when it is imported: each test imports it anew
    vi.resetModules();
    document.body.innerHTML = '';
});

test('the application is drawn into the element of the page whose id is "application"', async () => {
    document.body.innerHTML = '<div id="application"></div>';

    await act(async () => {
        await import('./main');
    });

    const applicationElement = document.getElementById('application');
    expect(applicationElement?.contains(screen.getByRole('navigation'))).toBe(true);
});

test('a page without that element is refused with an error that names the element', async () => {
    await expect(import('./main')).rejects.toThrow('index.html has no element with the id "application"');
});
