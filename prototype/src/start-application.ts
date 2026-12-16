import { startFolderAutoOpeningService } from './services/folder-auto-opening-service';
import { startKeyboardFocusService } from './services/keyboard-focus-service';
import { startPageRenderingService } from './services/page-rendering-service';
import { startPanelWidthMeasuringService } from './services/panel-width-measuring-service';
import { startPointerPressService } from './services/pointer-press-service';
import { INITIAL_STATE, type AppState } from './state/application-state';
import { createStore, type Store } from './state/store';
import { update, type Action } from './state/update-application-state';

/**
 * Starts the loop in the given element of the page:
 *
 *     state  ->  views draw it  ->  the user does something  ->  an action  ->  update()  ->  new state
 *
 * The store holds the state. Everything else that lives as long as the page is a service (services/).
 */
export function start(page: Element): Store<AppState, Action> {
    const store = createStore(INITIAL_STATE, update);

    // The rendering service goes first: the services after it look at the page it has drawn
    startPageRenderingService(store, page);
    startKeyboardFocusService(store);
    startFolderAutoOpeningService(store);
    startPanelWidthMeasuringService(store);
    startPointerPressService();

    return store;
}
