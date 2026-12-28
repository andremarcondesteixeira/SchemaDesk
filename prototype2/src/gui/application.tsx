import type { ReactElement } from 'react';
import type { DataTreeOperations } from '../core/data-layer/data-tree-operations';
import type { SchemaTreeOperations } from '../core/schema-layer/schema-tree-operations';
import { LayerTabs } from './layer-tabs/layer-tabs';
import { DataTreeView } from './trees/data-tree-view';
import { SchemaTreeView } from './trees/schema-tree-view';

/**
 * The whole page: the navigation panel, the resize handle and the main panel, as the three
 * columns of one grid (G-1). The grid itself is in `styles/layout.css`. The navigation panel holds the
 * layer tabs (G-10), with the tree of each layer in its panel, read through the operations of the
 * core that the application is given (A-3).
 *
 * @param props.schemaTreeOperations The operations of the core for the Schema tree.
 * @param props.dataTreeOperations The operations of the core for the Data tree.
 */
export function Application(props: { readonly schemaTreeOperations: SchemaTreeOperations; readonly dataTreeOperations: DataTreeOperations }): ReactElement {
    return (
        <div className="application">
            <nav className="navigation-panel">
                <LayerTabs
                    contentOfTheSchemaPanel={<SchemaTreeView schemaTreeOperations={props.schemaTreeOperations} />}
                    contentOfTheDataPanel={<DataTreeView dataTreeOperations={props.dataTreeOperations} />}
                />
            </nav>
            {/* The handle does nothing yet: it cannot be dragged, and has no keys (G-70, G-71) */}
            <div className="resize-handle" role="separator" aria-orientation="vertical" aria-label="Resize the navigation panel" />
            <main className="main-panel" />
        </div>
    );
}
