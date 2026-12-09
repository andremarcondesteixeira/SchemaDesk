// Entry point: connects the page's markup to its behavior.
import { requireElement, requireElementById } from './dom';
import { FolderTree } from './folder-tree/folder-tree';
import { isItemKind } from './folder-tree/kinds';
import { setUpResizeHandle } from './resize-handle';
import { setUpTabs } from './tabs';

document.querySelectorAll<HTMLElement>('.tab-panel--header').forEach(setUpTabs);

setUpResizeHandle(requireElement('.resize-handle'));

const folderTrees: Record<string, FolderTree> = {
    'Schema-Tree': new FolderTree(requireElementById('Schema-Tree'), {
        label: 'Schema',
        kinds: ['folder', 'composite', 'enumeration'],
        emptyMessage: 'No schema items yet.',
    }),
    'Data-Tree': new FolderTree(requireElementById('Data-Tree'), {
        label: 'Data',
        kinds: ['folder', 'collection', 'chart'],
        emptyMessage: 'No data items yet.',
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
