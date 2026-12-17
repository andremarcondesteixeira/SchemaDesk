# `src/domain/` — what SchemaDesk is about

This folder describes the things the application deals with (layers, kinds of tree item, trees of items)
and the rules about them. It is the part of the code that would stay the same if the page were drawn
in a completely different way.

**Every business rule is in this folder, and nowhere else.** A business rule is one that would still hold
with a completely different interface: which names are allowed, what a new tree item is like, what can be moved
where, what happens to what was not saved. The update functions (`src/state/updates/`) decide how the page
behaves, and ask this folder whenever such a rule is involved; they never state one themselves.

**Rules of this folder**

- It imports nothing from the other folders, and nothing in it touches the page.
- Every function is pure: it reads its arguments and returns a result. A function that "changes" a tree
  returns a new tree and leaves the one it was given as it was.
- It knows nothing about the screen: no tab, no focus, no drag. (Sentences shown to the user, such as
  "Enter a name.", are here because they state a rule about tree items.)

| File | In one sentence |
| --- | --- |
| [`layers.ts`](#layersts) | The two layers, and what each tree may contain. |
| [`tree-item-kinds.ts`](#tree-item-kindsts) | The kinds of tree item, and the word shown for each. |
| [`tree-items.ts`](#tree-itemsts) | A tree of tree items: how it is stored, read, checked and changed. |
| `tree-items.test.ts` | The tests of `tree-items.ts`. |

---

## `layers.ts`

A **layer** is one of the two halves of SchemaDesk: `Schema` (how the data is shaped) and `Data`
(the data itself). Each has its own tab in the navigation panel and its own tree.

| Export | What it is |
| --- | --- |
| `LAYERS` | The names of the layers, in the order of their tabs: `['Schema', 'Data']`. |
| `Layer` | The type of a layer's name: `'Schema' \| 'Data'`. |
| `LayerDefinition` | What is specific to a layer: `treeItemKindsThatCanBeAdded` (the kinds its "+" buttons offer, in the order of the buttons) and `emptyTreeMessage` (shown while its tree has no tree item). |
| `LAYER_DEFINITIONS` | The `LayerDefinition` of each layer. |

To add a layer, or to change what a layer offers, this is the only file to change: the views draw
whatever is listed here.

Used by: almost everything, since most actions and most views are about one layer.

---

## `tree-item-kinds.ts`

| Export | What it is |
| --- | --- |
| `EntryKind` | The kinds of tree item that are not folders: `'composite' \| 'enumeration' \| 'collection' \| 'chart'`. |
| `TreeItemKind` | Every kind: `'folder' \| EntryKind`. |
| `TREE_ITEM_KIND_LABELS` | The word shown to the user for each kind: `composite` is "Composite". |

A kind is also the name of its icon: the icon of a `chart` is the `<symbol id="icon-chart">` of
`prototype.html` (see `src/views/icon-views.ts`).

---

## `tree-items.ts`

The tree items of one layer's tree, and everything that can be asked about them or done to them.

### How a tree is stored

A tree is **not** stored as tree items nested inside items. It is a flat table, `TreeItemsById`, in which every
item is found by its id, and each item says which folder it is in:

```
Outer                 { id: 'tree-item-1', name: 'Outer', kind: 'folder',    parentFolderId: null,     isExpanded: true }
└─ Order              { id: 'tree-item-2', name: 'Order', kind: 'composite', parentFolderId: 'tree-item-1', saveState: 'new' }
Status                { id: 'tree-item-3', name: 'Status', kind: 'enumeration', parentFolderId: null,  saveState: 'new' }
```

This makes the common operations simple: finding a tree item is one lookup, and moving an item (with
everything inside it) is changing one `parentFolderId`. The order on screen is not stored at all:
it is worked out from the names every time (`getFolderContents`).

### Types and constants

| Export | What it is |
| --- | --- |
| `ROOT_FOLDER` | The root folder of a tree: the folder that every tree item is inside, directly or through the folders it is in. It is the value of `parentFolderId` for an item that is directly in the root folder. It is `null`; the name says what the `null` means. See "The root folder" below. |
| `ParentFolderId` | The folder a tree item is directly in: the id of a `Folder`, or `ROOT_FOLDER`. |
| `SaveState` | `'new'` (never saved), `'modified'` (saved, then changed) or `'saved'`. |
| `Folder` | A tree item of kind `folder`. It has `isExpanded`: whether it is open. |
| `Entry` | A tree item of any other kind. It has `saveState`. |
| `TreeItem` | `Folder \| Entry`. Both have `id`, `name` and `parentFolderId`. |
| `TreeItemsById` | The whole tree: every tree item, by its id. |
| `FolderContents` | What is directly inside a folder, in display order: `folders`, then `entries`. |
| `ReasonTreeItemCannotMove` | Why a tree item can't go into a folder: `'already-in-that-folder'`, `'folder-into-itself'` or `'name-already-exists'`. |

### The root folder

Every tree has a root folder, which contains everything in the tree. Its name is the name of its layer:
the root folder of the Schema layer is "Schema", and the root folder of the Data layer is "Data".

**It is a folder.** Tree items are added to it, moved into it and out of it, and two items directly in it
can't have the same name, exactly as in any other folder. Every function of this file that takes a
`ParentFolderId` takes the root folder like any other.

**It is not a tree item**, and that is all that sets it apart from the folders of type `Folder`:

| | A `Folder` | The root folder |
| --- | --- | --- |
| Stored in `TreeItemsById`, with an id | yes | no: it is `ROOT_FOLDER` |
| Has a row in the tree | yes | no: the layer's tab and the tree itself stand for it |
| Its name | typed by the user | the layer's name |
| Is in a folder | yes | no, so it can't be moved |
| Can be closed | yes | no: it is always open |
| Can be removed | yes | no |

Each tree has its own root folder, and one value says "the root folder of this tree": a `TreeItemsById`
holds one tree, so there is never a doubt about which tree is meant.

### Questions about one tree item

| Function | What it answers |
| --- | --- |
| `isFolder(treeItem)` | Is it a folder? (TypeScript then knows it has `isExpanded`.) |
| `hasUnsavedChanges(treeItem)` | Is it an entry that is `new` or `modified`? Never true for a folder. |
| `getAccessibleTreeItemName(treeItem)` | The name read by a screen reader: `"Order, Composite, unsaved"`. |
| `getTreeItemById(treeItemsById, treeItemId)` | The tree item with this id. Throws if there is none: asking for an item that does not exist is a bug. |

### Questions about the tree

| Function | What it answers |
| --- | --- |
| `getFolderContents(treeItemsById, parentFolderId)` | What is directly inside a folder (the root folder included), folders first, each group sorted by name. Upper and lower case are mixed, and numbers count as numbers: "tree item 2" comes before "Item 10". |
| `getVisibleTreeItemsFromTopToBottom(treeItemsById)` | Every tree item the user can see, in one list from top to bottom. What is inside a closed folder is left out. The arrow keys move through this list. |
| `getDestinationFolderId(treeItemsById, targetTreeItemId)` | The folder that something aimed at this tree item goes into: the item itself if it is a folder, otherwise the folder it is in. Used for new items (aimed at the current item) and for drops (aimed at the item under the pointer). |
| `isTreeItemInsideOrSameAs(treeItemsById, treeItemId, possibleContainerId)` | Is the tree item the container itself, or inside it at any depth? |

### The rules about names

A name is required. The spaces around a name are not part of it: " Order " is the name "Order", and
spaces alone are no name. Callers pass names exactly as the user typed them; removing the spaces is done
here, so that no other part of the code has to know this rule.

Two tree items in the same folder can't have the same name, whatever their kinds. Two names are the same
when they differ at most by upper and lower case: "order" and "Order" are the same, "Cafe" and "Café"
are not. The same letter stored in two different ways (é as one character, or as e plus an accent)
is the same letter.

| Function | What it does |
| --- | --- |
| `getNameErrorMessage(treeItemsById, parentFolderId, typedName)` | Why this name can't be used in this folder, as a sentence for the user (`"Enter a name."`, or that it already exists), or `null` if the name is fine. It is given the name exactly as typed. |
| `getNameAlreadyExistsMessage(name)` | The sentence for a name that is already used: `"Order" already exists in this folder.` |

### The rules about a new tree item

A new entry has never been saved, so its save state is `new`. A new folder starts closed.

| Function | What it does |
| --- | --- |
| `createNewTreeItem(id, treeItemKind, typedName, parentFolderId)` | The new tree item, named with the name typed, without the spaces around it. It is not in a tree yet (`addOrReplaceTreeItem` puts it in one), and the name is not checked: ask `getNameErrorMessage` first. The caller chooses the id. |

### The rules about moving a tree item

A tree item can go into any folder of its tree, except: the folder it is already in, itself or a folder
inside itself, and a folder that already has an item with its name.

| Function | What it does |
| --- | --- |
| `getReasonTreeItemCannotMoveToFolder(treeItemsById, treeItemId, destinationFolderId)` | Which of the three reasons applies, or `null` if the tree item can move there. |
| `canTreeItemMoveToFolder(treeItemsById, treeItemId, destinationFolderId)` | The same, as yes or no. |

### Changes

Each returns a new `TreeItemsById`. The one it is given is never changed.

| Function | The tree it returns |
| --- | --- |
| `addOrReplaceTreeItem(treeItemsById, treeItem)` | With this tree item added, or put in place of the item that has the same id. |
| `removeTreeItemAndItsContents(treeItemsById, treeItemId)` | Without this tree item, and without anything inside it. |
| `moveTreeItemToFolder(treeItemsById, treeItemId, destinationFolderId)` | With the tree item in that folder. It does not check that the move is allowed: ask `canTreeItemMoveToFolder` first. |
| `setFolderExpanded(treeItemsById, folderId, isExpanded)` | With the folder open or closed. The same tree if it already was, or if the id is not a folder's. |
| `expandFoldersAroundTreeItem(treeItemsById, treeItemId)` | With every folder around the tree item open, so that the item can be seen. |
| `discardUnsavedChangesOfEntry(treeItemsById, entryId)` | With what was not saved in the entry thrown away: an entry that was never saved (`new`) is removed, a `modified` one goes back to `saved`. The same tree for a `saved` entry, and for a folder. |

Used by: the update functions (`src/state/updates/`), the selectors (`src/state/state-selectors.ts`),
and the views, which only ask questions and never call a change.
