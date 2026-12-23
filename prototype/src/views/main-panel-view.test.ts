// @vitest-environment jsdom
// The main panel, for what the whole application can't show yet. Nothing can be saved in the prototype,
// so the application never has an entry that was saved: start-application.test.ts, which only does what
// a user can do, never draws the tab of one. Here the view is given a tree that has one.
import { describe, expect, it, vi } from 'vitest';
import { htmlElement } from '../dom/build-elements';
import { updateElementInPage } from '../dom/update-element-in-page';
import { addOrReplaceTreeItem, isEntry, type SaveState } from '../domain/tree-items';
import type { Action } from '../state/actions';
import { createInitialApplicationState, type TreeStateByLayer } from '../state/application-state';
import { toPixelWidth } from '../state/pixels';
import { updateApplicationState } from '../state/update-application-state';
import { mainPanelView } from './main-panel-view';

/**
 * The trees after the user added the enumeration "Status" to the Schema layer, which opened its tab,
 * with the entry in the given save state.
 */
function getTreesWithOpenEntryInSaveState(saveState: SaveState): TreeStateByLayer {
    const actionsThatAddStatus: readonly Action[] = [
        { type: 'startNamingNewTreeItem', layer: 'Schema', treeItemKind: 'enumeration' },
        { type: 'addTreeItemWithSubmittedName', layer: 'Schema', typedName: 'Status' },
    ];
    const initialState = createInitialApplicationState({ navigationPanel: toPixelWidth(384), bothPanels: toPixelWidth(1000) });
    const { treeByLayer } = actionsThatAddStatus.reduce(updateApplicationState, initialState);

    const entriesInSaveState = Object.values(treeByLayer.Schema.treeItemsById).filter(isEntry).map(entry => ({ ...entry, saveState }));
    const treeItemsById = entriesInSaveState.reduce(addOrReplaceTreeItem, treeByLayer.Schema.treeItemsById);
    return { ...treeByLayer, Schema: { ...treeByLayer.Schema, treeItemsById } };
}

/** Draws the main panel for these trees in jsdom's page, and returns the close button of its one tab. */
function drawMainPanelAndGetCloseButton(treeByLayer: TreeStateByLayer, dispatchAction: (action: Action) => void): HTMLElement {
    const pageElement = htmlElement('div');
    document.body.replaceChildren(pageElement);
    updateElementInPage(pageElement, htmlElement('div', {}, mainPanelView(treeByLayer, dispatchAction)));

    const closeButton = pageElement.querySelector('.tab-panel--close-button');
    if (!(closeButton instanceof HTMLElement)) {
        throw new Error(`The test looks for the close button of a tab, and the main panel was drawn as: ${pageElement.innerHTML}`);
    }
    return closeButton;
}

describe('the close button of an entry tab', () => {
    it('only says that it closes, for an entry that was saved: closing the tab leaves the entry in its tree', () => {
        const closeButton = drawMainPanelAndGetCloseButton(getTreesWithOpenEntryInSaveState('saved'), vi.fn());
        expect(closeButton.getAttribute('aria-label')).toBe('Close Status, Enumeration');
        expect(closeButton.title).toBe('Close (Delete)');
    });

    it('says the same for an entry that was saved and modified since, which goes back to how it was saved', () => {
        const closeButton = drawMainPanelAndGetCloseButton(getTreesWithOpenEntryInSaveState('modified'), vi.fn());
        expect(closeButton.getAttribute('aria-label')).toBe('Close Status, Enumeration, unsaved');
        expect(closeButton.title).toBe('Close (Delete)');
    });

    it('says that the entry goes away too, for an entry that was never saved', () => {
        const closeButton = drawMainPanelAndGetCloseButton(getTreesWithOpenEntryInSaveState('new'), vi.fn());
        expect(closeButton.getAttribute('aria-label')).toBe('Close Status, Enumeration, unsaved, and remove it: it was never saved');
        expect(closeButton.title).toBe('Close and remove: it was never saved (Delete)');
    });

    it('asks for the tab of its entry to be closed when it is clicked', () => {
        const dispatchAction = vi.fn();
        const treeByLayer = getTreesWithOpenEntryInSaveState('saved');
        drawMainPanelAndGetCloseButton(treeByLayer, dispatchAction).click();

        const idsOfEntries = Object.values(treeByLayer.Schema.treeItemsById).filter(isEntry).map(entry => entry.id);
        expect(dispatchAction).toHaveBeenCalledExactlyOnceWith({ type: 'closeEntryTab', entryId: idsOfEntries[0] });
    });

    it('is looked for in a page that has one: the helper of this file says what was drawn when there is none', () => {
        const treesWithNoEntryOpen = createInitialApplicationState({ navigationPanel: toPixelWidth(384), bothPanels: toPixelWidth(1000) }).treeByLayer;
        expect(() => drawMainPanelAndGetCloseButton(treesWithNoEntryOpen, vi.fn()))
            .toThrow('The test looks for the close button of a tab, and the main panel was drawn as: <main');
    });
});
