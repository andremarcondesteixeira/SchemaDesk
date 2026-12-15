// Entry point: connects the page's markup to its behavior.
import { requireElement, requireElementById } from './dom';
import { EntryTabs } from './entry-tabs';
import { FolderTree } from './folder-tree/folder-tree';
import { isItemKind } from './folder-tree/kinds';
import { isFolder, type TreeItem } from './folder-tree/model';
import { setUpResizeHandle } from './resize-handle';
import { setUpTabs } from './tabs';

setUpTabs(requireElement('#Left-Panel .tab-panel--header'));
// The selected tab's entry is the one highlighted in the trees; the tree without it highlights nothing
const entryTabs = new EntryTabs(requireElementById('Main-Panel'), {
    onSelect: itemId => Object.values(folderTrees).forEach(tree => tree.select(itemId)),
    // Closing a tab doesn't save: a new entry disappears, a modified one goes back to how it was saved
    onClose: itemId => Object.values(folderTrees).forEach(tree => tree.discardChanges(itemId)),
});

setUpResizeHandle(requireElement('.resize-handle'));

// A new entry opens right away, so the user can start editing it; folders have nothing to edit
function openUnlessFolder(item: TreeItem) {
    if (!isFolder(item)) {
        entryTabs.open(item);
    }
}

const folderTrees: Record<string, FolderTree> = {
    'Schema-Tree': new FolderTree(requireElementById('Schema-Tree'), {
        label: 'Schema',
        kinds: ['folder', 'composite', 'enumeration'],
        emptyMessage: 'No schema items yet.',
        onCreate: openUnlessFolder,
        onOpen: item => entryTabs.open(item),
    }),
    'Data-Tree': new FolderTree(requireElementById('Data-Tree'), {
        label: 'Data',
        kinds: ['folder', 'collection', 'chart'],
        emptyMessage: 'No data items yet.',
        onCreate: openUnlessFolder,
        onOpen: item => entryTabs.open(item),
    }),
};

// Buttons declare which tree they add to and what kind of item they add
document.querySelectorAll<HTMLButtonElement>('button[data-tree]').forEach(button => {
    const tree = folderTrees[button.dataset.tree ?? ''];
    const kind = button.dataset.kind;
    if (!tree || !isItemKind(kind)) {
        throw new Error(`Button "${button.textContent}" has an unknown data-tree or data-kind`);
    }
    button.addEventListener('click', () => tree.startCreating(kind, { returnFocusTo: button }));
});
