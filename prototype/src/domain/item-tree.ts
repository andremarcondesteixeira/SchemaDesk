/**
 * The items of one tree, and the rules about them. Plain data and pure functions: nothing here
 * changes an object in place or touches the page. A "change" returns a new set of items.
 */
import { KIND_LABELS, type EntryKind } from './item-kinds';

/** Where an item is: the id of its folder, or null at the top of the tree. */
export type FolderId = string | null;

/** new: created and never saved. modified: saved before, with changes that aren't saved yet. saved: nothing to save. */
export type SaveState = 'new' | 'modified' | 'saved';

interface ItemBase {
    readonly id: string;
    readonly name: string;
    readonly parent: FolderId;
}

/** Folders only organize entries, so they have nothing to save. */
export interface Folder extends ItemBase {
    readonly kind: 'folder';
    readonly expanded: boolean;
}

export interface Entry extends ItemBase {
    readonly kind: EntryKind;
    readonly saveState: SaveState;
}

export type Item = Folder | Entry;

/** Every item of one tree, by id. What a folder contains is worked out from the items' `parent`. */
export type Items = Readonly<Record<string, Item>>;

export function isFolder(item: Item): item is Folder {
    return item.kind === 'folder';
}

export function isUnsaved(item: Item): boolean {
    return !isFolder(item) && item.saveState !== 'saved';
}

/** The accessible name of an item, wherever it's shown: "Order, Composite" or "Order, Composite, unsaved". */
export function describeItem(item: Item): string {
    const description = `${item.name}, ${KIND_LABELS[item.kind]}`;
    return isUnsaved(item) ? `${description}, unsaved` : description;
}

/** Fails loudly for an id that isn't in the tree: the page only ever sends ids of items it shows. */
export function getItem(items: Items, id: string): Item {
    const item = items[id];
    if (!item) {
        throw new Error(`No item "${id}" in this tree.`);
    }
    return item;
}

// Natural order: "Item 2" before "Item 10", ignoring case
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

// Two names clash when they differ at most by case: "order" and "Order". Compared as text rather than
// character by character, so the same letter typed in two ways (é as one character, or as e plus an accent) clashes too.
const nameComparer = new Intl.Collator(undefined, { sensitivity: 'accent' });

/** What a folder contains, in display order: its folders, then its entries, each sorted by name. */
export function childrenOf(items: Items, folder: FolderId): { folders: Folder[]; entries: Entry[] } {
    const children = Object.values(items)
        .filter(item => item.parent === folder)
        .toSorted((a, b) => collator.compare(a.name, b.name));
    return {
        folders: children.filter(isFolder),
        entries: children.filter((item): item is Entry => !isFolder(item)),
    };
}

/** The items the user can see, from top to bottom: what is inside a closed folder is left out. */
export function visibleItems(items: Items, folder: FolderId = null): Item[] {
    const { folders, entries } = childrenOf(items, folder);
    return [
        ...folders.flatMap(child => [child, ...(child.expanded ? visibleItems(items, child.id) : [])]),
        ...entries,
    ];
}

/** Where a new entry goes for a given item: into it if it's a folder, else next to it. The top if there's no item. */
export function folderFor(items: Items, id: string | null): FolderId {
    const item = id === null ? undefined : items[id];
    if (!item) {
        return null;
    }
    return isFolder(item) ? item.id : item.parent;
}

/** Whether the folder is the item itself, or anywhere inside it. */
export function isWithin(items: Items, folder: FolderId, id: string): boolean {
    for (let inside = folder; inside !== null; inside = getItem(items, inside).parent) {
        if (inside === id) {
            return true;
        }
    }
    return false;
}

/** Why the name can't be used in the folder, in words for the user; null when it can. */
export function nameError(items: Items, folder: FolderId, name: string): string | null {
    if (!name) {
        return 'Enter a name.';
    }
    const taken = Object.values(items)
        .some(item => item.parent === folder && nameComparer.compare(item.name, name) === 0);
    return taken ? nameTakenMessage(name) : null;
}

export function nameTakenMessage(name: string): string {
    return `"${name}" already exists in this folder.`;
}

/** Only a name clash is explained to the user; the other two are simply not offered as a place to drop. */
export type MoveProblem = 'already-there' | 'into-itself' | 'name-taken';

/** Why the item can't be moved into the folder; null when it can. */
export function moveProblem(items: Items, id: string, folder: FolderId): MoveProblem | null {
    const item = getItem(items, id);
    if (item.parent === folder) {
        return 'already-there';
    }
    if (isWithin(items, folder, id)) {
        return 'into-itself';
    }
    return nameError(items, folder, item.name) === null ? null : 'name-taken';
}

/** The items plus this one; an item with the same id is replaced. */
export function withItem(items: Items, item: Item): Items {
    return { ...items, [item.id]: item };
}

/** The items without this one, and without everything in it if it's a folder. */
export function withoutItem(items: Items, id: string): Items {
    return Object.fromEntries(Object.entries(items).filter(([itemId]) => !isWithin(items, itemId, id)));
}

/** The items, with the folder open or closed. */
export function withExpanded(items: Items, folder: FolderId, expanded: boolean): Items {
    const item = folder === null ? undefined : items[folder];
    return item && isFolder(item) && item.expanded !== expanded ? withItem(items, { ...item, expanded }) : items;
}

/** The items, with every folder around this one open, so that it can be seen. */
export function withItemRevealed(items: Items, id: string): Items {
    let revealed = items;
    for (let folder = getItem(items, id).parent; folder !== null; folder = getItem(items, folder).parent) {
        revealed = withExpanded(revealed, folder, true);
    }
    return revealed;
}
