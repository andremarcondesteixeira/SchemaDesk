/**
 * The layer tabs: the row of the two tabs, Schema and Data, at the top of the navigation panel, and
 * under it the panel of each application layer, of which only the selected layer's is shown
 * (G-10, G-12).
 */
import { useId, useState, type ReactElement } from 'react';

/** The application layers, in the order of their tabs in the row (G-10). */
const APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS = ['Schema', 'Data'] as const;

/**
 * An application layer, as the layer tabs name it. It names the layer of a tab and of a panel of
 * the GUI, and holds nothing of either layer's own types (D-1 to D-3).
 */
type ApplicationLayer = (typeof APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS)[number];

/** The layer whose tab is selected when the page opens (G-10). */
const LAYER_SELECTED_AT_START: ApplicationLayer = 'Schema';

/**
 * The layer tabs and the panels of the two application layers. A click on a tab selects it. A panel
 * is labelled by its tab, and the panel of the layer that is not selected stays in the page, hidden,
 * so that what it holds keeps its state (G-12).
 */
export function LayerTabs(): ReactElement {
    // Unique in the page, so that a tab and its panel can name each other by id
    const idOfTheseLayerTabs = useId();
    const idOfTheTabOf = (layer: ApplicationLayer): string => `${idOfTheseLayerTabs}-tab-of-${layer}`;
    const [selectedLayer, selectLayer] = useState<ApplicationLayer>(LAYER_SELECTED_AT_START);

    return (
        <div className="layer-tabs">
            <div className="layer-tabs-row" role="tablist" aria-label="Application layers">
                {APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS.map((layer) => (
                    <button
                        key={layer}
                        className="layer-tab"
                        type="button"
                        role="tab"
                        id={idOfTheTabOf(layer)}
                        aria-selected={layer === selectedLayer}
                        onClick={() => selectLayer(layer)}
                    >
                        {layer}
                    </button>
                ))}
            </div>
            {APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS.map((layer) => (
                <div
                    key={layer}
                    className="layer-panel"
                    role="tabpanel"
                    aria-labelledby={idOfTheTabOf(layer)}
                    hidden={layer !== selectedLayer}
                />
            ))}
        </div>
    );
}
