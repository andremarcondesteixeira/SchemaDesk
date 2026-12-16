import { h, on } from '../dom/build';
import { addButtonId, layerTabId, NAVIGATION_PANEL_ID } from '../element-ids';
import { KIND_LABELS, LAYER_INFO, LAYERS, type Layer } from '../kinds';
import type { AppState } from '../state';
import type { Dispatch } from '../update';
import { folderTree } from './folder-tree';
import { tab, tabContent } from './tabs';

/** The left panel: one tab per layer, each showing the buttons that add items and the layer's tree. */
export function navigationPanel(state: AppState, dispatch: Dispatch): HTMLElement {
    return h('section', {
        class: 'tab-panel tab-panel_navigation',
        id: NAVIGATION_PANEL_ID,
        style: state.navigationWidth !== null && `--left-panel-width: ${state.navigationWidth}px`,
    },
        h('nav', { class: 'tab-panel--header' },
            h('ul', { role: 'tablist' }, LAYERS.map(layer => h('li', { role: 'presentation' }, tab({
                id: layerTabId(layer),
                selected: layer === state.layer,
                onSelect: () => dispatch({ type: 'layerSelected', layer }),
                onMove: move => dispatch({ type: 'layerTabMoved', move }),
            }, layer))))),
        LAYERS.map(layer => tabContent(layerTabId(layer), layer === state.layer,
            toolbar(layer, dispatch),
            folderTree(state.trees[layer], layer, dispatch))));
}

function toolbar(layer: Layer, dispatch: Dispatch): HTMLElement {
    return h('div', { class: 'toolbar' }, LAYER_INFO[layer].kinds.map(kind =>
        on(h('button', { type: 'button', id: addButtonId(layer, kind) }, `+ ${KIND_LABELS[kind]}`), {
            click: () => dispatch({ type: 'namingStarted', layer, kind }),
            keydown: event => {
                // The focus comes back here when a name is entered. If Enter is still held then,
                // it must not press the button again.
                if (event.repeat) {
                    event.preventDefault();
                }
            },
        })));
}
