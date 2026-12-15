import { createElement, createIcon, createUnsavedIndicator } from '../dom';
import { FOLDER_TREE_KINDS, type ItemKind } from './kinds';
import { type Container, describeItem, FolderTreeModel, isFolder, isUnsaved, type LeafItem, type TreeItem } from './model';
import { createNameInput } from './name-input';

export interface FolderTreeOptions {
    /** Accessible name of the tree, e.g. "Schema" */
    label: string;
    /** The only kinds of item this tree accepts */
    kinds: readonly ItemKind[];
    /** Shown while the tree has no items */
    emptyMessage: string;
    /** Called after the user adds an entry */
    onCreate?: (item: TreeItem) => void;
    /** Called when the user activates an entry that isn't a folder: a click, or Enter or Space */
    onOpen?: (item: LeafItem) => void;
}

/** The entry being named: where it goes, what it is, and where focus returns afterwards. */
interface PendingEntry {
    parent: Container;
    kind: ItemKind;
    returnFocusTo: HTMLElement | null;
}

/**
 * A tree of items following the ARIA tree view pattern.
 * Shared by the Schema and Data layers so both look and behave the same.
 * The items live in a FolderTreeModel; the DOM is re-rendered from it on every structural change.
 */
export class FolderTree {
    readonly #element: HTMLElement;
    readonly #label: string;
    readonly #emptyMessage: string;
    readonly #model: FolderTreeModel;
    readonly #onCreate: (item: TreeItem) => void;
    readonly #onOpen: (item: LeafItem) => void;
    #selectedId: string | null = null;
    #focusedId: string | null = null; // the item the user last focused; decides where new entries go
    #pending: PendingEntry | null = null;

    constructor(
        element: HTMLElement,
        { label, kinds, emptyMessage, onCreate = () => {}, onOpen = () => {} }: FolderTreeOptions,
    ) {
        this.#element = element;
        this.#onCreate = onCreate;
        this.#onOpen = onOpen;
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
    startCreating(kind: ItemKind, { returnFocusTo = null }: { returnFocusTo?: HTMLElement | null } = {}): void {
        this.#model.assertAllowedKind(kind);
        const parent = this.#model.folderFor(this.#model.get(this.#focusedId));
        if ('expanded' in parent) {
            parent.expanded = true; // the input is shown inside the folder
        }
        this.#pending = { parent, kind, returnFocusTo };
        this.#render();
        this.#element.querySelector<HTMLInputElement>('.folder-tree--input')?.focus();
    }

    /**
     * Highlights the item, expanding the folders around it so it can be seen; clears the highlight
     * when the item isn't in this tree (or the id is null). Keyboard focus doesn't move.
     */
    select(itemId: string | null): void {
        const item = this.#model.get(itemId);
        this.#selectedId = item?.id ?? null;

        let expandedAFolder = false;
        for (let folder = item?.parent; folder && 'expanded' in folder; folder = folder.parent) {
            expandedAFolder ||= !folder.expanded;
            folder.expanded = true;
        }
        // Re-rendering takes focus out of the tree, so only do it when the visible items change
        if (expandedAFolder) {
            this.#render();
        } else {
            this.#showSelection();
        }
    }

    /**
     * Throws away the item's unsaved changes, if it's in this tree: a new entry is removed,
     * a modified one keeps its place and is no longer marked unsaved.
     */
    discardChanges(itemId: string): void {
        const item = this.#model.get(itemId);
        if (!item) {
            return;
        }
        this.#model.discardChanges(item);
        if (this.#model.get(this.#selectedId) === undefined) {
            this.#selectedId = null;
        }
        if (this.#focusedId === item.id && this.#model.get(item.id) === undefined) {
            // New entries keep going into the folder the removed entry was in
            this.#focusedId = 'id' in item.parent ? item.parent.id : null;
        }
        this.#render();
    }

    #commit(pending: PendingEntry, name: string): string | null {
        const error = this.#model.validateName(name, pending.parent);
        if (error) {
            return error;
        }

        this.#pending = null;
        const item = this.#model.add(pending.kind, name, pending.parent);
        this.#render();
        // Back to the button, so the next entry goes into the same folder
        pending.returnFocusTo?.focus();
        this.#onCreate(item);
        return null;
    }

    #cancel(pending: PendingEntry, { restoreFocus }: { restoreFocus: boolean }): void {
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

    #render(): void {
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
    #renderChildren(parent: Container, list: HTMLUListElement): void {
        const { folders, others } = this.#model.sortedChildren(parent);
        const pending = this.#pending?.parent === parent ? this.#pending : null;
        const pendingIsFolder = pending !== null && FOLDER_TREE_KINDS[pending.kind].isFolder;

        if (pending && pendingIsFolder) {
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

    #renderItem(item: TreeItem): HTMLLIElement {
        const kind = FOLDER_TREE_KINDS[item.kind];
        const li = createElement('li', {
            role: 'treeitem',
            'data-id': item.id,
            // Explicit name: otherwise it would include the names of all nested items
            'aria-label': describeItem(item),
            'aria-selected': String(item.id === this.#selectedId),
        });

        // Only folders have a chevron; every row reserves its space (see folder-tree.css)
        const chevron = isFolder(item) ? [createIcon('icon-chevron', 'folder-tree--chevron')] : [];

        li.append(createElement('div', { class: 'folder-tree--row' },
            ...chevron,
            createIcon(kind.icon, 'folder-tree--icon'),
            createElement('span', { class: 'folder-tree--name' }, item.name),
            ...(isUnsaved(item) ? [createUnsavedIndicator()] : [])));

        if (isFolder(item)) {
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

    #renderNameInput(pending: PendingEntry): HTMLLIElement {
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
    #visibleItems(): HTMLElement[] {
        return Array.from(this.#element.querySelectorAll<HTMLElement>('[role="treeitem"]'));
    }

    #focusItem(id: string): void {
        this.#focusedId = id;
        for (const li of this.#visibleItems()) {
            li.tabIndex = li.dataset.id === id ? 0 : -1;
            if (li.dataset.id === id) {
                li.focus();
            }
        }
    }

    #select(item: TreeItem): void {
        this.#selectedId = item.id;
        this.#showSelection();
    }

    #showSelection(): void {
        this.#visibleItems().forEach(li => li.setAttribute('aria-selected', String(li.dataset.id === this.#selectedId)));
    }

    #setExpanded(item: TreeItem, expanded: boolean): void {
        if (!isFolder(item)) {
            return;
        }
        item.expanded = expanded;
        this.#render();
        this.#focusItem(item.id);
    }

    #onClick(event: MouseEvent): void {
        const target = event.target as Element;
        // Only an item's own row counts: a folder's <li> also contains its children and "Empty"
        const li = target.closest('[role="treeitem"] > .folder-tree--row')?.parentElement;
        if (!li) {
            // A click on empty space in the tree: new entries go to the root again
            if (!target.closest('li')) {
                this.#focusedId = null;
                this.#selectedId = null;
                this.#render();
            }
            return;
        }
        const item = this.#model.get(li.dataset.id);
        if (!item) {
            return;
        }
        this.#activate(item);
        if (!isFolder(item)) {
            this.#focusItem(item.id);
        }
    }

    /** What a click, Enter or Space does: selects the item, then toggles a folder or opens anything else. */
    #activate(item: TreeItem): void {
        this.#select(item);
        if (isFolder(item)) {
            this.#setExpanded(item, !item.expanded);
        } else {
            this.#onOpen(item);
        }
    }

    #onKeyDown(event: KeyboardEvent): void {
        const li = (event.target as Element).closest<HTMLElement>('[role="treeitem"]');
        const item = this.#model.get(li?.dataset.id);
        if (!li || !item) {
            return;
        }
        const items = this.#visibleItems();
        const index = items.indexOf(li);
        const focusAt = (i: number) => {
            const id = items[i]?.dataset.id;
            if (id) {
                this.#focusItem(id);
            }
        };

        switch (event.key) {
            case 'ArrowDown': focusAt(index + 1); break;
            case 'ArrowUp': focusAt(index - 1); break;
            case 'Home': focusAt(0); break;
            case 'End': focusAt(items.length - 1); break;
            case 'ArrowRight':
                // Closed folder: open it. Open folder: go to its first child.
                if (isFolder(item) && !item.expanded) {
                    this.#setExpanded(item, true);
                } else if (isFolder(item) && item.children.length > 0) {
                    focusAt(index + 1);
                }
                break;
            case 'ArrowLeft': {
                // Open folder: close it. Anything else: go to its parent folder.
                const parentId = li.parentElement?.closest<HTMLElement>('[role="treeitem"]')?.dataset.id;
                if (isFolder(item) && item.expanded) {
                    this.#setExpanded(item, false);
                } else if (parentId) {
                    this.#focusItem(parentId);
                }
                break;
            }
            case 'Enter':
            case ' ':
                this.#activate(item);
                break;
            default:
                return;
        }
        event.preventDefault();
    }
}
