# Explicitness over Convenience

> The rule, in the repository owner's words: "Explicitness over convenience"

## What the principle asks

What the code does is written where a reader will see it. Nothing important
happens by default, by convention, by inference, by order or by side effect,
merely because saying it would have taken more typing. When the explicit form
and the convenient form differ, the explicit form wins.

## Report as a violation

- A default that hides a decision: an optional parameter whose default changes
  the behaviour, a fallback value for something missing, a setting that applies
  when nothing is said.
- A value that means something only by its position or by convention: a boolean
  argument, several arguments of the same type in a row, an array used as a
  record, `null` or `-1` or an empty value standing for a special case.
- A check that is looser than what is meant: testing whether a value is "falsy"
  when the question is whether it is undefined, an equality that converts
  types, a `default` branch that swallows cases nobody listed.
- A type left to be inferred where it is part of what a function promises (its
  parameters, its result, anything exported), or widened to `any` or its
  equivalent.
- An effect of loading a file: code that runs, registers something or changes
  something merely because the module was imported.
- A dependency taken from the surroundings instead of being received: a global,
  a singleton, ambient state, the current time or a random number read in the
  middle of the logic.
- An import or an export of everything, when the names could be listed.
- Behaviour that depends on the order in which things are declared, registered
  or called, with nothing in the code that states the order.
- A shorthand or a language feature chosen because it is terse, where the
  longer form states the intent.

## Do not report

- Inference of a local variable's type from a value that is in plain sight on
  the same line.
- A default that is the only sensible value and changes nothing a caller could
  care about.
- A convention that the project's rules state and that its tooling enforces. A
  convention that is written down and checked is explicit.
- Simple code with nothing hidden in it. Explicit does not mean verbose for its
  own sake.

## What a fix looks like

Say what is implicit and what a reader would wrongly assume, and show the
explicit form.
