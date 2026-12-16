export type EntryKind = 'composite' | 'enumeration' | 'collection' | 'chart';

/** A folder only organizes entries; every other kind is an entry, which opens in a tab and can be unsaved. */
export type ItemKind = 'folder' | EntryKind;

/** What each kind is called on screen. Its icon is the <symbol> "icon-<kind>" in prototype.html. */
export const KIND_LABELS: Record<ItemKind, string> = {
    folder: 'Folder',
    composite: 'Composite',
    enumeration: 'Enumeration',
    collection: 'Collection',
    chart: 'Chart',
};

export const LAYERS = ['Schema', 'Data'] as const;

/** A layer has its own tab in the navigation panel, and its own tree. Its name is also its label. */
export type Layer = (typeof LAYERS)[number];

export const LAYER_INFO: Record<Layer, { kinds: readonly ItemKind[]; emptyMessage: string }> = {
    // The kinds are in the order of the "+" buttons
    Schema: { kinds: ['enumeration', 'composite', 'folder'], emptyMessage: 'No schema items yet.' },
    Data: { kinds: ['folder', 'collection', 'chart'], emptyMessage: 'No data items yet.' },
};
