import type { ReactElement } from 'react';
import type { TreeStorage } from '../storage/tree-storage';
import { LayerTabs } from './layer-tabs/layer-tabs';
import { DataTreeView } from './trees/data-tree-view';
import { SchemaTreeView } from './trees/schema-tree-view';

/**
 * The whole page: the navigation panel, the resize handle and the main panel, as the three
 * columns of one grid (G-1). The grid itself is in `styles/layout.css`. The navigation panel holds the
 * layer tabs (G-10), with the tree of each layer in its panel, read from the storage the
 * application is given.
 *
 * @param props.treeStorage The storage that keeps the trees, which the application is given (A-3).
 */
export function Application(props: { readonly treeStorage: TreeStorage }): ReactElement {
    return (
        <div className="application">
            <nav className="navigation-panel">
                <LayerTabs
                    contentOfTheSchemaPanel={<SchemaTreeView schemaTreeStorage={props.treeStorage} />}
                    contentOfTheDataPanel={<DataTreeView dataTreeStorage={props.treeStorage} />}
                />
            </nav>
            {/* The handle does nothing yet: it cannot be dragged, and has no keys (G-70, G-71) */}
            <div className="resize-handle" role="separator" aria-orientation="vertical" aria-label="Resize the navigation panel" />
            <main className="main-panel" />
        </div>
    );
}
