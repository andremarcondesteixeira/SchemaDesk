# src/gui

The React components: what the user sees and does. A component draws what it
is given and passes on what the user does. It never decides a business rule
itself (A-11). It talks to the core only, and knows no other layer (A-3): it is given the shell of each tree.

| File | What it holds |
| --- | --- |
| `application.tsx` | The whole page: the navigation panel, the resize handle and the main panel, the three columns of the page grid (G-1), with the banner of an unexpected error above them while it is shown (G-90). It is given the shell of both trees, and the global error handler. The navigation panel holds the layer tabs, with the view of each layer's tree in its panel. |
| `application.test.tsx` | Its unit tests: the two panels are there, and the resize handle is between them. |
| `application.integration.test.tsx` | Its integration tests: the application, its layer tabs and the views of both trees, given a fake shell of each tree: both trees are read at start, and each panel says that its tree is loading, empty, or could not be read. |
| [`trees/`](trees/README.md) | The view of each layer's tree, and the reading of a tree through the core. |
| [`unexpected-errors/`](unexpected-errors/README.md) | The global error handler, and the banner that warns the user of an unexpected error (A-23, G-90). |
| [`layer-tabs/`](layer-tabs/README.md) | The layer tabs, Schema and Data, and the panel of each application layer (G-10 to G-12). |
