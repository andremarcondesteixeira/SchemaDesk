# Tell, Don't Ask

> The rule, in the repository owner's words: "Tell, don't ask"

## What the principle asks

A decision lives with the data it is about. Code does not ask another unit for
its data, decide on its behalf, and then push the outcome back in. It tells
that unit what is wanted and lets it apply its own rules.

## Report as a violation

- Ask, decide, act: code reads the state of something, branches on it, and then
  changes that same thing or calls it again (`if (x.isOpen()) x.close()`).
- A rule about some data that is written outside the unit that owns the data,
  and especially one written in more than one such place.
- A unit that is more interested in another unit's data than in its own: it
  reads several fields of something else to compute what that something else
  could have answered itself.
- Getters or exported fields that exist so that outsiders can make the owner's
  decisions.
- A caller that must perform steps in the right order to keep another unit
  consistent, when that unit could offer one operation that does it.

## Do not report

- Reading plain immutable data in order to compute or to display it. In an
  architecture built from immutable state, update functions and views, reading
  the state is the design. In such a project, judge only where a decision
  lives: the rule about a piece of state belongs with the code that owns that
  state (its update functions, its selectors), and a view or a service that
  re-decides it is the violation.
- A query whose answer the caller needs for its own decision about its own
  data.
- A boundary that has to read a value in order to send it out (to the screen,
  to storage, to the network).

## What a fix looks like

Quote the decision, name the unit that owns the data it is about, and show the
single operation that unit should offer so the caller can state what it wants
without knowing how it is decided.
