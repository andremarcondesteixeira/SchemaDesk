/**
 * How the state changes while the user adds a tree item to a tree:
 *
 *   1. they press a "+" button                -> an input row appears in the tree (`startNamingNewTreeItem`);
 *   2. they type a name                       -> an error shown earlier goes away (`clearNewTreeItemNameError`);
 *   3. they press Enter                       -> the tree item is created, or the name is refused
 *                                                (`addTreeItemWithSubmittedName`);
 *      or they press Escape / click elsewhere -> the input row goes away (`cancelNamingNewTreeItem`).
 *
 * What is decided here is how the page behaves: where the input row appears, where the keyboard focus goes,
 * which tab opens. The rules about the tree item itself (which names are allowed, what a new item is like)
 * are not written here: they are asked of src/domain/tree-items.ts.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import type { TreeItemKind } from '../../domain/tree-item-kinds';
import {
    addOrReplaceTreeItem, createNewTreeItem, getDestinationFolderId, getNameErrorMessage, isFolder, setFolderExpanded,
} from '../../domain/tree-items';
import { LAYER_DEFINITIONS, type Layer } from '../../domain/layers';
import type { ApplicationState } from '../application-state';
import { getAddTreeItemButtonId, getNewTreeItemNameInputId } from '../focus-request-element-ids';
import { selectEntryTab } from './entry-tab-updates';
import { changeTreeState, requestFocusOnElement } from './shared-update-helpers';

/**
 * Starts naming a new tree item: an input row appears in the tree, and the keyboard focus goes into it.
 *
 * WHERE the new tree item will go is decided now, from the tree's current item: into it if it is a folder,
 * next to it if it is an entry, directly into the root folder if there is no current tree item.
 * That folder is opened, so that the input row, which is drawn inside it, can be seen.
 *
 * If the user was already naming a tree item in this tree, this replaces it: pressing another "+" button
 * switches to a tree item of that other kind.
 */
export function startNamingNewTreeItem(state: ApplicationState, layer: Layer, treeItemKind: TreeItemKind): ApplicationState {
    if (!LAYER_DEFINITIONS[layer].treeItemKindsThatCanBeAdded.includes(treeItemKind)) {
        // The page only offers the buttons of the layer's own kinds, so this is a bug, not a user mistake
        throw new Error(`The ${layer} tree cannot contain tree items of kind "${treeItemKind}".`);
    }
    const treeState = state.treeByLayer[layer];
    const parentFolderId = getDestinationFolderId(treeState.treeItemsById, treeState.currentTreeItemId);

    const stateWithNameInput = changeTreeState(state, layer, {
        treeItemsById: setFolderExpanded(treeState.treeItemsById, parentFolderId, true),
        newTreeItemBeingNamed: { treeItemKind, parentFolderId, errorMessage: null },
    });
    return requestFocusOnElement(stateWithNameInput, getNewTreeItemNameInputId(layer));
}

/**
 * Removes the error message under the name input as soon as the user edits the name:
 * the message was about a name that is no longer the one in the input.
 */
export function clearNewTreeItemNameError(state: ApplicationState, layer: Layer): ApplicationState {
    const newTreeItemBeingNamed = state.treeByLayer[layer].newTreeItemBeingNamed;
    if (!newTreeItemBeingNamed || newTreeItemBeingNamed.errorMessage === null) {
        return state; // there is no error to clear: nothing changes, so the page is not drawn again
    }
    return changeTreeState(state, layer, { newTreeItemBeingNamed: { ...newTreeItemBeingNamed, errorMessage: null } });
}

/**
 * Handles Enter in the name input.
 *
 * If the name is not allowed (empty, or already used in that folder), nothing is created: the input row stays,
 * with the reason under it, and the focus stays in the input so that the user can correct the name.
 *
 * Otherwise the tree item is created and the input row goes away. Then:
 *   - the keyboard focus goes back to the "+" button that was pressed, so that pressing it again adds
 *     another tree item of the same kind, into the same folder;
 *   - a new ENTRY is opened in a tab at once, so that the user can start working on it;
 *   - a new FOLDER opens no tab (a folder is never opened in a tab).
 *
 * @param submittedName the text of the input, exactly as typed. The domain removes the spaces around it.
 */
export function addTreeItemWithSubmittedName(state: ApplicationState, layer: Layer, submittedName: string): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const newTreeItemBeingNamed = treeState.newTreeItemBeingNamed;
    if (!newTreeItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const { treeItemKind, parentFolderId } = newTreeItemBeingNamed;

    const errorMessage = getNameErrorMessage(treeState.treeItemsById, parentFolderId, submittedName);
    if (errorMessage !== null) {
        return changeTreeState(state, layer, { newTreeItemBeingNamed: { ...newTreeItemBeingNamed, errorMessage } });
    }

    const newTreeItem = createNewTreeItem(`tree-item-${state.nextTreeItemNumber}`, treeItemKind, submittedName, parentFolderId);

    const stateWithNewTreeItem = changeTreeState({ ...state, nextTreeItemNumber: state.nextTreeItemNumber + 1 }, layer, {
        treeItemsById: addOrReplaceTreeItem(treeState.treeItemsById, newTreeItem),
        newTreeItemBeingNamed: null,
    });
    const stateWithFocusOnAddTreeItemButton =
        requestFocusOnElement(stateWithNewTreeItem, getAddTreeItemButtonId(layer, treeItemKind));

    return isFolder(newTreeItem)
        ? stateWithFocusOnAddTreeItemButton
        : selectEntryTab(stateWithFocusOnAddTreeItemButton, newTreeItem.id);
}

/**
 * Gives up naming the new tree item: the input row goes away and nothing is created.
 *
 * @param returnFocusToAddTreeItemButton true after Escape: the focus goes back to the "+" button that was pressed.
 *                                   False when the user clicked or tabbed away: the focus is already where
 *                                   they want it, and taking it back would undo what they just did.
 */
export function cancelNamingNewTreeItem(
    state: ApplicationState,
    layer: Layer,
    returnFocusToAddTreeItemButton: boolean,
): ApplicationState {
    const newTreeItemBeingNamed = state.treeByLayer[layer].newTreeItemBeingNamed;
    if (!newTreeItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const stateWithoutNameInput = changeTreeState(state, layer, { newTreeItemBeingNamed: null });
    return returnFocusToAddTreeItemButton
        ? requestFocusOnElement(stateWithoutNameInput, getAddTreeItemButtonId(layer, newTreeItemBeingNamed.treeItemKind))
        : stateWithoutNameInput;
}
