import { createElement, createIcon } from '../dom.js';
import { FOLDER_TREE_KINDS } from './kinds.js';
import { FolderTreeModel } from './model.js';
import { createNameInput } from './name-input.js';

/**
 * A tree of items following the ARIA tree view pattern.
 * Shared by the Schema and Data layers so both look and behave the same.
 * The items live in a FolderTreeModel; the DOM is re-rendered from it on every structural change.
 */
export class FolderTree {
    #element;
    #label;
    #emptyMessage;
    #model;
    #selectedId = null;
    #focusedId = null; // the item the user last focused; decides where new entries go
    #pending = null; // the entry being named: { parent, kind, returnFocusTo }

    constructor(element, { label, kinds, emptyMessage }) {
        this.#element = element;
        this.#label = label;
        this.#emptyMessage = emptyMessage;
        this.#model = new FolderTreeModel({ label, kinds, idPrefix: element.id });

        element.addEventListener('click', event => this.#onClick(event));
        element.addEventListener('keydown', event => this.#onKeyDown(event));
        this.#render();
    }

    /**
     * Shows a name input in the folder the user last focused, or in the folder of the item they last focused;
     * the entry is added when the user presses Enter.
     */
    startCreating(kind, { returnFocusTo = null } = {}) {
        this.#model.assertAllowedKind(kind);
        const parent = this.#model.folderFor(this.#model.get(this.#focusedId));
        if (parent !== this.#model.root) {
            parent.expanded = true; // the input is shown inside the folder
        }
        this.#pending = { parent, kind, returnFocusTo };
        this.#render();
        this.#element.querySelector('.folder-tree--input').focus();
    }

    #commit(pending, name) {
        const error = this.#model.validateName(name, pending.parent);
        if (error) {
            return error;
        }

        this.#pending = null;
        this.#model.add(pending.kind, name, pending.parent);
        this.#render();
        // Back to the button, so the next entry goes into the same folder
        pending.returnFocusTo?.focus();
        return null;
    }

    #cancel(pending, { restoreFocus }) {
        // The input may report a cancel after it was already submitted or replaced
        if (this.#pending !== pending) {
            return;
        }
        this.#pending = null;
        this.#render();
        if (restoreFocus) {
            pending.returnFocusTo?.focus();
        }
    }

    // ----- Rendering -----

    #render() {
        if (this.#model.isEmpty && !this.#pending) {
            this.#element.replaceChildren(createElement('p', { class: 'folder-tree--empty' }, this.#emptyMessage));
            return;
        }

        const tree = createElement('ul', { role: 'tree', 'aria-label': this.#label });
        this.#renderChildren(this.#model.root, tree);
        this.#element.replaceChildren(tree);

        // Roving tabindex: only one item is reachable with Tab.
        // Until the user focuses an item, that's the first one.
        const items = this.#visibleItems();
        const tabbable = items.find(li => li.dataset.id === this.#focusedId) ?? items[0];
        items.forEach(li => li.tabIndex = li === tabbable ? 0 : -1);
    }

    // Folders first, then the other items.
    // A new folder's input goes before the folders; any other new entry's input goes right after them.
    #renderChildren(parent, list) {
        const { folders, others } = this.#model.sortedChildren(parent);
        const pending = this.#pending?.parent === parent ? this.#pending : null;
        const pendingIsFolder = pending && FOLDER_TREE_KINDS[pending.kind].isFolder;

        if (pendingIsFolder) {
            list.append(this.#renderNameInput(pending));
        }
        folders.forEach(item => list.append(this.#renderItem(item)));
        if (pending && !pendingIsFolder) {
            list.append(this.#renderNameInput(pending));
        }
        others.forEach(item => list.append(this.#renderItem(item)));

        if (parent !== this.#model.root && parent.children.length === 0 && !pending) {
            list.append(createElement('li', { role: 'none', class: 'folder-tree--folder-empty' }, 'Empty'));
        }
    }

    #renderItem(item) {
        const kind = FOLDER_TREE_KINDS[item.kind];
        const li = createElement('li', {
            role: 'treeitem',
            'data-id': item.id,
            // Explicit name: otherwise it would include the names of all nested items
            'aria-label': `${item.name}, ${kind.label}`,
            'aria-selected': String(item.id === this.#selectedId),
        });

        // Only folders have a chevron; other rows don't reserve space for one
        const chevron = kind.isFolder ? [createIcon('icon-chevron', 'folder-tree--chevron')] : [];

        li.append(createElement('div', { class: 'folder-tree--row' },
            ...chevron,
            createIcon(kind.icon),
            createElement('span', { class: 'folder-tree--name' }, item.name)));

        if (kind.isFolder) {
            li.setAttribute('aria-expanded', String(item.expanded));
            if (item.expanded) {
                // Children are a nested list, indented by the nested list's padding
                const group = createElement('ul', { role: 'group' });
                this.#renderChildren(item, group);
                li.append(group);
            }
        }
        return li;
    }

    #renderNameInput(pending) {
        const { row } = createNameInput({
            kind: FOLDER_TREE_KINDS[pending.kind],
            messageId: `${this.#element.id}-new-item-error`,
            onSubmit: name => this.#commit(pending, name),
            onCancel: options => this.#cancel(pending, options),
        });
        return row;
    }

    // ----- Interaction -----

    // Collapsed folders don't render their children, so every rendered item is visible
    #visibleItems() {
        return Array.from(this.#element.querySelectorAll('[role="treeitem"]'));
    }

    #focusItem(id) {
        this.#focusedId = id;
        for (const li of this.#visibleItems()) {
            li.tabIndex = li.dataset.id === id ? 0 : -1;
            if (li.dataset.id === id) {
                li.focus();
            }
        }
    }

    #select(item) {
        this.#selectedId = item.id;
        this.#visibleItems().forEach(li => li.setAttribute('aria-selected', String(li.dataset.id === item.id)));
    }

    #setExpanded(item, expanded) {
        item.expanded = expanded;
        this.#render();
        this.#focusItem(item.id);
    }

    #onClick(event) {
        // Only an item's own row counts: a folder's <li> also contains its children and "Empty"
        const li = event.target.closest('[role="treeitem"] > .folder-tree--row')?.parentElement;
        if (!li) {
            // A click on empty space in the tree: new entries go to the root again
            if (!event.target.closest('li')) {
                this.#focusedId = null;
                this.#selectedId = null;
                this.#render();
            }
            return;
        }
        const item = this.#model.get(li.dataset.id);
        this.#select(item);
        if (item.children) {
            this.#setExpanded(item, !item.expanded);
        } else {
            this.#focusItem(item.id);
        }
    }

    #onKeyDown(event) {
        const li = event.target.closest('[role="treeitem"]');
        if (!li) {
            return;
        }
        const item = this.#model.get(li.dataset.id);
        const items = this.#visibleItems();
        const index = items.indexOf(li);
        const focusAt = i => items[i] && this.#focusItem(items[i].dataset.id);

        switch (event.key) {
            case 'ArrowDown': focusAt(index + 1); break;
            case 'ArrowUp': focusAt(index - 1); break;
            case 'Home': focusAt(0); break;
            case 'End': focusAt(items.length - 1); break;
            case 'ArrowRight':
                // Closed folder: open it. Open folder: go to its first child.
                if (item.children && !item.expanded) {
                    this.#setExpanded(item, true);
                } else if (item.children?.length) {
                    focusAt(index + 1);
                }
                break;
            case 'ArrowLeft': {
                // Open folder: close it. Anything else: go to its parent folder.
                const parentLi = li.parentElement.closest('[role="treeitem"]');
                if (item.children && item.expanded) {
                    this.#setExpanded(item, false);
                } else if (parentLi) {
                    this.#focusItem(parentLi.dataset.id);
                }
                break;
            }
            case 'Enter':
            case ' ':
                this.#select(item);
                if (item.children) {
                    this.#setExpanded(item, !item.expanded);
                }
                break;
            default:
                return;
        }
        event.preventDefault();
    }
}
