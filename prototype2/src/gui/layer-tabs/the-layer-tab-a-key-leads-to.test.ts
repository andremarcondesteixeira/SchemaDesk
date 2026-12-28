/**
 * The rule of the keys on the layer tabs: which tab a key leads to, from each tab.
 */
import { expect, test } from 'vitest';
import { theLayerTabAKeyLeadsTo } from './the-layer-tab-a-key-leads-to';

test('ArrowRight leads to the next layer tab, and from the last one back to the first', () => {
    expect(theLayerTabAKeyLeadsTo('Schema', 'ArrowRight')).toBe('Data');
    expect(theLayerTabAKeyLeadsTo('Data', 'ArrowRight')).toBe('Schema');
});

test('ArrowLeft leads to the previous layer tab, and from the first one back to the last', () => {
    expect(theLayerTabAKeyLeadsTo('Data', 'ArrowLeft')).toBe('Schema');
    expect(theLayerTabAKeyLeadsTo('Schema', 'ArrowLeft')).toBe('Data');
});

test('Home leads to the first layer tab and End to the last, from any tab', () => {
    for (const selectedLayer of ['Schema', 'Data'] as const) {
        expect(theLayerTabAKeyLeadsTo(selectedLayer, 'Home')).toBe('Schema');
        expect(theLayerTabAKeyLeadsTo(selectedLayer, 'End')).toBe('Data');
    }
});

test('any other key leads to no layer tab', () => {
    expect(theLayerTabAKeyLeadsTo('Schema', 'Enter')).toBeUndefined();
    expect(theLayerTabAKeyLeadsTo('Data', 'ArrowDown')).toBeUndefined();
});
