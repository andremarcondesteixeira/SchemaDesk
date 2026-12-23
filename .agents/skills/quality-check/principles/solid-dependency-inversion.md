# D from SOLID: the Dependency Inversion Principle

> The rule, in the repository owner's words: "D from SOLID principles"

## What the principle asks

The code that holds the rules of the program does not depend on the code that
deals with details. Both depend on an abstraction that the rules own. Details
are everything that touches the world outside the program's own logic: the
screen or the DOM, the network, files, storage, the clock, randomness,
timers, the environment, a framework, a third-party library.

## Report as a violation

- Code that holds rules (domain, state, decisions, calculations) and imports or
  calls a detail directly.
- A unit that creates its own collaborators (it constructs the service, reads
  the global, calls the singleton) instead of receiving them from whoever uses
  it.
- A dependency that points the wrong way through the project's architecture.
  Read the project's rules and the README of each folder: when they say which
  folder may depend on which, an import against that direction is a violation.
- An abstraction owned by the detail instead of by the code that needs it: the
  rules are written in terms of a library's own types.
- Code that can only be tested by running the real detail, or by replacing a
  global or patching a module, because there is nowhere to hand it a
  substitute.

## Do not report

- A pure function of the language or its standard library (text, arithmetic,
  collections). Those are not details.
- The composition root: the one place whose job is to build the concrete parts
  and connect them.
- A detail that depends on another detail of the same layer.
- The lack of a separate interface declaration when a plain function parameter
  already lets the caller supply the dependency. Inversion needs a seam, not a
  ceremony.

## What a fix looks like

Name the rule-holding unit and the detail it reaches for, and show the seam: the
parameter, the function type or the interface the unit should receive, and the
place that should supply the real thing.
