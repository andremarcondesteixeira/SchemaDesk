export type ItemKind = 'folder' | 'composite' | 'enumeration' | 'collection' | 'chart';

export interface KindInfo {
    label: string;
    /** Id of the icon's <symbol> in prototype.html */
    icon: string;
    isFolder?: boolean;
}

/** Every kind of item any folder tree can hold. Each tree picks the subset it allows. */
export const FOLDER_TREE_KINDS: Record<ItemKind, KindInfo> = {
    folder: { label: 'Folder', icon: 'icon-folder', isFolder: true },
    composite: { label: 'Composite', icon: 'icon-composite' },
    enumeration: { label: 'Enumeration', icon: 'icon-enumeration' },
    collection: { label: 'Collection', icon: 'icon-collection' },
    chart: { label: 'Chart', icon: 'icon-chart' },
};

export function isItemKind(value: string | undefined): value is ItemKind {
    return value !== undefined && value in FOLDER_TREE_KINDS;
}
