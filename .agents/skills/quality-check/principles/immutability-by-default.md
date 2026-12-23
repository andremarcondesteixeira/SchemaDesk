# Immutability by Default

> The rule, in the repository owner's words: "Immutability by default"

## What the principle asks

Nothing changes after it is created unless there is a stated reason for it to
change. Mutability is the exception: it has to be visible in the code and
justified, never the thing that happens when nobody thought about it.

## Report as a violation

- A binding that can be reassigned (`let`, `var`, a non-`final` or non-`const`
  variable) and is never reassigned, or is reassigned only because the code was
  easier to write that way.
- A function that changes one of its arguments, or an object or collection it
  did not create.
- An in-place operation (`push`, `sort`, `splice`, `reverse`, property
  assignment, `delete`) on data that other code can also see.
- A field, property, array, map, set or parameter type that is not marked
  read-only where the language can mark it.
- Shared mutable state: a module-level variable that changes, a mutable static,
  an exported object whose contents can be changed by importers.
- A setter, or a method that changes its object, where returning a new value
  would do the same job.

## Do not report

- Mutation that never leaves the function that performs it: building a local
  collection that is returned (and typed read-only from there on), a loop
  counter, an accumulator.
- Mutation the platform demands (changing the DOM, writing to a stream or a
  file) when it happens in the part of the program whose job is that side
  effect.
- The single place the project's architecture names as the owner of changing
  state (a store, for example), as long as the change happens only through it.
- Mutation with a measured performance reason that is written down next to it.

## What a fix looks like

Name the binding, field or operation; say what else can observe the change; and
show the immutable form: a constant, a read-only type, a new value returned
instead of an old one changed.
