# Good Names for Every Code Artifact

> The rule, in the repository owner's words: "Good names for every code artifact
> (files, names, functions, classes, anything): Prefer crystal-clear names, even
> if this means longer names. Beware not to take this to the extreme, like
> naming a variable MockImplementationForThisTest in a beforeEach block (the
> "forThisTest" part is stupid)"

## What the principle asks

Every name says exactly what the thing is or does, to a reader who sees only
the name. Clarity wins over brevity: a long name that leaves no doubt is better
than a short one that has to be looked up.

The owner sets a limit on the other side as well. Every word in a name must
carry information that the reader does not already have from where the name
stands. In `MockImplementationForThisTest`, declared in a `beforeEach` block,
"ForThisTest" says nothing: the place already says it. A word that only repeats
the context is noise, and noise makes a name worse, not clearer.

So a name is judged twice: is anything missing, and is anything in it empty?

This covers everything that has a name: files and folders, modules, functions,
methods, classes, types, interfaces, variables, constants, parameters, fields,
type parameters, test descriptions, CSS classes and custom properties,
identifiers in markup, scripts and their commands, configuration keys.

## Report as a violation: a name that says too little

- An abbreviation, an acronym or a shortened word that is not universal in the
  field (`cfg`, `ctx`, `idx`, `btn`, `el`, `tmp`, `val`, `res`).
- A single letter, outside the narrow cases listed below.
- A word that fits anything: `data`, `info`, `item`, `value`, `result`,
  `object`, `thing`, `handle`, `process`, `manage`, `do`, `helper`, `util`.
- A name that says how a value is stored and not what it is (`list`, `map`,
  `array`, `string`), or that only repeats its type.
- A name that is wrong or has gone stale: the thing does more, less or something
  other than the name says, including a name the change made untrue.
- A function not named for what it does or returns; a boolean not named as
  something that is true or false; a collection not named in the plural.
- Names that can be told apart only by a number or a small suffix (`item2`,
  `newValue`, `handleClick2`, `dataFinal`).
- A file or a folder whose name does not tell what is inside.
- A test description that does not say which behaviour is being checked and
  under which condition.
- The same thing named differently in two places, or two different things given
  the same name, within the change.

## Report as a violation: a name that says too much

- A word that repeats what the place already says: the name of the enclosing
  module, class, function, test or file repeated in the names of its members.
- A word that marks scope or lifetime the reader can see: `ForThisTest`,
  `Local`, `Temp`, `Current`, `My`, `The`, when it distinguishes nothing.
- A word that repeats the type in a typed language, or the kind of declaration
  (`Interface`, `Class`, `Type`, `Function`, `Variable`), when nothing else
  would be confused with it.
- Padding: `Data`, `Info`, `Object`, `Item` added to the end of a name that was
  already complete.
- A name that spells out how the thing works instead of what it is for, and
  will become untrue when the working changes.

## Do not report

- A name that is long because the thing it names is specific.
- A short name whose meaning is fixed by a convention every reader of the
  language knows, in a scope of a few lines: `i` for a loop index, `x` and `y`
  for coordinates, `a` and `b` in a comparison, `error` in a handler.
- A name fixed by the platform, a library or a file format.
- Whether a domain concept carries the project's own word for it, which the
  "Ubiquitous Language" reviewer judges.
- A name you would merely have written differently. To report a name, say what
  a reader would wrongly conclude from it, or which word in it could be removed
  without loss.

## What a fix looks like

Give the name, what is unclear or empty in it, and the name you propose. Check
your proposal against both halves of this brief before you offer it.
