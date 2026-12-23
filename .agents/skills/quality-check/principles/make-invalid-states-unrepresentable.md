# Make Invalid States Unrepresentable

> The rule, in the repository owner's words: "Make Invalid States Unrepresentable"

## What the principle asks

A value that must never exist should be impossible to write down. The types
carry the rule, so the compiler refuses the mistake and no runtime check, comment
or convention has to catch it.

## Report as a violation

- Several booleans or optional fields that together encode one state, so that
  combinations exist which must never occur (`isLoading: true` together with
  `error: "..."`, a `selectedId` that is set while `hasSelection` is false).
- Fields that are only meaningful together but can be set separately.
- A field typed wider than its real set of values: `string` for a fixed set of
  names, `number` for a value with a range, an array that must never be empty,
  `T | null` where null is never a legal value after construction.
- An object that can be observed half-built, or that needs an `initialise()`
  call before it is safe to use.
- A runtime check, assertion, `throw` or comment of the kind "this should never
  happen", "always set when X", "must be called after Y", where a type could
  state the same rule.
- A `default` branch, a cast or a non-null assertion that exists only to silence
  a case the types wrongly allow.

## Do not report

- A check on data that comes from outside the program (user input, files,
  network, storage, the DOM). That data really can be anything; the question of
  how it is turned into a precise type belongs to the "Parse, don't validate"
  reviewer.
- A rule that the language's type system cannot express without machinery far
  heavier than the rule itself. Say so in one line if you considered it, and
  report nothing.

## What a fix looks like

One variant per legal state (a discriminated union, a sum type, an enum of
cases that each carry exactly their own data), a constructor that can only
produce complete values, a dedicated type for a constrained value. Name the
exact illegal combination the current type admits, and show the type that
removes it.
