/**
 * The changes to the state that several of the update files in this folder make:
 * changing one layer's tree, asking for the keyboard focus, saying something to assistive technology,
 * and moving a tree item into a folder (which a drop and a move with the keyboard both end with).
 *
 * Like every function in src/state/, these are pure: each returns a new state (or a value)
 * and leaves the state it was given as it was.
 */
import { getTreeItemById, moveTreeItemToFolder, openFolder, ROOT_FOLDER, type ParentFolderId, type TreeItemId } from '../../domain/tree-items';
import type { Layer } from '../../domain/layers';
import type { ApplicationState, TreeState } from '../application-state';
import type { FocusableElementId } from '../focus-request-element-ids';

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

/**
 * The state, asking for the keyboard focus to be moved to the element with this id.
 * Nothing moves here: the keyboard focus service does it after the page is drawn (see `FocusRequest`).
 *
 * @param elementId built with one of the functions of focus-request-element-ids.ts; or, for a tree item,
 *                  the item's own id, which is also the id of its element.
 */
export function requestFocusOnElement(state: ApplicationState, elementId: FocusableElementId): ApplicationState {
    return { ...state, focusRequest: { elementId } };
}

/**
 * The state, with a sentence for assistive technology to read out (see `Announcement`).
 *
 * @param text what just happened, as a sentence for the user.
 */
export function announce(state: ApplicationState, text: string): ApplicationState {
    const numberOfLastAnnouncement = state.announcement?.number ?? 0;
    return { ...state, announcement: { number: numberOfLastAnnouncement + 1, text } };
}

/**
 * What a folder is called in a sentence for the user: its name, or the name of the layer for the root
 * folder, which is named after its layer (see `ROOT_FOLDER`).
 */
export function getNameOfFolderForUser(state: ApplicationState, layer: Layer, folderId: ParentFolderId): string {
    return folderId === ROOT_FOLDER ? layer : getTreeItemById(state.treeByLayer[layer].treeItemsById, folderId).name;
}

/**
 * Moves a tree item into a folder of its tree, and shows the user where it went. It is how a move ends,
 * whether the item was dragged there or cut and moved with the keyboard:
 *
 *   - the destination folder is opened, so that the tree item can be seen in it;
 *   - the moved tree item becomes the tree's current item, and gets the keyboard focus;
 *   - nothing is being dragged or cut any more, and no refused drop is left to explain;
 *   - assistive technology is told where the tree item went.
 *
 * The item's highlight, its tab and its unsaved state stay as they were: moving a tree item is not editing it.
 *
 * This does not check that the move is allowed: callers ask the domain first (`canTreeItemMoveToFolder`).
 */
export function moveTreeItemIntoFolderAndShowIt(
    state: ApplicationState,
    layer: Layer,
    movedTreeItemId: TreeItemId,
    destinationFolderId: ParentFolderId,
): ApplicationState {
    const treeItemsById = state.treeByLayer[layer].treeItemsById;
    const treeItemsWithTreeItemMoved = moveTreeItemToFolder(treeItemsById, movedTreeItemId, destinationFolderId);

    const stateAfterMove = changeTreeState(state, layer, {
        treeItemsById: openFolder(treeItemsWithTreeItemMoved, destinationFolderId),
        currentTreeItemId: movedTreeItemId,
        treeItemDrag: null,
        cutTreeItemId: null,
        refusedDrop: null,
    });
    const movedTreeItemName = getTreeItemById(treeItemsById, movedTreeItemId).name;
    const destinationFolderName = getNameOfFolderForUser(state, layer, destinationFolderId);
    // The element of a tree item has the item's own id as its id (see focus-request-element-ids.ts)
    return announce(
        requestFocusOnElement(stateAfterMove, movedTreeItemId),
        `"${movedTreeItemName}" moved to "${destinationFolderName}".`,
    );
}
