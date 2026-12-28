/**
 * The banner (G-90): drawn while the global error handler shows it, with the warning and a close
 * button, which closes it.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { createTheGlobalErrorHandler } from './global-error-handler';
import { UnexpectedErrorBanner } from './unexpected-error-banner';

beforeEach(() => {
    // The handler writes each unexpected error to the console, which these tests do not look at
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('once an unexpected error happens, the banner says that something unexpected went wrong, with a close button', () => {
    const globalErrorHandler = createTheGlobalErrorHandler();
    render(<UnexpectedErrorBanner globalErrorHandler={globalErrorHandler} />);
    expect(screen.queryByRole('alert')).toBeNull();

    act(() => globalErrorHandler.handleAnUnexpectedError(new Error('A bug')));

    const banner = screen.getByRole('alert');
    expect(banner.textContent).toContain('Something unexpected went wrong, and what you just did may not have worked.');
    expect(within(banner).getByRole('button', { name: 'Close' })).toBeDefined();
});

test('a click on the close button removes the banner', () => {
    const globalErrorHandler = createTheGlobalErrorHandler();
    globalErrorHandler.handleAnUnexpectedError(new Error('A bug'));
    render(<UnexpectedErrorBanner globalErrorHandler={globalErrorHandler} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('alert')).toBeNull();
});

test('closing the banner gives the keyboard focus back to what had it before the close button', () => {
    const globalErrorHandler = createTheGlobalErrorHandler();
    globalErrorHandler.handleAnUnexpectedError(new Error('A bug'));
    render(
        <>
            <UnexpectedErrorBanner globalErrorHandler={globalErrorHandler} />
            <button type="button">Somewhere in the page</button>
        </>,
    );
    const somewhereInThePage = screen.getByRole('button', { name: 'Somewhere in the page' });
    const closeButton = screen.getByRole('button', { name: 'Close' });
    somewhereInThePage.focus();
    closeButton.focus();

    fireEvent.click(closeButton);

    expect(document.activeElement).toBe(somewhereInThePage);
});

test('when nothing had the keyboard focus before the close button, closing the banner still closes it', () => {
    const globalErrorHandler = createTheGlobalErrorHandler();
    globalErrorHandler.handleAnUnexpectedError(new Error('A bug'));
    render(<UnexpectedErrorBanner globalErrorHandler={globalErrorHandler} />);
    const closeButton = screen.getByRole('button', { name: 'Close' });
    // The focus comes from nothing: the browser says so with null
    closeButton.focus();

    fireEvent.click(closeButton);

    expect(screen.queryByRole('alert')).toBeNull();
});
