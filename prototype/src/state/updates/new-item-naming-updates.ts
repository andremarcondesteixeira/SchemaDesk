/**
 * How the state changes while the user adds an item to a tree:
 *
 *   1. they press a "+" button                -> an input row appears in the tree (`startNamingNewItem`);
 *   2. they type a name                       -> an error shown earlier goes away (`clearNewItemNameError`);
 *   3. they press Enter                       -> the item is created, or the name is refused
 *                                                (`addItemWithSubmittedName`);
 *      or they press Escape / click elsewhere -> the input row goes away (`cancelNamingNewItem`).
 *
 * What is decided here is how the page behaves: where the input row appears, where the keyboard focus goes,
 * which tab opens. The rules about the item itself (which names are allowed, what a new item is like)
 * are not written here: they are asked of src/domain/item-tree.ts.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 */
import type { ItemKind } from '../../domain/item-kinds';
import {
    addOrReplaceItem, createNewItem, getDestinationFolderId, getNameErrorMessage, isFolder, setFolderExpanded,
} from '../../domain/item-tree';
import { LAYER_DEFINITIONS, type Layer } from '../../domain/layers';
import type { ApplicationState } from '../application-state';
import { getAddItemButtonId, getNewItemNameInputId } from '../page-element-ids';
import { selectEntryTab } from './entry-tab-updates';
import { changeTreeState, requestFocusOnElement } from './shared-update-helpers';

/**
 * Starts naming a new item: an input row appears in the tree, and the keyboard focus goes into it.
 *
 * WHERE the new item will go is decided now, from the tree's current item: into it if it is a folder,
 * next to it if it is an entry, directly into the root of the tree if there is no current item.
 * That folder is opened, so that the input row, which is drawn inside it, can be seen.
 *
 * If the user was already naming an item in this tree, this replaces it: pressing another "+" button
 * switches to an item of that other kind.
 */
export function startNamingNewItem(state: ApplicationState, layer: Layer, itemKind: ItemKind): ApplicationState {
    if (!LAYER_DEFINITIONS[layer].itemKindsThatCanBeAdded.includes(itemKind)) {
        // The page only offers the buttons of the layer's own kinds, so this is a bug, not a user mistake
        throw new Error(`The ${layer} tree cannot contain items of kind "${itemKind}".`);
    }
    const treeState = state.treeByLayer[layer];
    const parentFolderId = getDestinationFolderId(treeState.itemsById, treeState.currentItemId);

    const stateWithNameInput = changeTreeState(state, layer, {
        itemsById: setFolderExpanded(treeState.itemsById, parentFolderId, true),
        newItemBeingNamed: { itemKind, parentFolderId, errorMessage: null },
    });
    return requestFocusOnElement(stateWithNameInput, getNewItemNameInputId(layer));
}

/**
 * Removes the error message under the name input as soon as the user edits the name:
 * the message was about a name that is no longer the one in the input.
 */
export function clearNewItemNameError(state: ApplicationState, layer: Layer): ApplicationState {
    const newItemBeingNamed = state.treeByLayer[layer].newItemBeingNamed;
    if (!newItemBeingNamed || newItemBeingNamed.errorMessage === null) {
        return state; // there is no error to clear: nothing changes, so the page is not drawn again
    }
    return changeTreeState(state, layer, { newItemBeingNamed: { ...newItemBeingNamed, errorMessage: null } });
}

/**
 * Handles Enter in the name input.
 *
 * If the name is not allowed (empty, or already used in that folder), nothing is created: the input row stays,
 * with the reason under it, and the focus stays in the input so that the user can correct the name.
 *
 * Otherwise the item is created and the input row goes away. Then:
 *   - the keyboard focus goes back to the "+" button that was pressed, so that pressing it again adds
 *     another item of the same kind, into the same folder;
 *   - a new ENTRY is opened in a tab at once, so that the user can start working on it;
 *   - a new FOLDER opens no tab (a folder is never opened in a tab).
 *
 * @param submittedName the text of the input, exactly as typed. The domain removes the spaces around it.
 */
export function addItemWithSubmittedName(state: ApplicationState, layer: Layer, submittedName: string): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const newItemBeingNamed = treeState.newItemBeingNamed;
    if (!newItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const { itemKind, parentFolderId } = newItemBeingNamed;

    const errorMessage = getNameErrorMessage(treeState.itemsById, parentFolderId, submittedName);
    if (errorMessage !== null) {
        return changeTreeState(state, layer, { newItemBeingNamed: { ...newItemBeingNamed, errorMessage } });
    }

    const newItem = createNewItem(`item-${state.nextItemNumber}`, itemKind, submittedName, parentFolderId);

    const stateWithNewItem = changeTreeState({ ...state, nextItemNumber: state.nextItemNumber + 1 }, layer, {
        itemsById: addOrReplaceItem(treeState.itemsById, newItem),
        newItemBeingNamed: null,
    });
    const stateWithFocusOnAddItemButton = requestFocusOnElement(stateWithNewItem, getAddItemButtonId(layer, itemKind));

    return isFolder(newItem) ? stateWithFocusOnAddItemButton : selectEntryTab(stateWithFocusOnAddItemButton, newItem.id);
}

/**
 * Gives up naming the new item: the input row goes away and nothing is created.
 *
 * @param returnFocusToAddItemButton true after Escape: the focus goes back to the "+" button that was pressed.
 *                                   False when the user clicked or tabbed away: the focus is already where
 *                                   they want it, and taking it back would undo what they just did.
 */
export function cancelNamingNewItem(state: ApplicationState, layer: Layer, returnFocusToAddItemButton: boolean): ApplicationState {
    const newItemBeingNamed = state.treeByLayer[layer].newItemBeingNamed;
    if (!newItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const stateWithoutNameInput = changeTreeState(state, layer, { newItemBeingNamed: null });
    return returnFocusToAddItemButton
        ? requestFocusOnElement(stateWithoutNameInput, getAddItemButtonId(layer, newItemBeingNamed.itemKind))
        : stateWithoutNameInput;
}
