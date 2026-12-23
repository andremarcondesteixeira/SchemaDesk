// @vitest-environment jsdom
// Finding the two panels in the page. That they are found in the page that the application draws is checked
// by every test of start-application.test.ts; what is checked here is what is said when they are not there.
import { beforeEach, describe, expect, it } from 'vitest';
import { htmlElement } from '../dom/build-elements';
import { MAIN_PANEL_ID } from '../views/main-panel-view';
import { NAVIGATION_PANEL_ID } from '../views/navigation-panel-view';
import { findPanelElements } from './drawn-page';

beforeEach(() => {
    document.body.replaceChildren();
});

describe('findPanelElements', () => {
    it('gives the two panels of the page', () => {
        const navigationPanelElement = htmlElement('nav', { id: NAVIGATION_PANEL_ID });
        const mainPanelElement = htmlElement('main', { id: MAIN_PANEL_ID });
        document.body.append(navigationPanelElement, mainPanelElement);
        expect(findPanelElements()).toEqual({ navigationPanelElement, mainPanelElement });
    });

    it('fails when a panel is not in the page, and names the id that it looked for', () => {
        document.body.append(htmlElement('nav', { id: NAVIGATION_PANEL_ID }));
        expect(() => findPanelElements()).toThrow(`The page has no element with the id "${MAIN_PANEL_ID}". `);

        document.body.replaceChildren(htmlElement('main', { id: MAIN_PANEL_ID }));
        expect(() => findPanelElements()).toThrow(`The page has no element with the id "${NAVIGATION_PANEL_ID}". `);
    });

    it('names both ids when neither panel is in the page', () => {
        expect(() => findPanelElements()).toThrow(
            `The page has no element with the id "${NAVIGATION_PANEL_ID}" and "${MAIN_PANEL_ID}". `
            + 'The views must draw the two panels with the ids that src/services/drawn-page.ts imports.');
    });
});
