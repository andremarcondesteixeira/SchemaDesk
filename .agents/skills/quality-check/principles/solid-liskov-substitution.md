# L from SOLID: the Liskov Substitution Principle

> The rule, in the repository owner's words: "L from SOLID principles"

## What the principle asks

Anything that stands in for a type keeps every promise of that type. Code
written against the general type must work, unchanged and unaware, with every
subtype, every implementation of the interface, and every value that fits the
declared shape.

This applies wherever one thing can replace another: classes and subclasses,
implementations of an interface, functions passed where a function type is
expected, variants handled through a common type, and test doubles that replace
the real thing.

## Report as a violation

- An implementation that refuses part of the contract: it throws "not
  supported", does nothing, or returns a placeholder for an operation the type
  promises.
- An implementation that asks more of its caller than the type does (a narrower
  accepted input, a required call order the type does not mention), or that
  promises less (a wider result, a new error, a missing effect).
- A caller that checks which concrete type it received (`instanceof`, a type
  tag, a name comparison) before deciding how to use it.
- An override that changes the meaning of the operation and not only how it is
  carried out.
- A test double (a mock, a stub, a fake) whose behaviour the real thing could
  never show, so that the test passes against a contract that does not exist.
- A type declared as a subtype only to reuse its code, when it is not a kind of
  that type.

## Do not report

- A sum type whose variants are meant to be told apart by their tag. Telling
  them apart is how that type is used.
- A difference in speed or in internal steps that no caller can observe through
  the contract.

A change with no subtype, no interface implementation, no function passed as a
value and no test double has nothing for this principle to judge: the verdict
is NOT APPLICABLE.

## What a fix looks like

Quote the promise of the general type, show the line where the stand-in breaks
it, and say which of the two is wrong: the stand-in (fix it) or the type
(split it so that each part can be honoured in full).
