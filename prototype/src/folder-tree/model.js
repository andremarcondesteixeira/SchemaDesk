import { FOLDER_TREE_KINDS } from './kinds.js';

// Natural order: "Item 2" before "Item 10", ignoring case
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const byName = (a, b) => collator.compare(a.name, b.name);

/**
 * The items of one folder tree, with no DOM involved.
 * Every item has { id, kind, name, parent }; folders also have { children, expanded }.
 */
export class FolderTreeModel {
    #label;
    #kinds;
    #idPrefix;
    #nextId = 1;
    #itemsById = new Map();

    /** The invisible top-level folder. */
    root = { children: [] };

    constructor({ label, kinds, idPrefix }) {
        this.#label = label;
        this.#kinds = kinds;
        this.#idPrefix = idPrefix;
    }

    get isEmpty() {
        return this.root.children.length === 0;
    }

    get(id) {
        return this.#itemsById.get(id);
    }

    assertAllowedKind(kind) {
        if (!this.#kinds.includes(kind)) {
            throw new Error(`The ${this.#label} tree cannot contain items of kind "${kind}".`);
        }
    }

    add(kind, name, parent) {
        this.assertAllowedKind(kind);
        const item = { id: `${this.#idPrefix}-item-${this.#nextId++}`, kind, name, parent };
        if (FOLDER_TREE_KINDS[kind].isFolder) {
            item.children = [];
            item.expanded = false;
        }
        parent.children.push(item);
        this.#itemsById.set(item.id, item);
        return item;
    }

    /** Returns an error message, or null when the name can be used in the folder. */
    validateName(name, folder) {
        if (!name) {
            return 'Enter a name.';
        }
        const clash = folder.children.some(item => item.name.toLowerCase() === name.toLowerCase());
        return clash ? `"${name}" already exists in this folder.` : null;
    }

    /** A folder's children, split into folders and other items, each in natural order. */
    sortedChildren(folder) {
        return {
            folders: folder.children.filter(item => item.children).sort(byName),
            others: folder.children.filter(item => !item.children).sort(byName),
        };
    }

    /** Where new entries go: the item itself if it's a folder, else its folder; the root if there's no item. */
    folderFor(item) {
        if (!item) {
            return this.root;
        }
        return item.children ? item : item.parent;
    }
}
