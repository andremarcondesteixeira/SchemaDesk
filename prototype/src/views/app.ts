import { h } from '../dom/build';
import type { AppState } from '../state';
import { MIN_PANEL_WIDTH, type Dispatch } from '../update';
import { mainPanel } from './main-panel';
import { navigationPanel } from './navigation-panel';
import { resizeHandle } from './resize-handle';

export const APP_ID = 'app';

/**
 * The whole page, built from the state. Views only describe: they read the state they are given,
 * and what the user does is sent to `dispatch` as an action. They keep nothing between two calls.
 */
export function app(state: AppState, dispatch: Dispatch): HTMLElement {
    return h('div', {
        id: APP_ID,
        class: state.resizing ? 'app is-resizing' : 'app',
        // The stylesheet keeps both panels at least this wide (tab-panel.css)
        style: `--panel-min-width: ${MIN_PANEL_WIDTH}px`,
    },
        navigationPanel(state, dispatch),
        resizeHandle(state, dispatch),
        mainPanel(state, dispatch));
}
