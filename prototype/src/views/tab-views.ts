/**
 * The views that make up a set of tabs: a tab, the row that tabs sit in, and the panel that a tab shows.
 *
 * The navigation panel uses them for the layer tabs, and the main panel for the entry tabs, so both sets
 * of tabs look and behave the same. They follow the ARIA "tabs" pattern, which is what tells assistive
 * technology that these elements are tabs, which one is selected, and which panel belongs to which tab.
 *
 * These views know nothing about layers or entries. Whoever uses them says what happens when a tab
 * is selected, by passing functions (`onSelected`, ...).
 */
import {
    htmlElement, htmlElementBuiltOnlyWhenInputsChange, htmlElementWithEventListeners, type ElementChild,
} from '../dom/build-elements';
import { getKeyPressedWithoutModifiers } from '../dom/keyboard-events';
import type { TabNavigationDirection } from '../state/actions';
import type { TabSelection } from '../state/application-state';
import type { EntryTabId, LayerTabId } from '../state/focus-request-element-ids';

/** The id of a tab: the id of a layer's tab, or the id of an entry's tab. Tabs get the keyboard focus by it. */
export type TabId = LayerTabId | EntryTabId;

/** The id of the panel of a tab: the tab's id, then "-Content". */
type TabPanelId = `${TabId}-Content`;

/**
 * The id of the panel that a tab shows when it is selected, made from the tab's id: "Schema-Tab-Content".
 * It works for layer tabs and entry tabs alike.
 *
 * A tab and its panel refer to each other by id, which is how assistive technology knows that they go
 * together: the tab says which panel it controls (`aria-controls`), and the panel says which tab
 * names it (`aria-labelledby`). Both are drawn by the views of this file, so nothing else needs this id.
 */
function getTabPanelId(tabId: TabId): TabPanelId {
    return `${tabId}-Content`;
}

/** The key that leads to each direction, when pressed on a tab. */
const TAB_NAVIGATION_DIRECTION_BY_KEY: Readonly<Record<string, TabNavigationDirection>> = {
    ArrowLeft: 'previous',
    ArrowRight: 'next',
    Home: 'first',
    End: 'last',
};

/** What a tab needs to be drawn, and what it does. */
export interface TabViewOptions {
    /** The id of the tab's element. The tab's panel must be built with the same id: see `tabPanelView`. */
    readonly tabId: TabId;
    /** Whether this is the selected tab of its row. */
    readonly tabSelection: TabSelection;
    /**
     * The name that assistive technology announces for the tab.
     * Leave it out when the tab's own text says it all, as for the layer tabs.
     */
    readonly accessibleName?: string;
    /** Called when the user clicks the tab. */
    readonly onSelected: () => void;
    /** Called when the user presses an arrow key, Home or End on the tab, to go to another tab of the row. */
    readonly onNavigationKeyPressed: (direction: TabNavigationDirection) => void;
    /**
     * Called when the user presses Delete or Backspace on the tab.
     * Give it only for tabs that can be closed: without it, those keys do nothing.
     */
    readonly onCloseKeyPressed?: () => void;
}

/**
 * One tab.
 *
 * Only the selected tab of a row can be reached with the Tab key (`tabindex="0"`); from there,
 * the arrow keys reach the others (`tabindex="-1"`: focusable, but skipped by the Tab key).
 * A row of tabs is then a single stop on the way through the page, however many tabs it has.
 *
 * @param children what is shown inside the tab: its text, and for entry tabs an icon and the unsaved dot.
 */
export function tabView(options: TabViewOptions, ...children: readonly ElementChild[]): HTMLElement {
    const { tabId, tabSelection, accessibleName, onSelected, onNavigationKeyPressed, onCloseKeyPressed } = options;
    const isSelected = tabSelection === 'selected';

    return htmlElementWithEventListeners('button', {
        type: 'button',
        role: 'tab',
        id: tabId,
        'aria-label': accessibleName,
        'aria-controls': getTabPanelId(tabId),
        'aria-selected': String(isSelected),
        // Tells assistive technology which keys close the tab
        'aria-keyshortcuts': onCloseKeyPressed && 'Delete Backspace',
        tabindex: isSelected ? '0' : '-1',
    }, {
        click: onSelected,
        keydown: event => {
            const key = getKeyPressedWithoutModifiers(event);
            const direction = key === undefined ? undefined : TAB_NAVIGATION_DIRECTION_BY_KEY[key];

            if (direction) {
                event.preventDefault(); // the key did its job here: the browser must not also scroll the page with it
                onNavigationKeyPressed(direction);
            } else if ((key === 'Delete' || key === 'Backspace') && onCloseKeyPressed) {
                // Backspace too: it is the key that Mac keyboards label "delete"
                event.preventDefault(); // the key belongs to the tab, even when it is ignored just below
                // Only on the press itself, not on the repeats that the keyboard sends while the key is held:
                // closing a tab moves the focus to the next tab, and the repeats would close that one too
                if (!event.repeat) {
                    onCloseKeyPressed();
                }
            }
        },
    }, ...children);
}

/**
 * A row of tabs.
 *
 * @param accessibleName   says what the tabs of this row are ("Layers", "Open entries"), for assistive technology.
 * @param tabListItemViews one <li> per tab, each holding a tab built with `tabView`. The caller builds
 *                         the <li> elements, because the two rows put different things in them.
 */
export function tabListView(accessibleName: string, tabListItemViews: readonly HTMLElement[]): HTMLElement {
    return htmlElement('div', { class: 'tab-panel--tab-row' },
        htmlElement('ul', { role: 'tablist', 'aria-label': accessibleName }, tabListItemViews));
}

/**
 * What the Tab key stops on, when it comes to the panel of a tab:
 *
 *   - 'the-panel-itself':              for a panel that has nothing inside it that can take the keyboard focus.
 *                                      The panel is then a stop for the Tab key itself; otherwise the Tab key
 *                                      would jump over it, and a keyboard user would have no way to get to
 *                                      its content.
 *   - 'only-what-the-panel-contains':  for a panel with buttons, fields or tree items inside it.
 *                                      The Tab key goes to those, and the panel is not one more stop.
 */
export type TabKeyStopOfTabPanel = 'the-panel-itself' | 'only-what-the-panel-contains';

/** What the panel of a tab needs to be drawn. */
export interface TabPanelViewOptions {
    /** The id of the tab that shows this panel: the same `tabId` that was given to `tabView`. */
    readonly tabId: TabId;
    /** Whether the panel's tab is the selected one. Only the selected tab's panel is visible. */
    readonly tabSelection: TabSelection;
    readonly tabKeyStop: TabKeyStopOfTabPanel;
}

/**
 * The panel that a tab shows.
 *
 * The panels of ALL the tabs of a row are in the page at the same time; the stylesheet hides the ones whose
 * tab is not selected. Every tab points at its panel (`aria-controls`), and that only means something
 * if the panel exists. It also keeps what the page itself remembers about a panel, such as the text
 * being typed in it, while the user looks at another tab.
 */
export function tabPanelView(options: TabPanelViewOptions, ...children: readonly ElementChild[]): HTMLDivElement {
    const { tabId, tabSelection, tabKeyStop } = options;

    return htmlElement('div', {
        class: tabSelection === 'selected' ? 'tab-panel--tab-content tab-panel--tab-content_selected' : 'tab-panel--tab-content',
        id: getTabPanelId(tabId),
        role: 'tabpanel',
        'aria-labelledby': tabId, // the panel is announced with the name of its tab
        tabindex: tabKeyStop === 'the-panel-itself' && '0',
    }, ...children);
}

/**
 * The panel that a tab shows, built only when what it is built from has changed
 * (see `htmlElementBuiltOnlyWhenInputsChange` in src/dom/build-elements.ts).
 *
 * It is for a panel whose content is costly to build and often stays the same from one drawing of the page
 * to the next: the panel of a layer, which holds the layer's whole tree.
 *
 * @param inputsOfChildren everything that `buildChildren` reads to build what the panel contains.
 * @param buildChildren    builds what the panel contains. It is called only when an input has changed.
 */
export function tabPanelViewBuiltOnlyWhenInputsChange(
    options: TabPanelViewOptions,
    inputsOfChildren: readonly unknown[],
    buildChildren: () => readonly ElementChild[],
): HTMLElement {
    return htmlElementBuiltOnlyWhenInputsChange(
        'div',
        getTabPanelId(options.tabId),
        [options.tabSelection, options.tabKeyStop, ...inputsOfChildren],
        () => tabPanelView(options, ...buildChildren()),
    );
}
