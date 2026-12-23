// @vitest-environment jsdom
// Finding the two panels inside the application's element. That they are found in the page that the application
// draws is checked by every test of start-application.test.ts; what is checked here is that they are looked for
// inside the element only, and what is said when they are not there.
import { beforeEach, describe, expect, it } from 'vitest';
import { htmlElement } from '../dom/build-elements';
import { MAIN_PANEL_ID } from '../views/main-panel-view';
import { NAVIGATION_PANEL_ID } from '../views/navigation-panel-view';
import { findPanelElements } from './drawn-page';

let applicationElement: HTMLElement;

beforeEach(() => {
    applicationElement = htmlElement('div', {});
    document.body.replaceChildren(applicationElement);
});

describe('findPanelElements', () => {
    it('gives the two panels that are inside the application\'s element', () => {
        const navigationPanelElement = htmlElement('nav', { id: NAVIGATION_PANEL_ID });
        const mainPanelElement = htmlElement('main', { id: MAIN_PANEL_ID });
        applicationElement.append(navigationPanelElement, mainPanelElement);
        expect(findPanelElements(applicationElement)).toEqual({ navigationPanelElement, mainPanelElement });
    });

    it('does not take for a panel an element of the same id that is elsewhere in the page', () => {
        document.body.append(htmlElement('nav', { id: NAVIGATION_PANEL_ID }), htmlElement('main', { id: MAIN_PANEL_ID }));
        expect(() => findPanelElements(applicationElement)).toThrow(`"${NAVIGATION_PANEL_ID}" and "${MAIN_PANEL_ID}"`);
    });

    it('fails when a panel is not inside the element, and names the id that it looked for', () => {
        applicationElement.append(htmlElement('nav', { id: NAVIGATION_PANEL_ID }));
        expect(() => findPanelElements(applicationElement))
            .toThrow(`The application's element has no element with the id "${MAIN_PANEL_ID}" inside it. `);

        applicationElement.replaceChildren(htmlElement('main', { id: MAIN_PANEL_ID }));
        expect(() => findPanelElements(applicationElement))
            .toThrow(`The application's element has no element with the id "${NAVIGATION_PANEL_ID}" inside it. `);
    });

    it('names both ids when neither panel is inside the element', () => {
        expect(() => findPanelElements(applicationElement)).toThrow(
            `The application's element has no element with the id "${NAVIGATION_PANEL_ID}" and "${MAIN_PANEL_ID}" inside it. `
            + 'The views must draw the two panels with the ids that src/services/drawn-page.ts imports.');
    });
});
