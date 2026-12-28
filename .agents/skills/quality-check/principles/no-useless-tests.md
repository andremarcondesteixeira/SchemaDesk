# No useless tests, ever

> The rule, in the repository owner's words: "NO USELESS TESTS, EVER. Example of
> a useless test: `a keeper of the Schema tree is not its operations, and a
> keeper of the Data tree is not its operations`"

## What the principle asks

Every test shows something about the software that someone asked for: a
behavior of the specification, a rule of the domain, a bug that must not come
back, a rule of the code that the owner set. A test that shows nothing of the
kind costs time to read, to run and to keep, and tells the reader that
something matters when it does not. It is removed, not kept "just in case".

The example the rule names is a type test (`@ts-expect-error`) that a keeper
of a tree is not accepted where the operations of the tree are expected. The
two types were given different names on purpose, and nothing in the
specification asks that one be refused in place of the other: the test only
shows that TypeScript tells two different names apart. It guards a choice of
the implementation, not a requirement, and no plausible change would ever make
it fail.

## Report as a violation

- A test of the language, the compiler, the framework or a library rather than
  of the project's code: that TypeScript refuses two records with different
  property names, that React renders what it is given, that a promise that
  resolves gives its value.
- A test that guards a choice of the implementation that no requirement, no
  rule of the domain and no rule of the owner asks for, such as a name chosen
  to differ.
- A test that no plausible change of the code would make fail: its assertion
  holds whatever the code does, or holds only because the test set it up so.
- A test that checks again what another test, the type check or the linter
  already checks, with nothing more.
- A test that restates the implementation: it checks that a constant equals
  its own value, or repeats the code's steps instead of checking an outcome.
- A test written to reach the coverage threshold for code that has no reason
  to exist: the fix is to remove the code with the test.

## Do not report

- A test that is the only thing that shows a requirement of the
  specification, a rule of the domain or a rule of the owner, however small:
  that each layer's tree is refused in place of the other's (D-1, D-15) is a
  rule of the domain, even though only the types hold it.
- A test that reproduces a bug that was fixed.
- A test that looks obvious but checks an outcome the user meets (a message, a
  state of the page), even when the code that gives it is short.
- A test that the methodology asks for, when it shows a behavior: being seen
  failing first does not make a test useless.

When a case is doubtful, say what the test shows and who asked for it, and
report it as `unsure`.

## What a fix looks like

Name the test, say what it shows and why nobody needs that shown, and propose
to remove it, with any code or documentation that exists only for it (a
README line, a comment, a task's claim). When the test was meant to hold
something that does matter, say what that is, and propose the test that would
show it instead.
