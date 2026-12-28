/**
 * Selectors: values worked out from the state.
 *
 * The state stores each fact once, in its simplest form (for example, the tab of an open entry is stored
 * in its tree's state, under the entry's id). A selector answers a question that needs several of those facts
 * put together (for example, the row of tabs of the main panel, which holds the open entries of both trees).
 * Keeping these answers out of the state means they can never disagree with it.
 *
 * Selectors are pure functions: they read the state they are given and change nothing.
 */
import type { DataEntry } from '../domain/data-layer';
import type { SchemaEntry } from '../domain/schema-layer';
import {
    canTreeItemMoveToFolder, getEntryById, getFolderContents, isFolder, isTreeItemInsideOrSameAs, ROOT_FOLDER,
    type FolderIdOfAnyTree, type ParentFolderIdIn, type TreeEntry, type TreeItemIdIn, type TreeItemIn,
} from '../domain/tree-items';
import {
    POINTER_OUTSIDE_TREE,
    type DataTreeState, type RefusedDrop, type SchemaTreeState, type TabSelection, type TreeState,
} from './application-state';
import {
    compareEntryTabsByTabOrder, getSelectionNumberAboveEveryTab, isSelectedLaterThan, type EntryTab, type TabSelectionNumber,
} from './entry-tabs';

// ---------------------------------------------------------------------------------------------------------------------
// The tree items of a tree, as the GUI shows them
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Whether a folder of the tree is expanded, showing what it contains. The root folder always is.
 * The domain's tree knows nothing about it: expanding a folder is what the GUI does to show it.
 */
export function isFolderExpanded<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
    folderId: ParentFolderIdIn<FolderIdOfTree>,
): boolean {
    return folderId === ROOT_FOLDER || treeState.expandedFolderIds.has(folderId);
}

/**
 * Whether a tree item has something that was never saved: an entry that is a draft. Never true for a folder,
 * which is stored as soon as it is created. A draft always has a tab (see `EntrySaveState`), so an entry without
 * a tab was saved.
 */
export function hasUnsavedChanges<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
    treeItem: TreeItemIn<FolderIdOfTree, EntryOfTree>,
): boolean {
    return !isFolder(treeItem) && treeState.entryTabsByEntryId.get(treeItem.id)?.entrySaveState === 'draft';
}

/**
 * Every tree item the user can see right now, in one flat list from top to bottom.
 * What is inside a collapsed folder is left out, at every depth. What is inside an expanded folder comes
 * right after the folder itself.
 *
 * The arrow keys move through this list: "down" is the next element of it, "up" the previous one.
 *
 * @param parentFolderId where to start. Callers leave it out to get the whole tree; the function passes it
 *                       to itself to walk into each expanded folder.
 */
export function getVisibleTreeItemsFromTopToBottom<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
    parentFolderId: ParentFolderIdIn<FolderIdOfTree> = ROOT_FOLDER,
): readonly TreeItemIn<FolderIdOfTree, EntryOfTree>[] {
    const { folders, entries } = getFolderContents(treeState.tree, parentFolderId);
    return [
        ...folders.flatMap(folder => [
            folder,
            ...(isFolderExpanded(treeState, folder.id) ? getVisibleTreeItemsFromTopToBottom(treeState, folder.id) : []),
        ]),
        ...entries,
    ];
}

/**
 * The id of the one tree item that the Tab key stops on, or `undefined` when the tree shows no item.
 *
 * A tree is a single stop on the way through the page with the Tab key; inside it, the arrow keys move
 * from tree item to item. (This is called a "roving tabindex".) The stop is the tree's current item,
 * so that coming back to the tree with Tab returns to where the user was. When there is no current tree item,
 * or it is hidden inside a collapsed folder, the stop is the first tree item of the tree: there must always be one,
 * or the tree could not be reached with the keyboard at all.
 */
export function getIdOfTreeItemReachableWithTabKey<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
): TreeItemIdIn<FolderIdOfTree, EntryOfTree> | undefined {
    const visibleTreeItems = getVisibleTreeItemsFromTopToBottom(treeState);
    const currentTreeItemIfVisible = visibleTreeItems.find(treeItem => treeItem.id === treeState.currentTreeItemId);
    return (currentTreeItemIfVisible ?? visibleTreeItems[0])?.id;
}

// ---------------------------------------------------------------------------------------------------------------------
// The row of entry tabs, in the main panel
// ---------------------------------------------------------------------------------------------------------------------

/** The tab of an entry of the Schema tree, with what the row of tabs needs to draw it. */
export interface SchemaEntryTab {
    readonly layer: 'Schema';
    readonly entry: SchemaEntry;
    readonly tab: EntryTab;
    /** Whether this is the selected tab of the row. */
    readonly tabSelection: TabSelection;
}

/** The tab of an entry of the Data tree, with what the row of tabs needs to draw it. */
export interface DataEntryTab {
    readonly layer: 'Data';
    readonly entry: DataEntry;
    readonly tab: EntryTab;
    /** Whether this is the selected tab of the row. */
    readonly tabSelection: TabSelection;
}

/**
 * A tab of the row of tabs of the main panel: the tab of an entry of either tree.
 *
 * This is the one place where the two layers meet in one type. The main panel shows the open entries
 * of both trees in a single row, so the row is a list of tabs of both kinds; each tab says which layer it
 * is of (`layer`), and holds only what is of that layer.
 */
export type EntryTabInRow = SchemaEntryTab | DataEntryTab;

/**
 * The tabs of the main panel, in the order of the row, each with whether it is the selected one.
 *
 * Nothing but the two trees' states says which entries are open: the tabs of both are put in one row.
 * While any tab is open, exactly one is selected.
 */
export function getEntryTabsInRow(schemaTreeState: SchemaTreeState, dataTreeState: DataTreeState): readonly EntryTabInRow[] {
    // Written out once per layer: each list holds the tabs of its own layer, with its own types
    const schemaEntryTabs = [...schemaTreeState.entryTabsByEntryId].map(([entryId, tab]) =>
        ({ layer: 'Schema', entry: getEntryById(schemaTreeState.tree, entryId), tab, tabSelection: 'not-selected' } as const));
    const dataEntryTabs = [...dataTreeState.entryTabsByEntryId].map(([entryId, tab]) =>
        ({ layer: 'Data', entry: getEntryById(dataTreeState.tree, entryId), tab, tabSelection: 'not-selected' } as const));

    const entryTabsInRowOrder: readonly EntryTabInRow[] = [...schemaEntryTabs, ...dataEntryTabs]
        .toSorted((firstEntryTab, secondEntryTab) => compareEntryTabsByTabOrder(firstEntryTab.tab, secondEntryTab.tab));

    const tabSelectedLast = entryTabsInRowOrder.reduce<EntryTabInRow | undefined>(
        (tabSelectedLastSoFar, entryTab) =>
            tabSelectedLastSoFar === undefined || isSelectedLaterThan(entryTab.tab, tabSelectedLastSoFar.tab) ? entryTab : tabSelectedLastSoFar,
        undefined,
    );
    return entryTabsInRowOrder.map(entryTab => entryTab === tabSelectedLast ? { ...entryTab, tabSelection: 'selected' } : entryTab);
}

/** The tab of the row that is the selected one, or `undefined` when no tab is open. */
export function getSelectedEntryTab(schemaTreeState: SchemaTreeState, dataTreeState: DataTreeState): EntryTabInRow | undefined {
    return getEntryTabsInRow(schemaTreeState, dataTreeState).find(entryTab => entryTab.tabSelection === 'selected');
}

/**
 * The selection number to select a tab with next: higher than that of every tab of both trees, so that
 * the tab it is given to becomes the selected one, and the last of the row if it is opened by it
 * (see entry-tabs.ts, which makes the number).
 */
export function getNextTabSelectionNumber(schemaTreeState: SchemaTreeState, dataTreeState: DataTreeState): TabSelectionNumber {
    return getSelectionNumberAboveEveryTab(schemaTreeState.entryTabsByEntryId.values(), dataTreeState.entryTabsByEntryId.values());
}

// ---------------------------------------------------------------------------------------------------------------------
// Dragging a tree item
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The id of the collapsed folder that a dragged tree item is resting on, or `null` when there is none.
 *
 * The folder auto-expanding service (src/services/state-following/folder-auto-expanding-service.ts) expands that
 * folder after a moment, so that the user can reach the folders inside it without dropping the tree item first.
 *
 * A folder that would refuse the dragged tree item still counts: the user may be on their way to a folder inside it.
 * The dragged folder itself, and anything inside it, never counts: a tree item can't be dropped into itself,
 * so there is nothing in there to reach.
 */
export function getIdOfCollapsedFolderUnderDraggedTreeItem<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
): FolderIdOfTree | null {
    const { treeItemDrag, tree } = treeState;
    if (!treeItemDrag) {
        return null; // nothing is being dragged
    }
    const folderId = treeItemDrag.destinationFolderIdUnderPointer;
    if (folderId === POINTER_OUTSIDE_TREE || folderId === ROOT_FOLDER) {
        return null; // the pointer is outside the tree, or over the root folder, which is always expanded
    }
    if (!tree.foldersById.has(folderId) || isFolderExpanded(treeState, folderId)) {
        return null; // the folder is gone, or expanded already
    }
    return isTreeItemInsideOrSameAs(tree, folderId, treeItemDrag.draggedTreeItemId) ? null : folderId;
}

/**
 * Stands for "no place in the tree would accept a drop right now", in the result of `getDropTargetFolderId`.
 * It can't be `null`, because `null` is `ROOT_FOLDER`: a real place to drop.
 */
export const NO_DROP_TARGET = undefined;

/**
 * The folder that would take the dragged tree item if it were dropped at this instant: the place that the tree
 * outlines to say "dropping here will work". `ROOT_FOLDER` when it is the root folder.
 *
 * `NO_DROP_TARGET` when a drop would do nothing: nothing is being dragged, the pointer is outside the tree,
 * or the folder under the pointer can't take the tree item (see `ReasonTreeItemCannotMove` in tree-items.ts).
 */
export function getDropTargetFolderId<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
): ParentFolderIdIn<FolderIdOfTree> | typeof NO_DROP_TARGET {
    const { treeItemDrag, tree } = treeState;
    if (!treeItemDrag) {
        return NO_DROP_TARGET;
    }
    const destinationFolderId = treeItemDrag.destinationFolderIdUnderPointer;
    if (destinationFolderId === POINTER_OUTSIDE_TREE) {
        return NO_DROP_TARGET;
    }
    return canTreeItemMoveToFolder(tree, treeItemDrag.draggedTreeItemId, destinationFolderId)
        ? destinationFolderId
        : NO_DROP_TARGET;
}

/**
 * The refused drop that the tree must show now, or `null` when it must show none.
 *
 * It is the tree's `refusedDrop`, except while the dragged tree item is outside the tree: the outline and
 * the explanation are about the folder under the pointer, and out there the pointer is on no folder.
 * The state keeps the refused drop meanwhile, because it comes back on screen if the pointer comes back,
 * or if the drag turns out to have ended inside the tree (see `endTreeItemDrag`).
 */
export function getRefusedDropToShow<FolderIdOfTree extends FolderIdOfAnyTree, EntryOfTree extends TreeEntry<FolderIdOfTree>>(
    treeState: TreeState<FolderIdOfTree, EntryOfTree>,
): RefusedDrop<FolderIdOfTree> | null {
    const { treeItemDrag, refusedDrop } = treeState;
    const isDraggedTreeItemOutsideTree =
        treeItemDrag !== null && treeItemDrag.destinationFolderIdUnderPointer === POINTER_OUTSIDE_TREE;
    return isDraggedTreeItemOutsideTree ? null : refusedDrop;
}
