/**
 * The view of the navigation panel: the panel on the left of the page.
 *
 * It has one tab per layer ("Schema", "Data"). The panel of each tab shows the layer's "+" buttons,
 * which add tree items, and under them the layer's tree.
 */
import { htmlElement, htmlElementWithEventListeners } from '../dom/build-elements';
import { TREE_ITEM_KIND_LABELS } from '../domain/tree-item-kinds';
import { LAYER_DEFINITIONS, LAYERS, type Layer, type LayerAndTreeItemKind } from '../domain/layers';
import type { DispatchAction } from '../state/actions';
import type { TreeStateByLayer } from '../state/application-state';
import { getAddTreeItemButtonId, getLayerTabId } from '../state/focus-request-element-ids';
import type { PixelWidth } from '../state/pixels';
import { folderTreeView } from './folder-tree-view';
import { tabListView, tabPanelViewBuiltOnlyWhenInputsChange, tabView } from './tab-views';

/**
 * The id of the navigation panel's element. Two others refer to the panel by it: the resize handle, which
 * tells assistive technology that this is the element it resizes (resize-handle-view.ts), and the services,
 * which find the panel in the page to measure it (src/services/drawn-page.ts).
 */
export const NAVIGATION_PANEL_ID = 'Navigation-Panel';

/** The CSS classes of the navigation panel. The stylesheet lays the panel out from them (styles/tab-panel.css). */
const NAVIGATION_PANEL_CLASS = 'tab-panel tab-panel_navigation';

/** What the navigation panel is drawn from. */
export interface NavigationPanelViewOptions {
    /** The layer whose tab is selected. */
    readonly selectedLayer: Layer;
    /** The state of each layer's tree. */
    readonly treeByLayer: TreeStateByLayer;
    /** The width the user gave the panel with the resize handle, or `null` when they never resized it. */
    readonly requestedNavigationPanelWidth: PixelWidth | null;
}

/** The navigation panel: the tabs of the layers, and for each layer its "+" buttons and its tree. */
export function navigationPanelView(options: NavigationPanelViewOptions, dispatchAction: DispatchAction): HTMLElement {
    const { selectedLayer, treeByLayer, requestedNavigationPanelWidth } = options;

    return htmlElement('section', {
        class: NAVIGATION_PANEL_CLASS,
        id: NAVIGATION_PANEL_ID,
        // A <section> with a name is a landmark: assistive technology lists it, and can jump to it
        'aria-label': 'Navigation',
        // Once the user has resized the panel, the width they asked for overrides the stylesheet's default.
        // Until then no width is written here, and the default applies (--navigation-panel-width in tokens.css).
        style: requestedNavigationPanelWidth !== null && `--navigation-panel-width: ${requestedNavigationPanelWidth}px`,
    },
        tabListView('Layers', LAYERS.map(layer => layerTabListItemView(layer, selectedLayer, dispatchAction))),
        LAYERS.map(layer => layerTabPanelView(layer, selectedLayer, treeByLayer, dispatchAction)));
}

/**
 * The navigation panel as it is before the panels have been measured: the panel itself, with nothing in it.
 * See `applicationWithEmptyPanelsView` (application-view.ts).
 */
export function emptyNavigationPanelView(): HTMLElement {
    return htmlElement('section', { class: NAVIGATION_PANEL_CLASS, id: NAVIGATION_PANEL_ID });
}

/** The tab of one layer, inside the <li> that the row of tabs expects. */
function layerTabListItemView(layer: Layer, selectedLayer: Layer, dispatchAction: DispatchAction): HTMLElement {
    // role="presentation": the <li> is only there for the markup. Assistive technology must see
    // the tabs as the direct children of the row of tabs.
    return htmlElement('li', { role: 'presentation' },
        tabView({
            tabId: getLayerTabId(layer),
            tabSelection: layer === selectedLayer ? 'selected' : 'not-selected',
            onSelected: () => dispatchAction({ type: 'selectLayer', layer }),
            onNavigationKeyPressed: direction => dispatchAction({ type: 'selectLayerReachedByNavigationKey', direction }),
        }, layer)); // the tab's text is the layer's name
}

/**
 * What a layer's tab shows: the layer's "+" buttons, and its tree.
 *
 * It is built only when the layer's tree, or whether its tab is selected, has changed. A tree is the
 * costliest part of the page to build, and most changes of the state leave it as it is: a change in the
 * other layer's tree, a tab selected in the main panel, a move of the resize handle.
 */
function layerTabPanelView(
    layer: Layer,
    selectedLayer: Layer,
    treeByLayer: TreeStateByLayer,
    dispatchAction: DispatchAction,
): HTMLElement {
    const treeState = treeByLayer[layer];
    return tabPanelViewBuiltOnlyWhenInputsChange(
        {
            tabId: getLayerTabId(layer),
            tabSelection: layer === selectedLayer ? 'selected' : 'not-selected',
            tabKeyStop: 'only-what-the-panel-contains', // the "+" buttons and the tree take the keyboard focus
        },
        [treeState, dispatchAction],
        () => [addTreeItemButtonsView(layer, dispatchAction), folderTreeView(treeState, layer, dispatchAction)],
    );
}

/** The row of "+" buttons of a layer: one for each kind of tree item that the layer's tree can contain. */
function addTreeItemButtonsView(layer: Layer, dispatchAction: DispatchAction): HTMLElement {
    return htmlElement('div', { class: 'add-tree-item-buttons' },
        LAYER_DEFINITIONS[layer].newTreeItemsThatCanBeAdded
            .map(newTreeItem => addTreeItemButtonView(newTreeItem, dispatchAction)));
}

/**
 * One "+" button, for example "+ Composite". Pressing it starts the naming of a new tree item of that kind.
 *
 * @param newTreeItem the layer of the button, and the kind of tree item that it adds: a pair that the
 *                    compiler knows to be allowed, taken from the layer's definition.
 */
function addTreeItemButtonView(newTreeItem: LayerAndTreeItemKind, dispatchAction: DispatchAction): HTMLElement {
    return htmlElementWithEventListeners('button', {
        type: 'button',
        id: getAddTreeItemButtonId(newTreeItem.layer, newTreeItem.treeItemKind),
    }, {
        // "click" is also what the browser sends when the button is pressed with Enter or Space.
        // The pair is passed on whole: taken apart, the compiler would no longer know that this kind goes with this layer.
        click: () => dispatchAction({ type: 'startNamingNewTreeItem', ...newTreeItem }),
        keydown: event => {
            // When the user presses Enter in the name input, the tree item is created and the keyboard focus comes
            // back to this button. If they are still holding Enter at that moment, the keyboard keeps sending
            // repeats of the key, now to this button, and each one would press it and start naming another tree item.
            // A repeat of Enter is therefore ignored: the button reacts to a new press only.
            // Only of Enter: a held Tab key, for example, must go on moving through the page.
            if (event.repeat && event.key === 'Enter') {
                event.preventDefault();
            }
        },
    }, `+ ${TREE_ITEM_KIND_LABELS[newTreeItem.treeItemKind]}`);
}
