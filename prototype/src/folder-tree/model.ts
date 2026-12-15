import { FOLDER_TREE_KINDS, type ItemKind } from './kinds';

/** The invisible top-level folder. */
export interface RootFolder {
    children: TreeItem[];
}

interface BaseItem {
    id: string;
    kind: ItemKind;
    name: string;
    parent: Container;
    /** True until the entry is saved. Folders only organize entries, so they're never unsaved. */
    unsaved: boolean;
}

export interface FolderItem extends BaseItem {
    children: TreeItem[];
    expanded: boolean;
}

export interface LeafItem extends BaseItem {
    children?: undefined;
}

export type TreeItem = FolderItem | LeafItem;

/** Anything that holds items: the root or a folder. */
export type Container = RootFolder | FolderItem;

export function isFolder(item: TreeItem): item is FolderItem {
    return item.children !== undefined;
}

/** The accessible name of an item, wherever it's shown: "Order, Composite" or "Order, Composite, unsaved". */
export function describeItem(item: TreeItem): string {
    const description = `${item.name}, ${FOLDER_TREE_KINDS[item.kind].label}`;
    return item.unsaved ? `${description}, unsaved` : description;
}

// Natural order: "Item 2" before "Item 10", ignoring case
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const byName = (a: TreeItem, b: TreeItem) => collator.compare(a.name, b.name);

export interface FolderTreeModelOptions {
    /** Used in error messages, e.g. "Schema" */
    label: string;
    /** The only kinds of item this tree accepts */
    kinds: readonly ItemKind[];
    /** Prefix for item ids, so they're unique across trees */
    idPrefix: string;
}

/** The items of one folder tree, with no DOM involved. */
export class FolderTreeModel {
    readonly #label: string;
    readonly #kinds: readonly ItemKind[];
    readonly #idPrefix: string;
    #nextId = 1;
    readonly #itemsById = new Map<string, TreeItem>();

    readonly root: RootFolder = { children: [] };

    constructor({ label, kinds, idPrefix }: FolderTreeModelOptions) {
        this.#label = label;
        this.#kinds = kinds;
        this.#idPrefix = idPrefix;
    }

    get isEmpty(): boolean {
        return this.root.children.length === 0;
    }

    get(id: string | null | undefined): TreeItem | undefined {
        return id == null ? undefined : this.#itemsById.get(id);
    }

    assertAllowedKind(kind: ItemKind): void {
        if (!this.#kinds.includes(kind)) {
            throw new Error(`The ${this.#label} tree cannot contain items of kind "${kind}".`);
        }
    }

    /** Adds an item; anything but a folder starts unsaved. */
    add(kind: ItemKind, name: string, parent: Container): TreeItem {
        this.assertAllowedKind(kind);
        const id = `${this.#idPrefix}-item-${this.#nextId++}`;
        const item: TreeItem = FOLDER_TREE_KINDS[kind].isFolder
            ? { id, kind, name, parent, unsaved: false, children: [], expanded: false }
            : { id, kind, name, parent, unsaved: true };
        parent.children.push(item);
        this.#itemsById.set(item.id, item);
        return item;
    }

    /** Returns an error message, or null when the name can be used in the folder. */
    validateName(name: string, folder: Container): string | null {
        if (!name) {
            return 'Enter a name.';
        }
        const clash = folder.children.some(item => item.name.toLowerCase() === name.toLowerCase());
        return clash ? `"${name}" already exists in this folder.` : null;
    }

    /** A folder's children, split into folders and other items, each in natural order. */
    sortedChildren(folder: Container): { folders: FolderItem[]; others: LeafItem[] } {
        return {
            folders: folder.children.filter(isFolder).sort(byName),
            others: folder.children.filter((item): item is LeafItem => !isFolder(item)).sort(byName),
        };
    }

    /** Where new entries go: the item itself if it's a folder, else its folder; the root if there's no item. */
    folderFor(item: TreeItem | undefined): Container {
        if (!item) {
            return this.root;
        }
        return isFolder(item) ? item : item.parent;
    }
}
