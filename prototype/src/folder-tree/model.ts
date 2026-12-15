import { FOLDER_TREE_KINDS, type ItemKind } from './kinds';

/** The invisible top-level folder. */
export interface RootFolder {
    children: TreeItem[];
}

/**
 * new: created and never saved. modified: saved before, with changes that aren't saved yet. saved: nothing to save.
 * Folders only organize entries, so they're always saved.
 */
export type SaveState = 'new' | 'modified' | 'saved';

interface BaseItem {
    id: string;
    kind: ItemKind;
    name: string;
    parent: Container;
    saveState: SaveState;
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

export function isUnsaved(item: TreeItem): boolean {
    return item.saveState !== 'saved';
}

/** The accessible name of an item, wherever it's shown: "Order, Composite" or "Order, Composite, unsaved". */
export function describeItem(item: TreeItem): string {
    const description = `${item.name}, ${FOLDER_TREE_KINDS[item.kind].label}`;
    return isUnsaved(item) ? `${description}, unsaved` : description;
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

    /** Adds an item; anything but a folder starts new, so unsaved. */
    add(kind: ItemKind, name: string, parent: Container): TreeItem {
        this.assertAllowedKind(kind);
        const id = `${this.#idPrefix}-item-${this.#nextId++}`;
        const item: TreeItem = FOLDER_TREE_KINDS[kind].isFolder
            ? { id, kind, name, parent, saveState: 'saved', children: [], expanded: false }
            : { id, kind, name, parent, saveState: 'new' };
        parent.children.push(item);
        this.#itemsById.set(item.id, item);
        return item;
    }

    /** Removes the item, and everything in it if it's a folder. */
    remove(item: TreeItem): void {
        item.parent.children = item.parent.children.filter(child => child !== item);
        const forget = (removed: TreeItem) => {
            this.#itemsById.delete(removed.id);
            removed.children?.forEach(forget);
        };
        forget(item);
    }

    /**
     * Throws away what isn't saved: a new entry was never saved, so it's removed;
     * a modified one goes back to how it was last saved.
     */
    discardChanges(item: TreeItem): void {
        if (item.saveState === 'new') {
            this.remove(item);
        } else {
            item.saveState = 'saved';
        }
    }

    /**
     * Whether the item can be moved into the folder. It can't go where it already is,
     * into itself or anything inside it, or next to an entry with the same name.
     */
    canMove(item: TreeItem, folder: Container): boolean {
        if (folder === item.parent) {
            return false;
        }
        return !this.isWithin(folder, item) && this.validateName(item.name, folder) === null;
    }

    /**
     * Why the item can't be moved into the folder, when that's worth telling the user: a name clash.
     * Null otherwise, including for moves that are refused without explanation (where it already is, into itself).
     */
    moveError(item: TreeItem, folder: Container): string | null {
        if (folder === item.parent || this.isWithin(folder, item)) {
            return null;
        }
        return this.validateName(item.name, folder);
    }

    /** Whether the container is the item itself or anywhere inside it. */
    isWithin(container: Container, item: TreeItem): boolean {
        for (let inside: Container | undefined = container; inside && 'parent' in inside; inside = inside.parent) {
            if (inside === item) {
                return true;
            }
        }
        return false;
    }

    /** Moves the item, with everything in it, into the folder. Throws when canMove says no. */
    move(item: TreeItem, folder: Container): void {
        if (!this.canMove(item, folder)) {
            throw new Error(`"${item.name}" cannot be moved there.`);
        }
        item.parent.children = item.parent.children.filter(child => child !== item);
        folder.children.push(item);
        item.parent = folder;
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
