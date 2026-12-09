// Entry point: connects the page's markup to its behavior.
import { FolderTree } from './folder-tree/folder-tree.js';
import { setUpResizeHandle } from './resize-handle.js';
import { setUpTabs } from './tabs.js';

document.querySelectorAll('.tab-panel--header').forEach(setUpTabs);

setUpResizeHandle(document.querySelector('.resize-handle'));

const folderTrees = {
    'Schema-Tree': new FolderTree(document.getElementById('Schema-Tree'), {
        label: 'Schema',
        kinds: ['folder', 'composite', 'enumeration'],
        emptyMessage: 'No schema items yet.',
    }),
    'Data-Tree': new FolderTree(document.getElementById('Data-Tree'), {
        label: 'Data',
        kinds: ['folder', 'collection', 'chart'],
        emptyMessage: 'No data items yet.',
    }),
};

// Buttons declare which tree they add to and what kind of item they add
document.querySelectorAll('button[data-tree]').forEach(button => {
    button.addEventListener('click', () => {
        folderTrees[button.dataset.tree].startCreating(button.dataset.kind, { returnFocusTo: button });
    });
});
