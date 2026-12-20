/**
 * The view of the main panel: the panel on the right of the page.
 *
 * It has one tab per open entry. The panel of each tab will hold the entry's editor; the editors don't exist
 * yet, so for now each panel shows a placeholder with the entry's kind and name.
 * While no entry is open, the whole panel shows a "No entry open." message instead.
 */
import { htmlElement, withEventListeners } from '../dom/build-elements';
import { TREE_ITEM_KIND_LABELS } from '../domain/tree-item-kinds';
import { getAccessibleTreeItemName, hasUnsavedChanges, type Entry } from '../domain/tree-items';
import type { DispatchAction } from '../state/actions';
import type { ApplicationState } from '../state/application-state';
import { getEntryTabId, NO_ENTRY_OPEN_MESSAGE_ID } from '../state/focus-request-element-ids';
import { getOpenEntries } from '../state/state-selectors';
import { iconView, unsavedChangesIndicatorView } from './icon-views';
import { tabListView, tabPanelView, tabView } from './tab-views';

/**
 * The id of the main panel's element. The services refer to the panel by it: they find it in the page
 * to measure it (src/services/drawn-page.ts).
 */
export const MAIN_PANEL_ID = 'Main-Panel';

/**
 * The id of the element that holds an entry's tab together with the tab's close button:
 * "tree-item-3-Tab-With-Close-Button".
 *
 * Nothing else refers to it. The element has an id so that the page updater recognizes it from one drawing
 * to the next, and keeps it while other tabs open, close and change places
 * (see the rule at the top of src/dom/update-element-in-page.ts).
 */
function getEntryTabWithCloseButtonId(entryId: string): string {
    return `${getEntryTabId(entryId)}-With-Close-Button`;
}

export function mainPanelView(state: ApplicationState, dispatchAction: DispatchAction): HTMLElement {
    const openEntries = getOpenEntries(state);
    const isEntrySelected = (entry: Entry) => entry.id === state.selectedEntryId;

    // <main> is a landmark: it tells assistive technology that this is the main content of the page
    return htmlElement('main', { class: 'tab-panel tab-panel_main', id: MAIN_PANEL_ID },
        openEntries.length === 0
            ? noEntryOpenMessageView()
            : [
                tabListView('Open entries',
                    openEntries.map(entry => entryTabWithCloseButtonView(entry, isEntrySelected(entry), dispatchAction))),
                ...openEntries.map(entry => entryTabPanelView(entry, isEntrySelected(entry))),
            ]);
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
 */
function entryTabWithCloseButtonView(entry: Entry, isSelected: boolean, dispatchAction: DispatchAction): HTMLElement {
    const accessibleEntryName = getAccessibleTreeItemName(entry);
    const closeTab = () => dispatchAction({ type: 'closeEntryTab', entryId: entry.id });

    const entryTabView = tabView({
        tabId: getEntryTabId(entry.id),
        isSelected,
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

    const closeButtonView = withEventListeners(
        htmlElement('button', {
            type: 'button',
            class: 'tab-panel--close-button',
            tabindex: '-1',
            'aria-label': `Close ${accessibleEntryName}`,
            title: 'Close (Delete)', // the tooltip also teaches the keyboard shortcut
        }, iconView('close')),
        { click: closeTab });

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
function entryTabPanelView(entry: Entry, isSelected: boolean): HTMLElement {
    return tabPanelView({ tabId: getEntryTabId(entry.id), isSelected, isReachableWithTabKey: true },
        htmlElement('p', { class: 'tab-panel--placeholder' }, `${TREE_ITEM_KIND_LABELS[entry.kind]} "${entry.name}"`));
}
