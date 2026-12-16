import { patch } from '../dom/update-element-in-page';
import type { AppState } from '../state/application-state';
import type { Store } from '../state/store';
import type { Action } from '../state/update-application-state';
import { app } from '../views/application-view';

/** Draws the page from the state: once at the start, and again after every action that changed the state. */
export function startPageRenderingService(store: Store<AppState, Action>, page: Element): void {
    const draw = (state: AppState) => patch(page, app(state, store.dispatch));
    draw(store.state);
    store.subscribe(draw);
}
