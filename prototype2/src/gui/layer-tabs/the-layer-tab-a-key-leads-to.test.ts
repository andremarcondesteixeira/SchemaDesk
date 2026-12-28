/**
 * The rule of the keys on the layer tabs: which tab a key leads to, from each tab.
 */
import { expect, test } from 'vitest';
import { theLayerTabAKeyLeadsTo, type AKeyPress } from './the-layer-tab-a-key-leads-to';

/** A press of the key, by the name the browser gives it, with no modifier held, unless some are given. */
function aPressOf(key: string, modifiersHeld: Partial<Omit<AKeyPress, 'key'>> = {}): AKeyPress {
    return { key, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...modifiersHeld };
}

test('ArrowRight leads to the next layer tab, and from the last one back to the first', () => {
    expect(theLayerTabAKeyLeadsTo('Schema', aPressOf('ArrowRight'))).toBe('Data');
    expect(theLayerTabAKeyLeadsTo('Data', aPressOf('ArrowRight'))).toBe('Schema');
});

test('ArrowLeft leads to the previous layer tab, and from the first one back to the last', () => {
    expect(theLayerTabAKeyLeadsTo('Data', aPressOf('ArrowLeft'))).toBe('Schema');
    expect(theLayerTabAKeyLeadsTo('Schema', aPressOf('ArrowLeft'))).toBe('Data');
});

test('Home leads to the first layer tab and End to the last, from any tab', () => {
    for (const selectedLayer of ['Schema', 'Data'] as const) {
        expect(theLayerTabAKeyLeadsTo(selectedLayer, aPressOf('Home'))).toBe('Schema');
        expect(theLayerTabAKeyLeadsTo(selectedLayer, aPressOf('End'))).toBe('Data');
    }
});

test('any other key leads to no layer tab', () => {
    expect(theLayerTabAKeyLeadsTo('Schema', aPressOf('Enter'))).toBeUndefined();
    expect(theLayerTabAKeyLeadsTo('Data', aPressOf('ArrowDown'))).toBeUndefined();
});

test('an arrow key, Home or End pressed with Alt, Ctrl, Meta or Shift leads to no layer tab, from any tab', () => {
    for (const selectedLayer of ['Schema', 'Data'] as const) {
        for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
            for (const modifierHeld of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
                expect(theLayerTabAKeyLeadsTo(selectedLayer, aPressOf(key, { [modifierHeld]: true })), `${modifierHeld} with ${key} from ${selectedLayer}`).toBeUndefined();
            }
        }
    }
});
