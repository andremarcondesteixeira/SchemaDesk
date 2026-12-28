/**
 * The layer tabs: the row of the two tabs, Schema and Data, at the top of the navigation panel, and
 * under it the panel of each application layer, of which only the selected layer's is shown
 * (G-10, G-12).
 */
import { useId, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS, type ApplicationLayer } from './application-layers';
import { theLayerTabAKeyLeadsTo } from './the-layer-tab-a-key-leads-to';

/** The layer whose tab is selected when the page opens (G-10). */
const LAYER_SELECTED_AT_START: ApplicationLayer = 'Schema';

/**
 * The layer tabs and the panels of the two application layers. A click on a tab selects it, and so
 * does a key that leads to it from the focused tab, which moves the focus there too (G-11). Only the
 * selected tab is a stop of the Tab key, so the focused tab is always the selected one. A panel
 * is labelled by its tab, and the panel of the layer that is not selected stays in the page, hidden,
 * so that what it holds keeps its state (G-12).
 *
 * @param props.contentOfTheSchemaPanel What the panel of the Schema layer holds.
 * @param props.contentOfTheDataPanel What the panel of the Data layer holds.
 */
export function LayerTabs(props: { readonly contentOfTheSchemaPanel: ReactNode; readonly contentOfTheDataPanel: ReactNode }): ReactElement {
    // Unique in the page, so that a tab and its panel can name each other by id
    const idOfTheseLayerTabs = useId();
    const idOfTheTabOf = (layer: ApplicationLayer): string => `${idOfTheseLayerTabs}-tab-of-${layer}`;
    const [selectedLayer, selectLayer] = useState<ApplicationLayer>(LAYER_SELECTED_AT_START);
    // The element of each tab, by its layer, to move the focus to the tab that a key selects. React's
    // types allow a ref to receive null, which React 19 no longer passes when the ref returns a cleanup.
    const tabElementOfEachLayer = useRef(new Map<ApplicationLayer, HTMLButtonElement | null>());

    const selectTheLayerTabTheKeyLeadsTo = (keyboardEvent: KeyboardEvent): void => {
        const layerTheKeyLeadsTo = theLayerTabAKeyLeadsTo(selectedLayer, keyboardEvent);
        if (layerTheKeyLeadsTo === undefined) {
            return;
        }
        selectLayer(layerTheKeyLeadsTo);
        tabElementOfEachLayer.current.get(layerTheKeyLeadsTo)?.focus();
    };

    // The panel of a layer, labelled by its tab, and hidden while another layer is selected
    const panelOf = (layer: ApplicationLayer, content: ReactNode): ReactElement => (
        <div className="layer-panel" role="tabpanel" aria-labelledby={idOfTheTabOf(layer)} hidden={layer !== selectedLayer}>
            {content}
        </div>
    );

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
                        // The selected tab alone is a stop of the Tab key; the keys lead to the other one
                        tabIndex={layer === selectedLayer ? 0 : -1}
                        onClick={() => selectLayer(layer)}
                        onKeyDown={selectTheLayerTabTheKeyLeadsTo}
                        ref={(tabElement) => {
                            tabElementOfEachLayer.current.set(layer, tabElement);
                            return () => {
                                tabElementOfEachLayer.current.delete(layer);
                            };
                        }}
                    >
                        {layer}
                    </button>
                ))}
            </div>
            {panelOf('Schema', props.contentOfTheSchemaPanel)}
            {panelOf('Data', props.contentOfTheDataPanel)}
        </div>
    );
}
