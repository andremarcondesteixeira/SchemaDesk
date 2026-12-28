/**
 * The rule of the keys on the layer tabs (G-11): which tab a key leads to. It is written for a row
 * of any length, and computes only: the component that calls it selects the tab and moves the focus.
 */
import { APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS, type ApplicationLayer } from './application-layers';

/**
 * The layer whose tab a key leads to, from the tab of the selected layer: ArrowRight the next and
 * ArrowLeft the previous, each wrapping around, Home the first and End the last.
 *
 * @param selectedLayer The layer whose tab is selected, and focused, when the key is pressed.
 * @param key The key, as the browser names it (`KeyboardEvent.key`).
 * @returns The layer whose tab the key leads to, or `undefined` for a key that leads to no tab.
 */
export function theLayerTabAKeyLeadsTo(selectedLayer: ApplicationLayer, key: string): ApplicationLayer | undefined {
    const layers = APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS;
    const positionOfTheSelectedLayer = layers.indexOf(selectedLayer);
    switch (key) {
        case 'ArrowRight':
            return layers[(positionOfTheSelectedLayer + 1) % layers.length];
        case 'ArrowLeft':
            // Adding the length first keeps the position from going below zero before the remainder
            return layers[(positionOfTheSelectedLayer - 1 + layers.length) % layers.length];
        case 'Home':
            return layers[0];
        case 'End':
            return layers[layers.length - 1];
        default:
            return undefined;
    }
}
