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
import { htmlElement, withEventListeners, type ElementChild } from '../dom/build-elements';
import { getKeyPressedWithoutModifiers } from '../dom/keyboard-events';
import type { TabNavigationDirection } from '../state/actions';

/**
 * The id of the panel that a tab shows when it is selected, made from the tab's id: "Schema-Tab-Content".
 * It works for layer tabs and entry tabs alike.
 *
 * A tab and its panel refer to each other by id, which is how assistive technology knows that they go
 * together: the tab says which panel it controls (`aria-controls`), and the panel says which tab
 * names it (`aria-labelledby`). Both are drawn by the views of this file, so nothing else needs this id.
 */
function getTabPanelId(tabId: string): string {
    return `${tabId}-Content`;
}

/** The key that leads to each direction, when pressed on a tab. */
const TAB_NAVIGATION_DIRECTION_BY_KEY: Record<string, TabNavigationDirection> = {
    ArrowLeft: 'previous',
    ArrowRight: 'next',
    Home: 'first',
    End: 'last',
};

/** What a tab needs to be drawn, and what it does. */
export interface TabViewOptions {
    /** The id of the tab's element. The tab's panel must be built with the same id: see `tabPanelView`. */
    readonly tabId: string;
    /** Whether this is the selected tab of its row. */
    readonly isSelected: boolean;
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
export function tabView(options: TabViewOptions, ...children: ElementChild[]): HTMLElement {
    const { tabId, isSelected, accessibleName, onSelected, onNavigationKeyPressed, onCloseKeyPressed } = options;

    const tabElement = htmlElement('button', {
        type: 'button',
        role: 'tab',
        id: tabId,
        'aria-label': accessibleName,
        'aria-controls': getTabPanelId(tabId),
        'aria-selected': String(isSelected),
        // Tells assistive technology which keys close the tab
        'aria-keyshortcuts': onCloseKeyPressed && 'Delete Backspace',
        tabindex: isSelected ? '0' : '-1',
    }, ...children);

    return withEventListeners(tabElement, {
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
    });
}

/**
 * A row of tabs.
 *
 * @param accessibleName   says what the tabs of this row are ("Layers", "Open entries"), for assistive technology.
 * @param tabListItemViews one <li> per tab, each holding a tab built with `tabView`. The caller builds
 *                         the <li> elements, because the two rows put different things in them.
 */
export function tabListView(accessibleName: string, tabListItemViews: HTMLElement[]): HTMLElement {
    return htmlElement('div', { class: 'tab-panel--tab-row' },
        htmlElement('ul', { role: 'tablist', 'aria-label': accessibleName }, tabListItemViews));
}

/** What the panel of a tab needs to be drawn. */
export interface TabPanelViewOptions {
    /** The id of the tab that shows this panel: the same `tabId` that was given to `tabView`. */
    readonly tabId: string;
    /** Whether the panel's tab is the selected one. Only the selected tab's panel is visible. */
    readonly isSelected: boolean;
    /**
     * True for a panel that has nothing inside it that can take the keyboard focus. The panel is then made
     * a stop for the Tab key itself; otherwise the Tab key would jump over the panel, and a keyboard user
     * would have no way to get to its content.
     */
    readonly isReachableWithTabKey?: boolean;
}

/**
 * The panel that a tab shows.
 *
 * The panels of ALL the tabs of a row are in the page at the same time; the stylesheet hides the ones whose
 * tab is not selected. Every tab points at its panel (`aria-controls`), and that only means something
 * if the panel exists. It also keeps what the page itself remembers about a panel, such as the text
 * being typed in it, while the user looks at another tab.
 */
export function tabPanelView(options: TabPanelViewOptions, ...children: ElementChild[]): HTMLElement {
    const { tabId, isSelected, isReachableWithTabKey = false } = options;

    return htmlElement('div', {
        class: isSelected ? 'tab-panel--tab-content tab-panel--tab-content_selected' : 'tab-panel--tab-content',
        id: getTabPanelId(tabId),
        role: 'tabpanel',
        'aria-labelledby': tabId, // the panel is announced with the name of its tab
        tabindex: isReachableWithTabKey && '0',
    }, ...children);
}
