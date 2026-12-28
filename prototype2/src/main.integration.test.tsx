/**
 * The script that index.html loads draws the application into the page's element, and connects the
 * global error handler to the window, so that an error or a rejection that nothing catches shows the
 * banner (A-4, A-23, G-90).
 */
import { screen } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';

beforeEach(() => {
    // main.tsx does its work when it is imported: each test imports it anew
    vi.resetModules();
    document.body.innerHTML = '';
});

test('once the page has been drawn, an error that nothing catches, which reaches the window, shows the banner', async () => {
    await drawThePage();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    act(() => {
        window.dispatchEvent(new ErrorEvent('error', { error: new Error('An error that nothing catches') }));
    });

    expect(screen.getByRole('alert').textContent).toContain('Something unexpected went wrong, and what you just did may not have worked.');
});

test('once the page has been drawn, a rejection that nothing catches, which reaches the window, shows the banner', async () => {
    await drawThePage();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    act(() => {
        // jsdom has no PromiseRejectionEvent: the event the browser dispatches is an Event with its reason
        window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('A rejection that nothing catches') }));
    });

    expect(screen.getByRole('alert').textContent).toContain('Something unexpected went wrong, and what you just did may not have worked.');
});

/** Gives the page its element, and has main.tsx draw the application into it. */
async function drawThePage(): Promise<void> {
    document.body.innerHTML = '<div id="application"></div>';
    await act(async () => {
        await import('./main');
    });
}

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
