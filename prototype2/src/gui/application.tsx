import type { ReactElement } from 'react';
import { LayerTabs } from './layer-tabs/layer-tabs';

/**
 * The whole page: the navigation panel, the resize handle and the main panel, as the three
 * columns of one grid (G-1). The grid itself is in `styles/layout.css`. The navigation panel holds the
 * layer tabs (G-10).
 */
export function Application(): ReactElement {
    return (
        <div className="application">
            <nav className="navigation-panel">
                <LayerTabs />
            </nav>
            {/* The handle does nothing yet: it cannot be dragged, and has no keys (G-70, G-71) */}
            <div className="resize-handle" role="separator" aria-orientation="vertical" aria-label="Resize the navigation panel" />
            <main className="main-panel" />
        </div>
    );
}
