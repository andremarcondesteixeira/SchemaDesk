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
import {
    addOrReplaceTreeItem, createNewTreeItem, expandFolder, getDestinationFolderId, getFolderName, getTreeItemNumberAfter,
    isEntry, parseNameOfNewTreeItem,
} from '../../domain/tree-items';
import type { Layer, LayerAndTreeItemKindOf } from '../../domain/layers';
import type { KeyboardFocusAfterNamingIsGivenUp } from '../actions';
import type { ApplicationState } from '../application-state';
import { getAddTreeItemButtonId, getNewTreeItemNameInputId } from '../focus-request-element-ids';
import { announce } from './announcements';
import { showEntryInSelectedTab } from './entry-tab-updates';
import { requestFocusOnElement } from './focus-requests';
import { changeTreeState } from './tree-state-changes';

/**
 * Starts naming a new tree item: an input row appears in the tree, and the keyboard focus goes into it.
 *
 * WHERE the new tree item will go is decided now, from the tree's current item: into it if it is a folder,
 * next to it if it is an entry, directly into the root folder if there is no current tree item.
 * That folder is expanded, so that the input row, which is drawn inside it, can be seen.
 *
 * If the user was already naming a tree item in this tree, this replaces it: pressing another "+" button
 * switches to a tree item of that other kind.
 *
 * @param newTreeItem the layer, and the kind of tree item to add to its tree. The type only allows a kind
 *                    that the layer's tree can contain.
 */
export function startNamingNewTreeItem<SomeLayer extends Layer>(
    state: ApplicationState,
    { layer, treeItemKind }: LayerAndTreeItemKindOf<SomeLayer>,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const parentFolderId = getDestinationFolderId(treeState.treeItemsById, treeState.currentTreeItemId);

    const stateWithNameInput = changeTreeState(state, layer, {
        treeItemsById: expandFolder(treeState.treeItemsById, parentFolderId),
        newTreeItemBeingNamed: { treeItemKind, parentFolderId, errorMessage: null },
    });
    return requestFocusOnElement(stateWithNameInput, getNewTreeItemNameInputId(layer));
}

/**
 * Removes the error message under the name input as soon as the user edits the name:
 * the message was about a name that is no longer the one in the input.
 */
export function clearNewTreeItemNameError<SomeLayer extends Layer>(state: ApplicationState, layer: SomeLayer): ApplicationState {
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
 *   - assistive technology is told what was added, and where;
 *   - a new ENTRY is opened in a tab at once, so that the user can start working on it;
 *   - a new FOLDER opens no tab (a folder is never opened in a tab).
 *
 * @param typedName the text of the input, exactly as typed. The domain makes a name of it, or refuses it.
 */
export function addTreeItemWithSubmittedName<SomeLayer extends Layer>(
    state: ApplicationState,
    layer: SomeLayer,
    typedName: string,
): ApplicationState {
    const treeState = state.treeByLayer[layer];
    const newTreeItemBeingNamed = treeState.newTreeItemBeingNamed;
    if (!newTreeItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const { treeItemKind, parentFolderId } = newTreeItemBeingNamed;

    const parsingResult = parseNameOfNewTreeItem(treeState.treeItemsById, parentFolderId, typedName);
    if (parsingResult.outcome === 'refused') {
        const { errorMessage } = parsingResult;
        return changeTreeState(state, layer, { newTreeItemBeingNamed: { ...newTreeItemBeingNamed, errorMessage } });
    }

    const newTreeItem = createNewTreeItem(state.nextTreeItemNumber, treeItemKind, parsingResult.name, parentFolderId);

    const stateWithNumberOfNewTreeItemTaken = { ...state, nextTreeItemNumber: getTreeItemNumberAfter(state.nextTreeItemNumber) };
    const stateWithNewTreeItem = changeTreeState(stateWithNumberOfNewTreeItemTaken, layer, {
        treeItemsById: addOrReplaceTreeItem(treeState.treeItemsById, newTreeItem),
        newTreeItemBeingNamed: null,
    });
    const stateWithFocusOnAddTreeItemButton = announce(
        requestFocusOnElement(stateWithNewTreeItem, getAddTreeItemButtonId(layer, treeItemKind)),
        `"${newTreeItem.name}" added to "${getFolderName(treeState.treeItemsById, layer, parentFolderId)}".`,
    );

    return isEntry(newTreeItem)
        ? showEntryInSelectedTab(stateWithFocusOnAddTreeItemButton, layer, newTreeItem.id)
        : stateWithFocusOnAddTreeItemButton;
}

/**
 * Gives up naming the new tree item: the input row goes away and nothing is created.
 *
 * @param keyboardFocus where the keyboard focus goes: back to the "+" button that was pressed (after
 *                      Escape), or nowhere, because the user has already put it where they want it.
 */
export function cancelNamingNewTreeItem(
    state: ApplicationState,
    layer: Layer,
    keyboardFocus: KeyboardFocusAfterNamingIsGivenUp,
): ApplicationState {
    const newTreeItemBeingNamed = state.treeByLayer[layer].newTreeItemBeingNamed;
    if (!newTreeItemBeingNamed) {
        return state; // nothing is being named in this tree
    }
    const stateWithoutNameInput = changeTreeState(state, layer, { newTreeItemBeingNamed: null });
    switch (keyboardFocus) {
        case 'returns-to-add-tree-item-button':
            return requestFocusOnElement(stateWithoutNameInput, getAddTreeItemButtonId(layer, newTreeItemBeingNamed.treeItemKind));
        case 'stays-where-the-user-put-it':
            return stateWithoutNameInput;
    }
}
