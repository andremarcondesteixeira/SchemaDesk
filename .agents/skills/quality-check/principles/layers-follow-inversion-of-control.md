# The architectural layers follow Inversion of Control, strictly

> The rule, in the repository owner's words: "architectural/module layers should
> strictly follow the IoC principle. Example: The GUI module of the prototype,
> in the trees folder, has knowledge about the storage layer. this should not
> happen, not even in comments." And: "The gui talks to the core only."

## What "layer" means here

The architectural layers, or modules, of a project: in prototype 2 the folders
`src/core/`, `src/storage/` and `src/gui/`, and the entry point `src/main.tsx`.
The project's specification and the README of each folder say which layers
there are. This principle is not about the Schema and Data layers of the domain
(principle 28 is).

## What the principle asks

The core is at the centre, and every other layer depends on the core only, and
only on the part of the core that is meant for it. The
core depends on no other layer. When it needs something done outside itself (the
trees kept in storage), the core declares, in its own words, the port it needs,
and an outer layer implements that port. The outer layers do not know one
another. The GUI talks to the core only, and storage serves the core only.
The GUI is given what the core offers it (in prototype 2, the operations of
each tree), and never knows the ports that the core declares for the outer
layers to implement (the repositories): a port is between the core and the layer
that implements it. Exactly one place, the composition root (`src/main.tsx` in prototype 2), knows
every layer. It creates the parts and connects them.

A layer "knows" another when any of these mentions it, and all of them are
violations:

- an import, a type, or a value at runtime;
- a name (of a file, a type, a function, a parameter, a prop, a variable, a
  test);
- a text: a comment, the documentation of the code, a log message, an error
  message, or the name of a test.

The runtime counts as much as the imports. A layer that is handed, at runtime,
an object made by a layer it must not know, knows that layer, even when it
types the object with a type of its own. A GUI that is given the storage object
behind a GUI-owned type still talks to storage.

## Report as a violation

- An import from a layer the importing layer must not know. In prototype 2,
  `gui/` importing anything from `storage/`, `storage/` importing anything from
  `gui/`, and `core/` importing anything from either.
- An object of a layer reaching another layer that must not know it: the
  composition root handing the storage to the GUI, a prop or a parameter of the
  GUI that receives the storage, or one of its operations, even when the GUI
  types it with its own type.
- A name or a text in one layer that names another layer that it must not know,
  or a part of it: `treeStorage`, `reasonStorageGave`, "could not be read from
  storage", "the storage the tree is read from" in the GUI; "what the GUI can
  ask" in storage. That holds for comments, the documentation of the code, the
  messages of the log and of errors, and test names. Say what the code does in
  the words of its own layer and of the core.
- An outer layer that knows a port that the core declares for another outer
  layer: the GUI importing, naming or receiving a repository of the core, or a
  test of the GUI that builds what the GUI is given from a repository.
- A port, an interface or a type that an outer layer declares and the core, or
  another layer, then uses: the abstraction belongs to the layer that needs it,
  which is the core. Storage that declares "the storage interface" for the
  others to depend on is this violation.
- An outer layer that does the core's job because it holds an outer detail: the
  GUI deciding when to read from storage, or what to do when storage fails,
  instead of asking the core.
- A layer that creates the parts of another layer, anywhere but in the
  composition root.

## Do not report

- An outer layer that imports the core and names the core's types and
  operations. Dependencies point towards the core: that is what the principle
  asks.
- The composition root, which knows every layer. Report it only when it does
  more than create the parts and connect them (a rule, a decision, a
  conversion of one layer's values into another's), or when it hands one outer
  layer an object of another.
- A test of a layer that gives that layer a stand-in for the port it uses (a
  fake implementation of the core's port in a test of the core), as long as the
  test names neither the stand-in nor what it stands for after a layer that
  the layer under test must not know.
- The specification, and the READMEs that describe how the layers fit together
  as a whole (the README of `src/`), which are not part of any layer. A README
  inside a layer's folder is part of that layer, and is judged with it.
- The words that the user reads on the screen, which the specification gives.

## What a fix looks like

Name the layer that knows too much, what it knows (the import, the object, the
name or the text, quoted), and the layer it should not know. Then give the
seam: the port the core declares in its own words, the outer layer that
implements it, what the core gives the GUI instead, and how the composition
root connects them. For a name or a text, give the new wording, in the words of
the layer itself and of the core. When the fix changes a requirement of the
specification (one that says which layer imports which), name that requirement.
