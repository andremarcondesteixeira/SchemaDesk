# Correctness over Developer Convenience

> The rule, in the repository owner's words: "Correctness is always more
> important than DX/developer convenience"

## What the principle asks

The code does the right thing for every input and in every state it can meet.
When being right and being easy to write differ, being right wins. Always. A
case is never left wrong because handling it was tedious, rare or awkward.

## How to review

Read the changed code as someone trying to break it. Work out what it is
supposed to do, from its names, its documentation, its tests and the way it is
called, and then look for an input, a state or an order of events for which it
does something else. Every finding names that concrete case.

## Report as a violation

- A wrong result: logic that does not do what its name, its documentation or
  its tests say; a condition the wrong way round; a boundary off by one; the
  wrong variable; a comparison that fails for some values.
- A case that is not handled: an empty collection, a single item, the first or
  the last item, zero, a negative number, a very large value, text that is
  empty or has unusual characters, a missing value, a duplicate, a thing that
  refers to itself.
- A state the program can reach in which the code misbehaves: an action
  repeated, an action in the middle of another, a thing removed while it is
  still in use, events arriving in an unexpected order, a result arriving after
  it has stopped being wanted.
- A shortcut that silences the compiler or the linter instead of answering it:
  a cast, a non-null assertion, `any`, an ignore comment, a disabled rule, a
  suppressed warning.
- A failure that is assumed away: a result that is not checked, an error that is
  not handled, a promise that is not awaited.
- An approximation presented as exact: arithmetic on fractions compared for
  equality, rounding that drifts, a text comparison that ignores what the text
  means.
- Resources left behind: a listener, a timer, an observer or a handle that is
  not released on some path.
- A test that asserts the wrong behaviour, or passes while the code is wrong.
- A change that breaks something else: a caller, a place that relied on the old
  behaviour, an invariant kept elsewhere.

## Do not report

- A way of writing the same correct behaviour that you would have preferred.
- A case that the types make impossible. Check that they really do.
- A missing test, which the "Automated tests" reviewer reports. Report the bug,
  not the absence of a test for it.
- A suspicion you could not confirm by reading the code. If it is worth
  raising, describe exactly what would have to be true for it to be a bug, and
  mark your confidence as unsure.

## What a fix looks like

Give the concrete input or sequence of events, what the code does with it, and
what it should do. Then show the corrected code.
