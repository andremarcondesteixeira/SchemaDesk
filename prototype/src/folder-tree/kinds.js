/** Every kind of item any folder tree can hold. Each tree picks the subset it allows. */
export const FOLDER_TREE_KINDS = {
    folder: { label: 'Folder', icon: 'icon-folder', isFolder: true },
    composite: { label: 'Composite', icon: 'icon-composite' },
    enumeration: { label: 'Enumeration', icon: 'icon-enumeration' },
    collection: { label: 'Collection', icon: 'icon-collection' },
    chart: { label: 'Chart', icon: 'icon-chart' },
};
