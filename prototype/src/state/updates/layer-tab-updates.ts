/**
 * How the state changes when the user uses the layer tabs ("Schema" and "Data"),
 * at the top of the navigation panel.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import { LAYERS, type Layer } from '../../domain/layers';
import type { TabNavigationDirection } from '../actions';
import type { ApplicationState } from '../application-state';
import { getLayerTabId } from '../focus-request-element-ids';
import { requestFocusOnElement } from './common-state-changes';

/**
 * Shows a layer: its tab becomes the selected one, and its "+" buttons and its tree are the ones on screen.
 *
 * The keyboard focus is not moved: after a click, the browser has already put it on the tab that was clicked.
 */
export function selectLayer(state: ApplicationState, layer: Layer): ApplicationState {
    return { ...state, selectedLayer: layer };
}

/**
 * Handles an arrow key, Home or End pressed on a layer tab: the tab the key leads to is selected,
 * and the keyboard focus follows it. (With tabs, moving the focus and selecting are the same thing.)
 *
 * The row of layer tabs wraps around: 'next' on the last tab leads to the first, 'previous' on the first
 * to the last. (The row of entry tabs does the same, in entry-tab-updates.ts. The two are written out
 * separately on purpose: they are two rows of two different things, and each is free to change.)
 */
export function selectLayerReachedByNavigationKey(state: ApplicationState, direction: TabNavigationDirection): ApplicationState {
    const indexOfSelectedLayer = LAYERS.indexOf(state.selectedLayer);
    const indexOfLastLayer = LAYERS.length - 1;
    const indexReachedByDirection: Readonly<Record<TabNavigationDirection, number>> = {
        next: indexOfSelectedLayer === indexOfLastLayer ? 0 : indexOfSelectedLayer + 1,
        previous: indexOfSelectedLayer === 0 ? indexOfLastLayer : indexOfSelectedLayer - 1,
        first: 0,
        last: indexOfLastLayer,
    };
    const indexReached = indexReachedByDirection[direction];
    // The layer at that index. It is picked by going through the layers, starting from the selected one,
    // rather than read with `LAYERS[indexReached]`: the compiler can't know that an index computed here
    // is within the list, and would have the code handle a layer that is not there.
    const layerReached = LAYERS.reduce<Layer>(
        (layerPickedSoFar, layer, index) => index === indexReached ? layer : layerPickedSoFar,
        state.selectedLayer,
    );
    return requestFocusOnElement(selectLayer(state, layerReached), getLayerTabId(layerReached));
}
