/**
 * The banner that warns the user of an unexpected error (G-90). The global error handler says when
 * it is shown; the banner only draws what the handler says, and passes on the click of its close
 * button. It promises nothing about the user's work, since reloading the page would empty the
 * trees (ST-3).
 */
import { useRef, useSyncExternalStore, type FocusEvent, type ReactElement } from 'react';
import { none, some, type Option } from '../../core/option';
import type { GlobalErrorHandler } from './global-error-handler';

/**
 * The banner, while the global error handler shows it: the warning, and a close button that asks
 * the handler to close it. While it is not shown, nothing is drawn.
 *
 * Closing the banner removes its close button, which has the focus: so the button keeps what had
 * the focus before it, and gives the focus back to it, so that the focus is not lost to `<body>`
 * (G-85). When nothing had it, nothing has it after, as it was.
 *
 * @param props.globalErrorHandler The handler that says whether the banner is shown.
 */
export function UnexpectedErrorBanner(props: { readonly globalErrorHandler: GlobalErrorHandler }): ReactElement {
    const { globalErrorHandler } = props;
    const theBannerIsShown = useSyncExternalStore(globalErrorHandler.subscribeToTheBanner, globalErrorHandler.isTheBannerShown);
    // About the screen only, and drawn nowhere: so a ref, not a state
    const whatHadTheFocusBeforeTheCloseButton = useRef<Option<HTMLElement>>(none());
    if (!theBannerIsShown) {
        return <></>;
    }

    const keepWhatHadTheFocus = (focusEvent: FocusEvent): void => {
        // The browser gives what had the focus as an element, or as null when nothing had it
        const { relatedTarget } = focusEvent;
        whatHadTheFocusBeforeTheCloseButton.current = relatedTarget instanceof HTMLElement ? some(relatedTarget) : none();
    };
    const closeTheBanner = (): void => {
        // The focus goes back first, so that it does not fall to <body> while the banner is removed
        whatHadTheFocusBeforeTheCloseButton.current.match({
            some: (element) => element.focus(),
            none: () => {},
        });
        globalErrorHandler.closeTheBanner();
    };
    return (
        <div className="unexpected-error-banner" role="alert">
            <p className="unexpected-error-banner-warning">Something unexpected went wrong, and what you just did may not have worked.</p>
            <button
                className="unexpected-error-banner-close-button"
                type="button"
                aria-label="Close"
                onFocus={keepWhatHadTheFocus}
                onClick={closeTheBanner}
            >
                ×
            </button>
        </div>
    );
}
