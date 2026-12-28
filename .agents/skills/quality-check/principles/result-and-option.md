# Errors and absent values are Result and Option, as in Rust

> The rule, in the repository owner's words: "I want you using a Result monad
> and an Option monad instead, similar to Rust", and, for what nobody expects:
> "do not crash the application. Use a global error handler for unexpected
> errors and warn the user."

## What the principle asks

- **An expected failure is a value.** Something that can fail in a way the
  code knows of (a rule that refuses a change, a reading or a storing that
  went wrong) gives a `Result<T, E>`: `Ok` with what it gives, or `Err` with an
  error that explains itself. Nothing throws for it.
- **A promise always resolves**, to `Ok` or to `Err`. It never rejects for an
  expected failure, so the type of every reading and every storing says that
  it can fail, and the compiler makes the caller handle it.
- **A value that may be absent is an `Option<T>`**: `Some` or `None`. No code
  of the project uses `undefined` or `null` to mean "no value", in any layer.
  `undefined` and `null` appear only where React or the browser hand them to
  the code or require them, and they are turned into an `Option`, or out of
  one, right there.
- **Only the outermost edge catches.** Where a real storage or a browser API
  can throw, the throw is turned into an `Err` at that spot, and nowhere else.
- **An unexpected error does not stop the application.** A bug is the only
  thing that throws or rejects. One global error handler takes every such
  error, writes it to the console and warns the user, and the application
  keeps running. Nothing else catches it.
- **`Result` and `Option` are used as Rust uses them**: through their methods
  (`map`, `andThen`, `mapErr`, `unwrapOr`, `okOr`, `match`) and the narrowing
  of `isOk`, `isErr`, `isSome` and `isNone`, not by reading their insides.

In prototype 2 these are A-20 to A-23 of the specification.

## Report as a violation

- A `throw` for an expected failure, or a `try`/`catch` anywhere but at the
  outermost edge and in the global error handler.
- A promise that rejects for an expected failure, a `.catch()` that handles an
  expected failure, or an `async` function whose type does not say that it can
  fail when it can.
- `undefined` or `null` used to mean "no value" in the project's own types,
  parameters, props, return values or state: `x?: T`, `T | undefined`,
  `T | null`, `return undefined`, an optional property that means "absent".
- An `Option` or a `Result` taken apart by hand (reading a field that holds
  the value without narrowing), or unwrapped where an `Err` or a `None` can
  happen, so that it is lost.
- An `Err` that is dropped: a `Result` that is not handled, or an `Err` turned
  into a default value with no reason given.
- An error caught and swallowed, or an unexpected error caught anywhere but
  in the global error handler.

## Do not report

- `undefined` or `null` that React or the browser hand to the code or require
  (`document.getElementById`, a ref before it is set, an optional attribute
  React expects), turned into an `Option`, or out of one, where it is met.
- A `throw` or a rejection that only a bug can cause, which the global error
  handler takes.
- The test code's use of `throw` or of a rejecting promise to show what the
  code does with a bug.
- The insides of `Result` and `Option` themselves.

## What a fix looks like

Name the code (quote it), and say which expected failure or which absent value
it stands for. Give the `Result` or the `Option` that takes its place, with the
type of the `Err` (an error that explains itself, as principle 17 asks), the
methods the caller uses to handle it, and, for a throw at the outermost edge,
the spot where it becomes an `Err`.
