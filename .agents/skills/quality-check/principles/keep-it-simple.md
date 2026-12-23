# KISS: Keep It Simple, Stupid

> The rule, in the repository owner's words: "KISS (Keep It Simple, Stupid!)"

## What the principle asks

The code is the simplest thing that fully solves the problem it has today.
Simple means few moving parts and nothing to hold in one's head that the
problem itself does not require. It does not mean short.

## Report as a violation

- Indirection that carries nothing: a wrapper that only forwards, a layer with
  one caller and one callee, an event or a callback where a direct call would
  do.
- General machinery for a single case: a registry with one entry, a
  configuration format for one setting, a small framework inside the project.
- Clever code: dense one-liners, tricks that rely on operator precedence or on
  coercion, type-level programming that is harder to follow than the thing it
  protects.
- Control flow that is harder than the logic: deep nesting, flags that steer
  later branches, a state machine where two `if`s would do.
- A hand-written version of something the language, the platform or a library
  already in the project provides.
- A design pattern applied where a plain function or a plain value would do.
- A solution to a harder problem than the one in front of it.

## Do not report

- Length that makes code clearer: long descriptive names, explicit types,
  comments, a step given its own named function.
- Strictness the other principles ask for: precise types, dedicated types for
  domain values, complete error context, parsing at the edges. Those are
  required. The question is only whether they are done in the simplest way that
  achieves them.
- A complexity that the problem itself has and that no rewrite would remove.
- Code built for a need that does not exist, which the "YAGNI" reviewer reports.
  You report code that serves a real need in a more complicated way than
  necessary.

## What a fix looks like

Show the simpler form, concretely enough to compare, and confirm that it still
does everything the current code does. A finding that says "this could be
simpler" without the simpler form is not a finding.
