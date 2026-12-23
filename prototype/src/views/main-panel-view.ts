/**
 * The view of the main panel: the panel on the right of the page.
 *
 * It has one tab per open entry. The panel of each tab will hold the entry's editor; the editors don't exist
 * yet, so for now each panel shows a placeholder with the entry's kind and name.
 * While no entry is open, the whole panel shows a "No entry open." message instead.
 */
import { htmlElement, htmlElementBuiltOnlyWhenInputsChange, htmlElementWithEventListeners } from '../dom/build-elements';
import { TREE_ITEM_KIND_LABELS } from '../domain/tree-item-kinds';
import { getAccessibleTreeItemName, hasUnsavedChanges, isEntryRemovedWhenItsTabCloses, type EntryId } from '../domain/tree-items';
import { LAYERS } from '../domain/layers';
import type { DispatchAction } from '../state/actions';
import type { TreeStateByLayer } from '../state/application-state';
import { getEntryTabId, NO_ENTRY_OPEN_MESSAGE_ID, type EntryTabId } from '../state/focus-request-element-ids';
import { getOpenEntries, type OpenEntry } from '../state/state-selectors';
import { iconView, unsavedChangesIndicatorView } from './icon-views';
import { tabListView, tabPanelView, tabView } from './tab-views';

/**
 * The id of the main panel's element. The services refer to the panel by it: they find it in the page
 * to measure it (src/services/drawn-page.ts).
 */
export const MAIN_PANEL_ID = 'Main-Panel';

/** The CSS classes of the main panel. The stylesheet lays the panel out from them (styles/tab-panel.css). */
const MAIN_PANEL_CLASS = 'tab-panel tab-panel_main';

/** How the id of the element that holds an entry's tab and the tab's close button is written. */
type EntryTabWithCloseButtonId = `${EntryTabId}-With-Close-Button`;

/**
 * The id of the element that holds an entry's tab together with the tab's close button:
 * "entry-3-Tab-With-Close-Button".
 *
 * Nothing else refers to it. The element has an id so that the page updater recognizes it from one drawing
 * to the next, and keeps it while other tabs open, close and change places
 * (see the rule at the top of src/dom/update-element-in-page.ts).
 */
function getEntryTabWithCloseButtonId(entryId: EntryId): EntryTabWithCloseButtonId {
    return `${getEntryTabId(entryId)}-With-Close-Button`;
}

/**
 * The main panel: one tab per open entry, or a message while no entry is open.
 *
 * It is built only when a tree has changed: the open entries are in the trees, and nothing else is shown here
 * (see `htmlElementBuiltOnlyWhenInputsChange` in src/dom/build-elements.ts). A move of the resize handle,
 * or of a tree item that is being dragged, leaves it as it is.
 *
 * @param treeByLayer the trees. The entries that are open, and their tabs, are worked out from them.
 */
export function mainPanelView(treeByLayer: TreeStateByLayer, dispatchAction: DispatchAction): HTMLElement {
    const treeItemsOfEveryLayer = LAYERS.map(layer => treeByLayer[layer].treeItemsById);

    return htmlElementBuiltOnlyWhenInputsChange('main', MAIN_PANEL_ID, [...treeItemsOfEveryLayer, dispatchAction], () => {
        const openEntries = getOpenEntries(treeByLayer);

        // <main> is a landmark: it tells assistive technology that this is the main content of the page
        return htmlElement('main', { class: MAIN_PANEL_CLASS, id: MAIN_PANEL_ID },
            openEntries.length === 0
                ? noEntryOpenMessageView()
                : [
                    tabListView('Open entries', openEntries.map(openEntry => entryTabWithCloseButtonView(openEntry, dispatchAction))),
                    ...openEntries.map(entryTabPanelView),
                ]);
    });
}

/**
 * The main panel as it is before the panels have been measured: the panel itself, with nothing in it.
 * See `applicationWithEmptyPanelsView` (application-view.ts).
 */
export function emptyMainPanelView(): HTMLElement {
    return htmlElement('main', { class: MAIN_PANEL_CLASS, id: MAIN_PANEL_ID });
}

/**
 * The message shown while no entry is open.
 *
 * `tabindex="-1"` makes it focusable by the code but not a stop for the Tab key. When the last tab is closed,
 * the keyboard focus is sent here (see `closeEntryTab`), so that it is not lost with the tab.
 */
function noEntryOpenMessageView(): HTMLElement {
    return htmlElement('p', { class: 'tab-panel--placeholder', id: NO_ENTRY_OPEN_MESSAGE_ID, tabindex: '-1' },
        'No entry open.');
}

/**
 * The tab of an open entry, with its close button.
 *
 * HTML does not allow a button inside a button, and a tab is a button. So the close button can't be inside
 * the tab: the two sit side by side in an <li>, which draws the border and the background around both,
 * so that together they look like one tab.
 *
 * The close button is for the mouse. It is not a stop for the Tab key (`tabindex="-1"`): from the keyboard,
 * Delete or Backspace on the tab closes it. Otherwise every tab would be two stops instead of one.
 *
 * CLOSING THE TAB OF AN ENTRY THAT WAS NEVER SAVED REMOVES THE ENTRY (a rule of the domain), so the close
 * button of such an entry says so before it is pressed: in its tooltip, and in the name that assistive
 * technology announces for it.
 */
function entryTabWithCloseButtonView({ entry, tabSelection }: OpenEntry, dispatchAction: DispatchAction): HTMLElement {
    const accessibleEntryName = getAccessibleTreeItemName(entry);
    const closeTab = () => dispatchAction({ type: 'closeEntryTab', entryId: entry.id });
    const isEntryRemovedByClosing = isEntryRemovedWhenItsTabCloses(entry);

    const entryTabView = tabView({
        tabId: getEntryTabId(entry.id),
        tabSelection,
        // "Order, Composite, unsaved": the same name as the entry's row in the tree, so that the icon
        // and the unsaved dot, which are only pictures, are said in words too
        accessibleName: accessibleEntryName,
        onSelected: () => dispatchAction({ type: 'selectEntryTab', entryId: entry.id }),
        onNavigationKeyPressed: direction =>
            dispatchAction({ type: 'selectEntryTabReachedByNavigationKey', fromEntryId: entry.id, direction }),
        onCloseKeyPressed: closeTab,
    },
        iconView(entry.kind),
        htmlElement('span', { class: 'tab-panel--tab-name' }, entry.name),
        hasUnsavedChanges(entry) && unsavedChangesIndicatorView());

    const closeButtonView = htmlElementWithEventListeners('button', {
        type: 'button',
        class: 'tab-panel--close-button',
        tabindex: '-1',
        'aria-label': isEntryRemovedByClosing
            ? `Close ${accessibleEntryName}, and remove it: it was never saved`
            : `Close ${accessibleEntryName}`,
        // The tooltip also teaches the keyboard shortcut
        title: isEntryRemovedByClosing ? 'Close and remove: it was never saved (Delete)' : 'Close (Delete)',
    }, { click: closeTab }, iconView('close'));

    // role="presentation": the <li> is only there for the markup and the looks.
    // The id lets the page keep this very element while other tabs open, close and change places.
    return htmlElement('li', { role: 'presentation', class: 'tab-panel--tab-with-close-button', id: getEntryTabWithCloseButtonId(entry.id) },
        entryTabView,
        closeButtonView);
}

/**
 * What an entry's tab shows. For now, a placeholder: the entry's kind and name, as in: Composite "Order".
 *
 * The placeholder has nothing that can take the keyboard focus, so the panel itself is made reachable
 * with the Tab key. Once an editor with its own fields is here, that will no longer be needed.
 */
function entryTabPanelView({ entry, tabSelection }: OpenEntry): HTMLElement {
    return tabPanelView({ tabId: getEntryTabId(entry.id), tabSelection, tabKeyStop: 'the-panel-itself' },
        htmlElement('p', { class: 'tab-panel--placeholder' }, `${TREE_ITEM_KIND_LABELS[entry.kind]} "${entry.name}"`));
}
