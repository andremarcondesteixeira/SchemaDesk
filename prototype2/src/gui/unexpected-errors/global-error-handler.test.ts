/**
 * The global error handler (A-23): it writes each unexpected error it is given to the console, and
 * shows the banner (G-90) until the banner is closed.
 */
import { expect, test, vi } from 'vitest';
import { createTheGlobalErrorHandler } from './global-error-handler';

test('an unexpected error is written to the console, and shows the banner', () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const globalErrorHandler = createTheGlobalErrorHandler();
    const unexpectedError = new Error('A bug');
    expect(globalErrorHandler.isTheBannerShown()).toBe(false);

    globalErrorHandler.handleAnUnexpectedError(unexpectedError);

    expect(logOfErrors).toHaveBeenCalledWith('An unexpected error happened:', unexpectedError);
    expect(globalErrorHandler.isTheBannerShown()).toBe(true);
});

test('closing the banner removes it, and the next unexpected error shows it again', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const globalErrorHandler = createTheGlobalErrorHandler();
    globalErrorHandler.handleAnUnexpectedError(new Error('A bug'));

    globalErrorHandler.closeTheBanner();
    expect(globalErrorHandler.isTheBannerShown()).toBe(false);

    globalErrorHandler.handleAnUnexpectedError(new Error('Another bug'));
    expect(globalErrorHandler.isTheBannerShown()).toBe(true);
});

test('who subscribes to the banner is told when it is shown and when it is closed, until it unsubscribes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const globalErrorHandler = createTheGlobalErrorHandler();
    const subscriber = vi.fn<() => void>();
    const unsubscribe = globalErrorHandler.subscribeToTheBanner(subscriber);

    globalErrorHandler.handleAnUnexpectedError(new Error('A bug'));
    expect(subscriber).toHaveBeenCalledTimes(1);
    globalErrorHandler.closeTheBanner();
    expect(subscriber).toHaveBeenCalledTimes(2);

    unsubscribe();
    globalErrorHandler.handleAnUnexpectedError(new Error('Another bug'));
    expect(subscriber).toHaveBeenCalledTimes(2);
});
