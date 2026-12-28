/**
 * The global error handler (A-23). A bug is the only thing that throws or rejects, and when one
 * happens the application does not stop: the handler is given the error, writes it to the console
 * for the developer, and warns the user with the banner (G-90), under which the application keeps
 * running.
 *
 * The handler keeps whether the banner is shown, and has no React in it, so that it can be given an
 * error from anywhere: the page's script connects it to the window (A-4). The banner reads it as
 * React's `useSyncExternalStore` reads a store: it subscribes, and asks what is shown now, which
 * also gives it an error that happened before it was first drawn.
 */

/** The global error handler, and what it says of the banner. */
export type GlobalErrorHandler = {
    /**
     * Takes an unexpected error: writes it to the console, and shows the banner. A banner already
     * shown stays as it is, since there is one banner at most (G-90).
     */
    readonly handleAnUnexpectedError: (unexpectedError: unknown) => void;
    /** Removes the banner, as the user asks with its close button. */
    readonly closeTheBanner: () => void;
    /**
     * Has the subscriber told each time the banner is shown or closed.
     *
     * @returns What unsubscribes it.
     */
    readonly subscribeToTheBanner: (subscriber: () => void) => () => void;
    /** Whether the banner is shown now. */
    readonly isTheBannerShown: () => boolean;
};

/** A global error handler, with no banner shown. */
export function createTheGlobalErrorHandler(): GlobalErrorHandler {
    // What the handler keeps is its own, and changes only through its functions
    let theBannerIsShown = false;
    const subscribers = new Set<() => void>();
    const showOrRemoveTheBanner = (itIsShown: boolean): void => {
        theBannerIsShown = itIsShown;
        for (const subscriber of subscribers) {
            subscriber();
        }
    };
    return {
        handleAnUnexpectedError: (unexpectedError) => {
            console.error('An unexpected error happened:', unexpectedError);
            showOrRemoveTheBanner(true);
        },
        closeTheBanner: () => showOrRemoveTheBanner(false),
        subscribeToTheBanner: (subscriber) => {
            subscribers.add(subscriber);
            return () => {
                subscribers.delete(subscriber);
            };
        },
        isTheBannerShown: () => theBannerIsShown,
    };
}
