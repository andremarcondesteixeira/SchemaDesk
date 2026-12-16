import { h } from '../dom/build-elements';
import type { AppState } from '../state/application-state';
import { MIN_PANEL_WIDTH, type Dispatch } from '../state/update-application-state';
import { mainPanel } from './main-panel-view';
import { navigationPanel } from './navigation-panel-view';
import { resizeHandle } from './resize-handle-view';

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
