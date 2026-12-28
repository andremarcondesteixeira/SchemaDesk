/**
 * Expanding and collapsing the folders of a tree.
 *
 * Whether a folder is expanded is a concern of the GUI: it says what the tree SHOWS, not what it holds.
 * So it is not in the domain's tree, but in the tree's state (`TreeState.expandedFolderIds`), and these
 * functions change it there. Several update files expand folders (to show a new tree item, a moved one,
 * the entry of the selected tab), so the functions are here, once.
 *
 * Every function here is pure: it returns the next state and leaves the one it was given as it was.
 * When there is nothing to change, it returns the very same state.
 */
import {
    getIdsOfFoldersAroundTreeItem, ROOT_FOLDER,
    type FolderIdOfAnyTree, type ParentFolderIdIn, type TreeEntry, type TreeItemIdIn,
} from '../../domain/tree-items';
import type { ApplicationState } from '../application-state';
import { isFolderExpanded } from '../state-selectors';
import type { TreeOfLayer } from '../trees-of-layers';

/**
 * The state, with one folder of a tree expanded, showing what it contains.
 * The very same state when the folder is expanded already, or is the root folder (always expanded).
 */
export function expandFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    folderId: ParentFolderIdIn<FolderIdOfTree>,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    if (folderId === ROOT_FOLDER || isFolderExpanded(treeState, folderId)) {
        return state;
    }
    return tree.changeTreeState(state, { expandedFolderIds: new Set(treeState.expandedFolderIds).add(folderId) });
}

/** The state, with one folder of a tree collapsed, hiding what it contains. The very same state if it was collapsed. */
export function collapseFolder<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    folderId: FolderIdOfTree,
): ApplicationState {
    const treeState = tree.getTreeState(state);
    if (!isFolderExpanded(treeState, folderId)) {
        return state;
    }
    const expandedFolderIds = new Set(treeState.expandedFolderIds);
    expandedFolderIds.delete(folderId);
    return tree.changeTreeState(state, { expandedFolderIds });
}

/**
 * The state, with one folder the other way round: expanded if it was collapsed, and collapsed if it was
 * expanded. It is what activating a folder does (a click on it, or Enter or Space pressed on it).
 *
 * The caller says only THAT the folder is to be turned the other way round. Which way that is, is decided
 * here: no caller asks whether the folder is expanded to pick between `expandFolder` and `collapseFolder`.
 */
export function toggleFolderExpansion<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    folderId: FolderIdOfTree,
): ApplicationState {
    return isFolderExpanded(tree.getTreeState(state), folderId)
        ? collapseFolder(state, tree, folderId)
        : expandFolder(state, tree, folderId);
}

/**
 * The state, with every folder around one tree item expanded, so that the item can be seen in the tree.
 * The tree item itself is not expanded or collapsed, and no other folder is touched.
 */
export function expandFoldersAroundTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    state: ApplicationState,
    tree: TreeOfLayer<FolderIdOfTree, EntryOfTree>,
    treeItemId: TreeItemIdIn<FolderIdOfTree, EntryOfTree>,
): ApplicationState {
    return getIdsOfFoldersAroundTreeItem(tree.getTreeState(state).tree, treeItemId)
        .reduce((stateSoFar, folderId) => expandFolder(stateSoFar, tree, folderId), state);
}
