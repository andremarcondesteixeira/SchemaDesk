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
import { getTabReachedByNavigation, requestFocusOnElement } from './shared-update-helpers';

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
 */
export function selectLayerReachedByNavigationKey(state: ApplicationState, direction: TabNavigationDirection): ApplicationState {
    const layerReached = getTabReachedByNavigation(LAYERS, state.selectedLayer, direction) ?? state.selectedLayer;
    return requestFocusOnElement(selectLayer(state, layerReached), getLayerTabId(layerReached));
}
