/**
 * The entry tab scrolling service: brings the selected entry tab into sight when another tab becomes
 * the selected one.
 *
 * The main panel shows the entry tabs in rows, and when there are more rows than it has room for, the rows
 * scroll (styles/tab-panel.css). A tab that is opened, or selected from a tree, may then be in a row that
 * is scrolled out of sight: the user would see the entry's content change, and not see which tab it is.
 *
 * Scrolling is something that is done to the page, and the update functions never touch the page.
 * So this service watches the state for "another entry's tab is the selected one now", and scrolls.
 *
 * It must be told of a change of the state AFTER the page rendering service: a tab that has just been
 * opened is not in the page until the page has been drawn for the new state. The store calls its listeners
 * in the order they subscribed, and the page rendering service always subscribes first (the compiler sees
 * to it: see src/services/drawn-page.ts).
 */
import { getEntryTabId } from '../../state/focus-request-element-ids';
import { getOpenEntryOfSelectedTab } from '../../state/state-selectors';
import type { StateFollowingServiceStarter } from '../kinds-of-service';

/** Starts bringing the selected entry tab into sight each time another tab becomes the selected one. */
export const startEntryTabScrollingService: StateFollowingServiceStarter = store => {
    store.subscribeToStateChanges((newState, previousState) => {
        // The tabs are in the trees (see src/domain/entry-tabs.ts). Most changes of the state leave the trees
        // as they were (every move of the pointer while a panel is resized, for example): the selected tab
        // can't have changed then, and nothing is worked out
        if (newState.treeByLayer === previousState.treeByLayer) {
            return;
        }
        const idOfEntryOfSelectedTab = getOpenEntryOfSelectedTab(newState.treeByLayer)?.entry.id;
        const idOfEntryOfSelectedTabBefore = getOpenEntryOfSelectedTab(previousState.treeByLayer)?.entry.id;
        if (idOfEntryOfSelectedTab === undefined || idOfEntryOfSelectedTab === idOfEntryOfSelectedTabBefore) {
            return; // no tab is open, or the selected tab is the same as before
        }
        // 'nearest' scrolls as little as it takes, and not at all when the tab is in sight already
        document.getElementById(getEntryTabId(idOfEntryOfSelectedTab))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
};
