/**
 * Small building blocks used by several of the update files in this folder.
 *
 * Like every function in src/state/, these are pure: each returns a new state (or a value)
 * and leaves the state it was given as it was.
 */
import type { Layer } from '../../domain/layers';
import type { TabNavigationDirection } from '../actions';
import type { ApplicationState, TreeState } from '../application-state';

/**
 * The state, with some properties of one layer's tree replaced.
 * The properties that are not named keep their value, and the other layer's tree is not touched.
 *
 *     changeTreeState(state, 'Schema', { currentTreeItemId: null })
 */
export function changeTreeState(state: ApplicationState, layer: Layer, changedProperties: Partial<TreeState>): ApplicationState {
    const changedTreeState: TreeState = { ...state.treeByLayer[layer], ...changedProperties };
    return { ...state, treeByLayer: { ...state.treeByLayer, [layer]: changedTreeState } };
}

/**
 * The state, asking for the keyboard focus to be moved to the element with this id.
 * Nothing moves here: the keyboard focus service does it after the page is drawn (see `FocusRequest`).
 *
 * @param elementId built with one of the functions of focus-request-element-ids.ts; or, for a tree item,
 *                  the item's own id, which is also the id of its element.
 */
export function requestFocusOnElement(state: ApplicationState, elementId: string): ApplicationState {
    return { ...state, focusRequest: { elementId } };
}

/**
 * The tab that a navigation key leads to, in a row of tabs. Used for the layer tabs and the entry tabs alike.
 *
 * A row of tabs wraps around: 'next' on the last tab leads to the first, 'previous' on the first to the last.
 *
 * @param tabsInOrder whatever stands for the tabs (layer names, entry ids), in the order they are shown.
 * @param currentTab  the tab that has the keyboard focus.
 * @returns the tab to go to; `undefined` when `currentTab` is not in the row.
 */
export function getTabReachedByNavigation<Tab>(
    tabsInOrder: readonly Tab[],
    currentTab: Tab,
    direction: TabNavigationDirection,
): Tab | undefined {
    const currentIndex = tabsInOrder.indexOf(currentTab);
    if (currentIndex < 0) {
        return undefined;
    }
    const lastIndex = tabsInOrder.length - 1;
    const indexReachedByDirection: Record<TabNavigationDirection, number> = {
        next: currentIndex === lastIndex ? 0 : currentIndex + 1,
        previous: currentIndex === 0 ? lastIndex : currentIndex - 1,
        first: 0,
        last: lastIndex,
    };
    return tabsInOrder[indexReachedByDirection[direction]];
}
