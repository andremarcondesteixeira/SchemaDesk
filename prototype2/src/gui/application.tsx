import type { ReactElement } from 'react';

/**
 * The whole page: the navigation panel, the resize handle and the main panel, as the three
 * columns of one grid (G-1). The grid itself is in `styles/layout.css`.
 */
export function Application(): ReactElement {
    return (
        <div className="application">
            <nav className="navigation-panel" />
            {/* The handle does nothing yet: dragging it and its keys come with T10 */}
            <div className="resize-handle" role="separator" aria-orientation="vertical" aria-label="Resize the navigation panel" />
            <main className="main-panel" />
        </div>
    );
}
