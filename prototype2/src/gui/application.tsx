import type { ReactElement } from 'react';
import type { DataTreeShell } from '../core/data-layer/data-tree-shell';
import type { SchemaTreeShell } from '../core/schema-layer/schema-tree-shell';
import { LayerTabs } from './layer-tabs/layer-tabs';
import { DataTreeView } from './trees/data-tree-view';
import { SchemaTreeView } from './trees/schema-tree-view';
import type { GlobalErrorHandler } from './unexpected-errors/global-error-handler';
import { UnexpectedErrorBanner } from './unexpected-errors/unexpected-error-banner';

/**
 * The whole page: the navigation panel, the resize handle and the main panel, as the three
 * columns of one grid (G-1), with the banner of an unexpected error above them while it is shown
 * (G-90). The grid itself is in `styles/layout.css`. The navigation panel holds the
 * layer tabs (G-10), with the tree of each layer in its panel, read through the shell of
 * each tree that the application is given (A-3).
 *
 * @param props.schemaTreeShell The shell of the Schema tree.
 * @param props.dataTreeShell The shell of the Data tree.
 * @param props.globalErrorHandler The handler of unexpected errors, which says when the banner is shown (A-23).
 */
export function Application(props: {
    readonly schemaTreeShell: SchemaTreeShell;
    readonly dataTreeShell: DataTreeShell;
    readonly globalErrorHandler: GlobalErrorHandler;
}): ReactElement {
    return (
        <div className="application">
            <UnexpectedErrorBanner globalErrorHandler={props.globalErrorHandler} />
            <nav className="navigation-panel">
                <LayerTabs
                    contentOfTheSchemaPanel={<SchemaTreeView schemaTreeShell={props.schemaTreeShell} />}
                    contentOfTheDataPanel={<DataTreeView dataTreeShell={props.dataTreeShell} />}
                />
            </nav>
            {/* The handle does nothing yet: it cannot be dragged, and has no keys (G-70, G-71) */}
            <div className="resize-handle" role="separator" aria-orientation="vertical" aria-label="Resize the navigation panel" />
            <main className="main-panel" />
        </div>
    );
}
