/**
 * Changing the state of ONE LAYER'S TREE, which nearly every update file in this folder does.
 *
 * It is in a file of its own because it changes for one reason only: the place of the trees in the state
 * (`ApplicationState.treeByLayer`) changing. Nothing else that the update files share is here: asking for
 * the keyboard focus is in focus-requests.ts, speaking to assistive technology in announcements.ts.
 *
 * Like every function in src/state/, this one is pure: it returns a new state and leaves the state
 * it was given as it was.
 */
import type { Layer } from '../../domain/layers';
import type { ApplicationState, TreeState } from '../application-state';

/**
 * The state, with some properties of one layer's tree replaced.
 * The properties that are not named keep their value, and the other layer's tree is not touched.
 *
 *     changeTreeState(state, 'Schema', { currentTreeItemId: null })
 */
export function changeTreeState<SomeLayer extends Layer>(
    state: ApplicationState,
    layer: SomeLayer,
    changedProperties: Partial<TreeState<SomeLayer>>,
): ApplicationState {
    const changedTreeState: TreeState<SomeLayer> = { ...state.treeByLayer[layer], ...changedProperties };
    return { ...state, treeByLayer: { ...state.treeByLayer, [layer]: changedTreeState } };
}
