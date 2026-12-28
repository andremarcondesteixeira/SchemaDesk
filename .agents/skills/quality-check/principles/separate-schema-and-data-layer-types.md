# Types of the Schema layer and of the Data layer are never mixed

> The rule, in the repository owner's words: "Do not mix types from the Schema
> and the Data layers. Enforcing type separation from each application layer
> enforces business rules correctness. Example of a bad type is EntryKind in the
> current commit, which mixes types from the 2 layers."

## What "layer" means here

SchemaDesk has two layers, `Schema` (how the data is shaped) and `Data` (the
data itself). They are the layers of the application's domain, defined in the
project's code and documentation (in the prototype: `src/domain/layers.ts`).
This principle is not about architectural layers such as views, state or
services.

## What the principle asks

What belongs to the Schema layer and what belongs to the Data layer have types
of their own, and no type holds values of both. Most business rules of
SchemaDesk say what a layer may contain and what may be done in it: a Schema
tree holds composites and enumerations, never charts. This holds for folders
too, even though both trees have them: a folder of the Schema layer and a
folder of the Data layer are two distinct types (`SchemaLayerFolder` and
`DataLayerFolder`), and a single folder type, or a single `'folder'` kind
shared by both layers, is a mixture like any other. When each layer's values
have their own type, the compiler refuses a Data value where a Schema one is
required, and those rules hold without any runtime check.

The example the rule names: `EntryKind = 'composite' | 'enumeration' |
'collection' | 'chart'` puts the kinds of both layers in one type. Anything
typed with it (an entry's `kind`, a tree of entries) can hold a chart in the
Schema tree, and only discipline keeps that from happening.

## Report as a violation

- A union, enumeration or set of values that takes values of both layers
  (kinds, entries, tree items, actions, messages) without saying in its type
  which layer each value is from.
- A type built from such a type: a record keyed by it, an interface with a
  field of it, a tree or a list of values of it. This is the most frequent
  consequence of a mixed type, so follow each one to where it is used.
- A type, a parameter or a field meant for one layer only, but typed with
  something that also allows the other layer's values.
- A single type for something that is in fact different in the two layers (a
  Schema entry and a Data entry, a Schema tree and a Data tree).
- A type or a function with the layer as a type parameter
  (`Entry<SomeLayer extends Layer>`, `LayerAction<SomeLayer>`,
  `function f<SomeLayer extends Layer>(...)`), and a type indexed or mapped by
  the layer to stand in for one (`TreeItemKindByLayer[SomeLayer]`,
  `{ [SomeLayer in Layer]: ... }`). The layer is never a type parameter: each
  layer has separate, named types (`SchemaEntry` and `DataEntry`). Even when
  such a type does keep the layers apart, it is a violation.
- A runtime check of the layer or of the kind (`if (layer === 'Schema')`, a
  `switch` on the kind with a `throw`, a cast) that is there to make up for a
  type that admits both layers.
- A type that pairs a layer with a value without tying the one to the other
  (`{ layer: Layer; kind: EntryKind }`), so that a Schema layer with a chart
  can be written.

## Do not report

- The tabs of the main panel, and nothing else. The main panel shows the open
  entries of both layers in one row of tabs, so a tab of that row is a
  `SchemaEntryTab | DataEntryTab`: a union of two separate named types,
  discriminated by the layer. Each tab type refers to an entry of its own
  layer only, and the tab also holds its own position in the row and its
  state. Check that each variant really refers only to its own layer's
  entries, and that the variants are separate named types rather than one
  type with a layer parameter.

  This is the only union of the two layers that the application has. A union
  of the layers' entries, tree items, folders, kinds or trees
  (`SchemaEntry | DataEntry`) is a violation wherever it is, even when it is
  discriminated by the layer: report it, and propose to handle each layer
  with its own types, or to go through the tab when the code is about the row
  of tabs.
- A type for something that both layers have in exactly the same way, where
  using the value of one layer in the other is not an error (the name of a
  layer, a text typed by the user, a number of pixels). Folders are not such a
  thing: see above. When it is doubtful
  whether the thing is really the same in both layers, say why, and report it
  as `unsure`.
- Code that handles the row of tabs, or a count shared by both layers (the
  numbers that order the tabs), as long as it works on the tabs above and
  every value in it keeps its layer in its type.

## What a fix looks like

Name the mixed type, the values of each layer that it admits, and a concrete
wrong value it lets the code write (a chart in the Schema tree). Then propose
one named type per layer: `SchemaEntry` and `DataEntry`, `SchemaLayerFolder`
and `DataLayerFolder`, `SchemaEntryKind` and `DataEntryKind`. Never propose a
type or a function with the layer as a type parameter: the layer is never a
type parameter. Never propose a union of the two layers' types, except the
tab of the row of tabs (`SchemaEntryTab | DataEntryTab`). List the places
that must change with it.
