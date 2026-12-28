# Clean Architecture

> The rule, in the repository owner's words: "the architecture is Functional
> Core, Imperative Shell, using DDD principles and Clean Architecture
> principles." The owner chose these rules of Clean Architecture: a humble GUI,
> only the core's types at a boundary, one function for each thing the user
> can do, and names that say what the application is about.

## What the principle asks

The dependency rule of Clean Architecture (the dependencies point inwards) is
principle 30's, and principle 7's. This principle holds the four rules the
owner chose besides it:

- **A humble GUI.** The GUI shows what the core gives it and forwards what the
  user does. Every decision is the core's. What the GUI holds of its own is
  only what is about the screen (in prototype 2, A-10 and A-16).
- **Only the core's types cross a boundary.** What goes into the core and what
  comes out of it is typed with the core's own types. Storage turns its own
  representation into them, inside storage; the GUI is given them and never a
  shape of storage's (A-17).
- **One function for each thing the user can do.** The shell offers one
  function for each intent of the user (read a tree, create a folder, move a
  tree item), with its own input and its own outcome. There is no function
  that takes the thing to do as an argument and dispatches on it, and no
  service object that bundles unrelated intents behind one method (A-9).
- **Names that say what the application is about.** The folders and files are
  named after the domain (the trees, their folders and entries, the layers),
  not after a framework or a pattern: no `services/`, `controllers/`,
  `helpers/`, `utils/`, `models/` or `hooks/` folder (A-18).

## Report as a violation

- The GUI deciding anything that would still hold with another interface: a
  rule of the domain, an order of tree items, whether a change is allowed, what
  to do when the core says no, beyond showing it.
- A type of storage's, or a shape built for storage, that reaches the core or
  the GUI; a conversion of storage's representation done outside storage.
- A function of the shell that takes a kind of action, a command name or a
  union of intents and dispatches on it; or one function that does two things
  the user does separately.
- A folder or a file named after a framework, a pattern or a technical role
  rather than after what it holds in the domain.

## Do not report

- What the GUI decides about the screen alone: which tab is selected, what is
  expanded, where the focus goes (A-10).
- A file named after what it is in React (`application.tsx`) or after a
  configuration the tools require (`vite.config.ts`).
- A dependency between layers: principle 30 judges it.
- A shared, generic piece of code that both trees use (D-4), when it holds no
  intent of the user.

## What a fix looks like

Name the code (quote it) and the rule it breaks. For a GUI decision, move the
decision into the core and have the GUI show the outcome. For a type at a
boundary, give the core's type and move the conversion into the layer that
owns the other representation. For a dispatching function, split it into one
function for each intent. For a name, give the name in the words of the
domain.
