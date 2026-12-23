/**
 * `DrawnPage`: the page, once it has been drawn for the first time.
 *
 * WHAT IT IS FOR
 *
 * Almost every service works on elements that the views draw: it measures the panels, focuses an element,
 * listens inside the application's element. Those elements are not in the page until the page rendering
 * service has drawn it once. A service started before that would find nothing.
 *
 * "Start the page rendering service first" is therefore not a rule to remember.
 * Starting another service first is something that can't be written:
 *
 *   - a `DrawnPage` can only be had from the page rendering service, which returns one when it starts,
 *     after it has drawn the page;
 *   - every other service takes a `DrawnPage` as an argument when it is started.
 *
 * So no service can be started before the page rendering service: it would have nothing to be started
 * with. And a service that needs the panels does not look for them in the page, hoping that they are
 * there: it is handed them, in `DrawnPage.panelElements`.
 *
 * HOW A `DrawnPage` IS KEPT FROM BEING MADE BY HAND
 *
 * TypeScript compares objects by their properties: without more, any object with an `applicationElement`
 * and a `panelElements` would pass for a `DrawnPage`. So a `DrawnPage` has one more property, whose key
 * is a symbol that this file does not export (`PROOF_THAT_THE_PAGE_WAS_DRAWN`). Nothing outside this file
 * can write that key, so nothing outside this file can build a `DrawnPage`: the only way is to call
 * `createDrawnPage`.
 *
 * And `createDrawnPage` is for the page rendering service alone. The compiler can't say that about an
 * exported function, so the linter does: .oxlintrc.json refuses its import in every other file.
 *
 * (What is kept out is the mistake, not the determined: a cast, `as DrawnPage`, still compiles.
 * There is none in the code, and one would be easy to see.)
 *
 * This file is not a service: nothing in it is started or keeps running.
 */
import { MAIN_PANEL_ID } from '../views/main-panel-view';
import { NAVIGATION_PANEL_ID } from '../views/navigation-panel-view';

/** The key of the property that only this file can write. See the header of this file. */
const PROOF_THAT_THE_PAGE_WAS_DRAWN: unique symbol = Symbol('proof that the page was drawn');

/** The two panels, as the elements of the page that show them. */
export interface PanelElements {
    /** The left panel, with the layer tabs and the trees. */
    readonly navigationPanelElement: HTMLElement;
    /** The right panel, with one tab per open entry. */
    readonly mainPanelElement: HTMLElement;
}

/**
 * The page, once it has been drawn for the first time. Having one is the proof that the elements in it exist.
 *
 * These elements stay in the page for as long as the application runs: each drawing of the page keeps
 * the elements that are already there (see src/dom/update-element-in-page.ts). So a service may keep them.
 */
export interface DrawnPage {
    /** The element that the application is drawn into: the <div id="app"> of prototype.html. */
    readonly applicationElement: HTMLElement;
    /** The two panels. */
    readonly panelElements: PanelElements;
    /** What keeps a `DrawnPage` from being written by hand. It carries no information. */
    readonly [PROOF_THAT_THE_PAGE_WAS_DRAWN]: true;
}

/**
 * Finds, in the page that has just been drawn, the elements that the services work on.
 *
 * FOR THE PAGE RENDERING SERVICE ONLY, which calls it once, right after its first drawing. The linter
 * refuses the import of this function anywhere else.
 *
 * @param applicationElement the element that the application was drawn into.
 * @throws when the panels are not in the page (see `findPanelElements`).
 */
export function createDrawnPage(applicationElement: HTMLElement): DrawnPage {
    return {
        applicationElement,
        panelElements: findPanelElements(applicationElement),
        [PROOF_THAT_THE_PAGE_WAS_DRAWN]: true,
    };
}

/**
 * Finds the two panels inside the application's element, by the ids that their views give them.
 *
 * It looks INSIDE THE ELEMENT IT IS GIVEN, and nowhere else in the page: what it finds depends on its
 * argument alone, and an element of the same id that something else put in the page is never taken
 * for a panel.
 *
 * It is for the two moments at which the panels are known to be there: right after the page rendering
 * service has drawn the page (`createDrawnPage`, above), and right after the panels were drawn empty to be
 * measured, before the application has a state (`startApplication`, in src/start-application.ts).
 * Every service gets the panels from its `DrawnPage` instead.
 *
 * @param applicationElement the element that the application was drawn into.
 * @throws when a panel is not inside the element. At those two moments, that can only mean that the views
 *         no longer draw the panels with the ids that are imported at the top of this file.
 */
export function findPanelElements(applicationElement: HTMLElement): PanelElements {
    // Both ids are plain words (see where they are declared), so each can be written into a selector as it is
    const navigationPanelElement = applicationElement.querySelector<HTMLElement>(`#${NAVIGATION_PANEL_ID}`);
    const mainPanelElement = applicationElement.querySelector<HTMLElement>(`#${MAIN_PANEL_ID}`);
    if (navigationPanelElement === null || mainPanelElement === null) {
        const idsOfMissingPanels = [
            ...(navigationPanelElement === null ? [NAVIGATION_PANEL_ID] : []),
            ...(mainPanelElement === null ? [MAIN_PANEL_ID] : []),
        ];
        throw new Error(
            `The application's element has no element with the id "${idsOfMissingPanels.join('" and "')}" inside it. `
            + 'The views must draw the two panels with the ids that src/services/drawn-page.ts imports.',
        );
    }
    return { navigationPanelElement, mainPanelElement };
}
