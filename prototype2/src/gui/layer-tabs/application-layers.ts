/**
 * The application layers, as the layer tabs name them and show them in a row.
 */

/** The application layers, in the order of their tabs in the row (G-10). */
export const APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS = ['Schema', 'Data'] as const;

/**
 * An application layer, as the layer tabs name it. It names the layer of a tab and of a panel of
 * the GUI, and holds nothing of either layer's own types (D-1 to D-3).
 */
export type ApplicationLayer = (typeof APPLICATION_LAYERS_IN_THE_ORDER_OF_THEIR_TABS)[number];
