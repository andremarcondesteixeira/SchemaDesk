/**
 * The view of the navigation panel: the panel on the left of the page.
 *
 * It has one tab per layer ("Schema", "Data"). The panel of each tab shows the layer's "+" buttons,
 * which add items, and under them the layer's tree.
 */
import { htmlElement, withEventListeners } from '../dom/build-elements';
import { ITEM_KIND_LABELS, type ItemKind } from '../domain/item-kinds';
import { LAYER_DEFINITIONS, LAYERS, type Layer } from '../domain/layers';
import type { DispatchAction } from '../state/actions';
import type { ApplicationState } from '../state/application-state';
import { getAddItemButtonId, getLayerTabId, NAVIGATION_PANEL_ID } from '../state/page-element-ids';
import { folderTreeView } from './folder-tree-view';
import { tabListView, tabPanelView, tabView } from './tab-views';

export function navigationPanelView(state: ApplicationState, dispatchAction: DispatchAction): HTMLElement {
    return htmlElement('section', {
        class: 'tab-panel tab-panel_navigation',
        id: NAVIGATION_PANEL_ID,
        // A <section> with a name is a landmark: assistive technology lists it, and can jump to it
        'aria-label': 'Navigation',
        // Once the user has resized the panel, the width they asked for overrides the stylesheet's default.
        // Until then no width is written here, and the default applies (--navigation-panel-width in tokens.css).
        style: state.requestedNavigationPanelWidth !== null
            && `--navigation-panel-width: ${state.requestedNavigationPanelWidth}px`,
    },
        tabListView('Layers', LAYERS.map(layer => layerTabListItemView(state, layer, dispatchAction))),
        LAYERS.map(layer => layerTabPanelView(state, layer, dispatchAction)));
}

/** The tab of one layer, inside the <li> that the row of tabs expects. */
function layerTabListItemView(state: ApplicationState, layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    // role="presentation": the <li> is only there for the markup. Assistive technology must see
    // the tabs as the direct children of the row of tabs.
    return htmlElement('li', { role: 'presentation' },
        tabView({
            tabId: getLayerTabId(layer),
            isSelected: layer === state.selectedLayer,
            onSelected: () => dispatchAction({ type: 'layerTabSelected', layer }),
            onNavigationKeyPressed: direction => dispatchAction({ type: 'layerTabNavigationKeyPressed', direction }),
        }, layer)); // the tab's text is the layer's name
}

/** What a layer's tab shows: the layer's "+" buttons, and its tree. */
function layerTabPanelView(state: ApplicationState, layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    return tabPanelView({ tabId: getLayerTabId(layer), isSelected: layer === state.selectedLayer },
        addItemButtonsView(layer, dispatchAction),
        folderTreeView(state.treeByLayer[layer], layer, dispatchAction));
}

/** The row of "+" buttons of a layer: one for each kind of item that the layer's tree can contain. */
function addItemButtonsView(layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    return htmlElement('div', { class: 'add-item-buttons' },
        LAYER_DEFINITIONS[layer].itemKindsThatCanBeAdded.map(itemKind => addItemButtonView(layer, itemKind, dispatchAction)));
}

/** One "+" button, for example "+ Composite". Pressing it starts the naming of a new item of that kind. */
function addItemButtonView(layer: Layer, itemKind: ItemKind, dispatchAction: DispatchAction): HTMLElement {
    const buttonElement = htmlElement('button', { type: 'button', id: getAddItemButtonId(layer, itemKind) },
        `+ ${ITEM_KIND_LABELS[itemKind]}`);

    return withEventListeners(buttonElement, {
        // "click" is also what the browser sends when the button is pressed with Enter or Space
        click: () => dispatchAction({ type: 'addItemButtonPressed', layer, itemKind }),
        keydown: event => {
            // When the user presses Enter in the name input, the item is created and the keyboard focus comes
            // back to this button. If they are still holding Enter at that moment, the keyboard keeps sending
            // repeats of the key, now to this button, and each one would press it and start naming another item.
            // A repeat of Enter is therefore ignored: the button reacts to a new press only.
            // Only of Enter: a held Tab key, for example, must go on moving through the page.
            if (event.repeat && event.key === 'Enter') {
                event.preventDefault();
            }
        },
    });
}
