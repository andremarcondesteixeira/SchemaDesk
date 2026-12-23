# `src/domain/` — what SchemaDesk is about

This folder describes the things the application deals with (layers, kinds of tree item, names, trees of
items, the tabs of the entries) and the rules about them. It is the part of the code that would stay the
same if the page were drawn in a completely different way.

**Every business rule is in this folder, and nowhere else.** A business rule is one that would still hold
with a completely different interface: which names are allowed, what a new tree item is like, what can be moved
where, what happens to what was not saved. The update functions (`src/state/updates/`) decide how the page
behaves, and ask this folder whenever such a rule is involved; they never state one themselves.

**Rules of this folder**

- It imports nothing from the other folders, and nothing in it touches the page.
- Every function is pure: it reads its arguments and returns a result. A function that "changes" a tree
  returns a new tree and leaves the one it was given as it was.
- It knows nothing about the screen: no focus, no drag, no panel. (Sentences shown to the user, such as
  "Enter a name.", are here because they state a rule about tree items. That an entry is open in a tab is
  here too: it is a fact about the entry, and the rule about what closing it does is a business rule.)

**The types say what the values are.** A text is never just a `string` here when it is known to be more:

| Type | What a value of it is known to be | How one is had |
| --- | --- | --- |
| `FolderId`, `EntryId` | The id of a folder (`folder-3`), the id of an entry (`entry-3`). The one can't be used for the other, and no other text can be used as an id. | `createNewTreeItem` makes them; every other id comes from a tree item. |
| `TreeItemName` | A name: at least one character that is not a space, and no spaces around it. | Only from `parseTypedName`, which checks it. |
| `TreeItemNumber` | The number of a tree item, which is the number in its id. No other number (of a tab, of pixels) can be given in its place. | `FIRST_TREE_ITEM_NUMBER`, then `getTreeItemNumberAfter`. |
| `TabOpeningNumber`, `TabSelectionNumber` | The two numbers of a tab: where it is in the row, and how recently it was selected. The one can't be used for the other. | Only [`entry-tabs.ts`](#entry-tabsts) makes them. |
| `LayerAndTreeItemKind` | A layer with one of *its* kinds of tree item: never the Schema layer with a chart. | From `LAYER_DEFINITIONS`, or written out (`{ layer: 'Schema', treeItemKind: 'composite' }`). |

| File | In one sentence |
| --- | --- |
| [`layers.ts`](#layersts) | The two layers, and what each tree may contain. |
| [`tree-item-kinds.ts`](#tree-item-kindsts) | The kinds of tree item, and the word shown for each. |
| [`tree-item-names.ts`](#tree-item-namests) | What a name is, how a typed text becomes one, and when two names are the same. |
| [`tree-items.ts`](#tree-itemsts) | A tree of tree items: how it is stored, read, checked and changed. |
| [`entry-tabs.ts`](#entry-tabsts) | The tabs of the entries of one tree: which entries are open, and how a tab is opened, selected and closed. |
| `*.test.ts` | The tests of the file of the same name. |
| `build-tree-items-for-tests.ts` | For the tests of this folder only: builds a tree from names, and finds tree items in it by name. Nothing of the application imports it. |

---

## `layers.ts`

A **layer** is one of the two halves of SchemaDesk: `Schema` (how the data is shaped) and `Data`
(the data itself). Each has its own tab in the navigation panel and its own tree.

| Export | What it is |
| --- | --- |
| `LAYERS` | The names of the layers, in the order of their tabs: `['Schema', 'Data']`. |
| `Layer` | The type of a layer's name: `'Schema' \| 'Data'`. |
| `TreeItemKindByLayer` | The kinds of tree item that the tree of each layer can contain: `Schema` has enumerations, composites and folders; `Data` has folders, collections and charts. The types below are built from it. |
| `LayerAndTreeItemKindOf<SomeLayer>` | One layer with one of its kinds: `{ layer, treeItemKind }`. |
| `LayerAndTreeItemKind` | The same for any layer. `{ layer: 'Schema', treeItemKind: 'chart' }` does not compile. |
| `LayerDefinition<SomeLayer>` | What is specific to a layer: `newTreeItemsThatCanBeAdded` (one `LayerAndTreeItemKindOf` per "+" button, in the order of the buttons) and `emptyTreeMessage` (shown while its tree has no tree item). |
| `LAYER_DEFINITIONS` | The `LayerDefinition` of each layer. |

To add a layer, or to change what a layer offers, this is the only file to change: the views draw
whatever is listed here, and the compiler points at every place that must learn about a new layer.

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

## `tree-item-names.ts`

A name is required. The spaces around a name are not part of it: " Order " is the name "Order", and
spaces alone are no name.

**A typed text is turned into a name once, in one place.** `parseTypedName` takes the text exactly as the
user typed it and returns either the name or the reason it is refused. What it returns is a `TreeItemName`,
and nothing else gives one: so whatever holds a `TreeItemName` never checks it again and never trims it again.

Two names are the same when they differ at most by upper and lower case: "order" and "Order" are the same,
"Cafe" and "Café" are not. The same letter stored in two different ways (é as one character, or as e plus
an accent) is the same letter.

| Export | What it is |
| --- | --- |
| `TreeItemName` | The name of a tree item. It is used as a `string` wherever a string is needed; a plain `string` can't be used as one. |
| `TypedNameParsingResult` | What comes of a typed text: `{ outcome: 'accepted', name }`, or `{ outcome: 'refused', errorMessage }` with a sentence for the user. |
| `parseTypedName(typedName)` | Makes a name of a text as typed, or refuses it (`"Enter a name."`). |
| `areNamesTheSame(firstName, secondName)` | Whether two names are the same name. |
| `compareNamesForDisplayOrder(firstName, secondName)` | Which of two names comes first where names are listed. Upper and lower case are mixed, and numbers count as numbers: "Item 2" comes before "Item 10". |

That two tree items of one folder can't share a name is a rule about a tree, so it is in `tree-items.ts`
(`parseNameOfNewTreeItem`).

---

## `tree-items.ts`

The tree items of one layer's tree, and everything that can be asked about them or done to them.

### How a tree is stored

A tree is **not** stored as tree items nested inside items. It is a flat table, `TreeItemsById`, in which every
item is found by its id, and each item says which folder it is in:

```
Outer         { id: 'folder-1', name: 'Outer',  kind: 'folder',      parentFolderId: null,       isExpanded: true }
└─ Order      { id: 'entry-2',  name: 'Order',  kind: 'composite',   parentFolderId: 'folder-1', saveState: 'new', tab: { openingNumber: 1, selectionNumber: 2 } }
Status        { id: 'entry-3',  name: 'Status', kind: 'enumeration', parentFolderId: null,       saveState: 'new', tab: null }
```

This makes the common operations simple: finding a tree item is one lookup, and moving an item (with
everything inside it) is changing one `parentFolderId`. The order on screen is not stored at all:
it is worked out from the names (`getFolderContents`).

The id of a tree item says whether it is a folder or an entry, and the table is typed accordingly: what
is stored under a `FolderId` is a `Folder`, what is stored under an `EntryId` is an `Entry`. Looking up
the id of an entry gives an entry, with no check to write.

### Types and constants

| Export | What it is |
| --- | --- |
| `FolderId`, `EntryId`, `TreeItemId` | The id of a folder (`folder-3`), of an entry (`entry-3`), of either. Unique among the tree items of both layers, and never given again. |
| `ROOT_FOLDER` | The root folder of a tree: the folder that every tree item is inside, directly or through the folders it is in. It is the value of `parentFolderId` for an item that is directly in the root folder. It is `null`; the name says what the `null` means. See "The root folder" below. |
| `ParentFolderId` | The folder a tree item is directly in: a `FolderId`, or `ROOT_FOLDER`. |
| `SaveState` | `'new'` (never saved), `'modified'` (saved, then changed) or `'saved'`. |
| `TreeItemNumber`, `FIRST_TREE_ITEM_NUMBER`, `getTreeItemNumberAfter(treeItemNumber)` | The number of a tree item (1 for the first that was ever created), the first number, and the number that comes after another. A type of its own: a plain number is not one. |
| `EntryTab`, `NO_TAB` | The tab of an entry that is open in the main panel (two numbers: see [`entry-tabs.ts`](#entry-tabsts)), and what `Entry.tab` holds while the entry is not open (`null`, under a name). |
| `TabOpeningNumber`, `TabSelectionNumber` | The types of the two numbers of an `EntryTab`. Each is a type of its own, so one can't be taken for the other. |
| `Folder` | A tree item of kind `folder`. It has `isExpanded`: whether it is expanded (showing what it contains) or collapsed. |
| `Entry` | A tree item of any other kind. It has `saveState`, and `tab`. |
| `TreeItem` | `Folder \| Entry`. Both have `id`, `name` (a `TreeItemName`) and `parentFolderId`. |
| `TreeItemsById` | The whole tree: every tree item, by its id. |
| `NO_TREE_ITEMS` | A tree with no tree item in it. |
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
| Can be collapsed | yes | no: it is always expanded |
| Can be removed | yes | no |

Each tree has its own root folder, and one value says "the root folder of this tree": a `TreeItemsById`
holds one tree, so there is never a doubt about which tree is meant.

### Questions about one tree item

| Function | What it answers |
| --- | --- |
| `isFolder(treeItem)`, `isEntry(treeItem)` | Is it a folder? Is it an entry? (TypeScript then knows which properties it has.) |
| `hasUnsavedChanges(treeItem)` | Is it an entry that is `new` or `modified`? Never true for a folder. |
| `getAccessibleTreeItemName(treeItem)` | The name read by a screen reader: `"Order, Composite, unsaved"`. |
| `getTreeItemById(treeItemsById, treeItemId)` | The tree item with this id. Throws if there is none, and says which ids the tree has: asking for an item that does not exist is a bug. |
| `getEntryById(treeItemsById, entryId)` | The same for an entry: what it returns is an `Entry`. |

### Questions about the tree

| Function | What it answers |
| --- | --- |
| `getFolderContents(treeItemsById, parentFolderId)` | What is directly inside a folder (the root folder included), folders first, each group sorted by name (see `compareNamesForDisplayOrder`). The contents of every folder of a tree are worked out once per tree, and remembered for as long as the tree exists. |
| `getVisibleTreeItemsFromTopToBottom(treeItemsById)` | Every tree item the user can see, in one list from top to bottom. What is inside a collapsed folder is left out. The arrow keys move through this list. |
| `getDestinationFolderId(treeItemsById, targetTreeItemId)` | The folder that something aimed at this tree item goes into: the item itself if it is a folder, otherwise the folder it is in. Used for new items (aimed at the current item), for drops (aimed at the item under the pointer) and for moves with the keyboard (aimed at the item with the focus). |
| `isTreeItemInsideOrSameAs(treeItemsById, treeItemId, possibleContainerId)` | Is the tree item the container itself, or inside it at any depth? |
| `getFolderName(treeItemsById, layerOfTree, folderId)` | What a folder is called: its own name, or the name of the tree's layer for the root folder, which is named after its layer. A `FolderName`: a `TreeItemName` or a `Layer`, and no other text. For the sentences that name a folder to the user. |

### The rules about names in a folder

Two tree items in the same folder can't have the same name, whatever their kinds (see
[`tree-item-names.ts`](#tree-item-namests) for what "the same name" means). The same name in two folders is fine.

| Function | What it does |
| --- | --- |
| `parseNameOfNewTreeItem(treeItemsById, parentFolderId, typedName)` | Makes the name of a new tree item of this folder out of the text exactly as typed, or refuses it with a sentence for the user: `"Enter a name."`, or that the name already exists in the folder. |
| `isNameUsedInFolder(treeItemsById, parentFolderId, name)` | Whether the folder already has a tree item of that name. |
| `getNameAlreadyExistsMessage(name)` | The sentence for a name that is already used: `"Order" already exists in this folder.` |

### The rules about a new tree item

A new entry has never been saved, so its save state is `new`, and it has no tab yet. A new folder starts collapsed.

| Function | What it does |
| --- | --- |
| `createNewTreeItem(treeItemNumber, treeItemKind, name, parentFolderId)` | The new tree item. Its id is made of its number: `folder-3` for a folder, `entry-3` for an entry. It is not in a tree yet (`addOrReplaceTreeItem` puts it in one). The name is a `TreeItemName`, which callers get from `parseNameOfNewTreeItem`. The caller chooses the number (a `TreeItemNumber`), because it is the one that knows which numbers were given already. |

### The rules about moving a tree item

A tree item can go into any folder of its tree, except: the folder it is already in, itself or a folder
inside itself, and a folder that already has an item with its name.

**Whoever wants a tree item moved asks for the move, and is told what came of it.** `moveTreeItemToFolder`
applies these rules itself, so no caller has to remember to check them first, and a tree that breaks them
can't come out of a move.

| Function | What it does |
| --- | --- |
| `moveTreeItemToFolder(treeItemsById, treeItemId, destinationFolderId)` | Moves the tree item into the folder if the rules allow it, and returns a `TreeItemMoveResult`: `{ outcome: 'moved', treeItemsById }` with the new tree, or `{ outcome: 'refused', reason }` with which of the three reasons applies. A folder takes what it contains along. The tree it is given is never changed. |
| `getReasonTreeItemCannotMoveToFolder(treeItemsById, treeItemId, destinationFolderId)` | Which of the three reasons applies, or `null` if the tree item can move there. For what is shown BEFORE a move is asked for: the explanation under a folder while a tree item is held over it. |
| `canTreeItemMoveToFolder(treeItemsById, treeItemId, destinationFolderId)` | The same, as yes or no. For the outline of the folder that would take a dragged tree item. |

### The rules about what was not saved

Closing the tab of an entry throws away what was not saved in it: an entry that was never saved is
removed from its tree altogether, and an entry that was saved and changed since goes back to how it was saved.

| Function | What it does |
| --- | --- |
| `isEntryRemovedWhenItsTabCloses(entry)` | Whether closing the entry's tab removes the entry: true for an entry that was never saved. For whoever must warn the user before the tab is closed. |
| `discardUnsavedChangesOfEntry(treeItemsById, entryId)` | Throws away what was not saved in the entry: a `new` entry is removed, a `modified` one goes back to `saved`. Returns the tree afterwards (the very same one for a `saved` entry) and what became of the entry, `'removed-from-tree'` or `'still-in-tree'`, so that the caller does not look in the tree to find out. |

### Changes

Each returns a new `TreeItemsById`. The one it is given is never changed. (A move is not in this table:
it can be refused, so it returns a result and not a tree. See "The rules about moving a tree item".)

A folder is **expanded** or **collapsed**, never "open" or "closed": in this code, "open" is said of an
entry that has a tab, and of nothing else.

| Function | The tree it returns |
| --- | --- |
| `addOrReplaceTreeItem(treeItemsById, treeItem)` | With this tree item added, or put in place of the item that has the same id. |
| `removeTreeItemAndItsContents(treeItemsById, treeItemId)` | Without this tree item, and without anything inside it. |
| `expandFolder(treeItemsById, folderId)` | With the folder expanded. The very same tree if it already was, if the id is `ROOT_FOLDER` (always expanded), or if the tree has no such folder. |
| `collapseFolder(treeItemsById, folderId)` | With the folder collapsed. The very same tree if it already was, or if the tree has no such folder. |
| `toggleFolderExpansion(treeItemsById, folderId)` | With the folder the other way round: expanded if it was collapsed, collapsed if it was expanded. It is what activating a folder does, so that no caller reads `isExpanded` to choose between the two functions above. The very same tree if the tree has no such folder. |
| `expandFoldersAroundTreeItem(treeItemsById, treeItemId)` | With every folder around the tree item expanded, so that the item can be seen. |

Used by: the update functions (`src/state/updates/`), the selectors (`src/state/state-selectors.ts`),
and the views, which only ask questions and never call a change.

---

## `entry-tabs.ts`

An entry that is open in the main panel has a tab, and **the tab is stored in the entry** (`Entry.tab`),
and nowhere else. There is no list of open tabs beside the trees, and no "selected tab" beside them: so
nothing can disagree with the trees. A tab can't be open for an entry that is gone, and a tab can't be
selected without being open.

Everything about the tabs is worked out from the two numbers of each tab (`EntryTab`):

- the **order** of the tabs is the order of their `openingNumber`;
- the **selected** tab is the one with the highest `selectionNumber`.

The two numbers come from one count that only goes up, shared by the tabs of both trees (the main panel
shows them in one row). So the functions that ask about every tab are given the trees, or the entries,
of both.

**Nothing outside this file reads or makes the two numbers.** Each has a type of its own
(`TabOpeningNumber`, `TabSelectionNumber`), and whoever needs what the numbers say asks a function of
this file: the order of the tabs, the selected tab, the number to select a tab with. How the numbers say
it can then change here, and nowhere else.

| Export | What it is |
| --- | --- |
| `EntryWithTab` | An entry that is open: its `tab` is an `EntryTab`, not `NO_TAB`. |
| `getEntriesWithTab(treeItemsById)` | The entries of the tree that are open, in no particular order. |
| `compareEntriesByTabOrder(firstEntry, secondEntry)` | Compares two open entries by the place of their tabs in the row. For sorting entries into the order of their tabs. |
| `getEntryOfSelectedTab(entriesWithTab)` | Among the open entries it is given (those of both trees), the one whose tab was selected last; `undefined` when it is given none. |
| `getSelectionNumberAboveEveryTab(treeItemsOfEveryTree)` | The selection number that makes a tab the selected one: one more than that of every tab of the trees it is given. |
| `selectTabOfEntry(treeItemsById, entryId, selectionNumber)` | The tree with the tab of this entry selected, with the number that `getSelectionNumberAboveEveryTab` gave. The tab is opened first if the entry has none, at the end of the row; a tab that was open keeps its place. |
| `closeTabOfEntry(treeItemsById, entryId)` | The tree with the tab of this entry closed. The entry itself stays as it is: what happens to what was not saved in it is `discardUnsavedChangesOfEntry`. |

Used by: `src/state/state-selectors.ts`, which puts the tabs of the two trees together, and
`src/state/updates/entry-tab-updates.ts`.
