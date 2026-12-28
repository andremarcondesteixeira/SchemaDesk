/**
 * The rule of the keys on the layer tabs (G-11): which tab a key leads to. It is written for a row
 * of any length, and computes only: the component that calls it selects the tab and moves the focus.
 */
import { APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS, type ApplicationLayer } from './application-layers';

/**
 * A key press, as the browser gives it, narrowed to what the rule reads: the key, by the name the
 * browser gives it, and whether Alt, Ctrl, Meta or Shift was held with it. A keyboard event of the
 * browser, or of React, is one.
 */
export type AKeyPress = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

/**
 * The layer whose tab a key leads to, from the tab of the selected layer: ArrowRight the next and
 * ArrowLeft the previous, each wrapping around, Home the first and End the last. A key pressed with
 * Alt, Ctrl, Meta or Shift leads to no tab: it is left to the browser, whose shortcuts many of them are.
 *
 * @param selectedLayer The layer whose tab is selected, and focused, when the key is pressed.
 * @param keyPress The key press, as the browser gives it: the key and the modifiers held with it.
 * @returns The layer whose tab the key leads to, or `undefined` for a key that leads to no tab.
 */
export function theLayerTabAKeyLeadsTo(selectedLayer: ApplicationLayer, keyPress: AKeyPress): ApplicationLayer | undefined {
    if (keyPress.altKey || keyPress.ctrlKey || keyPress.metaKey || keyPress.shiftKey) {
        return undefined;
    }
    const layers = APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS;
    const positionOfTheSelectedLayer = layers.indexOf(selectedLayer);
    switch (keyPress.key) {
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
