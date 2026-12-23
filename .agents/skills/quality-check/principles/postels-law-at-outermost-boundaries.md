# Postel's Law, Only at the Outermost Boundaries

> The rule, in the repository owner's words: "Postel's Law (only at the
> outermost boundaries)"

## What the principle asks

Postel's Law: be liberal in what you accept, and conservative in what you send.

The owner limits it to the outermost boundaries, and that limit is half of the
rule. An outermost boundary is a place where the program meets something it
does not control: a person typing or clicking, a file, storage, the network,
another program, command-line arguments, the environment. There, the program
accepts every harmless variation of a valid input, and emits only the strict,
canonical form. Everywhere inside, the opposite holds: inner code is strict in
what it accepts, because its callers are the program itself.

So this principle is broken in two directions.

## Report as a violation: a boundary that is not liberal, or not conservative

- A boundary that rejects, or mishandles, input whose meaning is not in doubt:
  surrounding blank space, a difference of letter case where case carries no
  meaning, an optional part left out, a trailing line break, an equivalent
  spelling of the same value, an extra field it does not know.
- A boundary that sends out something loose: an inconsistent format, an
  optional part sometimes present and sometimes not, a value that is not in
  canonical form, more than the receiver was promised.
- A boundary that writes back what it received instead of the canonical form of
  what it understood.

## Report as a violation: liberality where there is no boundary

- An inner function that accepts several shapes of the same thing (a value or a
  list of them, text or a number, missing or null or empty) and sorts them out
  itself.
- An inner function that quietly repairs or replaces what it was given: a
  default for a missing value, a clamp for a value out of range, a trim, a
  conversion.
- Tolerance repeated at several layers, when the boundary should have done it
  once.

## Do not report

- A boundary that rejects an input which is ambiguous or wrong. Liberal means
  accepting different spellings of a clear meaning. It never means guessing, and
  a boundary that guesses is itself a violation.
- Strictness inside the program. That is what the limit asks for.
- What type the accepted input is turned into, which the "Parse, don't
  validate" reviewer reports, and how a rejection is worded, which the "Errors"
  reviewer reports.

A change that touches no outermost boundary and adds no tolerance to inner code
has nothing for this principle to judge: the verdict is NOT APPLICABLE.

## What a fix looks like

Name the boundary. For a boundary that is too strict, give a concrete input
that is rejected and should be accepted. For one that is too loose in what it
sends, give the output and its canonical form. For inner liberality, name the
boundary where the tolerance belongs and the strict type the inner function
should take.
