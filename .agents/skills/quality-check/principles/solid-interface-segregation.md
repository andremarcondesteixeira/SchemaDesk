# I from SOLID: the Interface Segregation Principle

> The rule, in the repository owner's words: "I from SOLID principles"

## What the principle asks

No code is forced to depend on something it does not use. An interface is as
small as its consumer's need, and it is shaped by the consumer, not by whatever
the provider happens to offer.

"Interface" here means everything a unit asks for or exposes: a declared
interface or type, the parameters of a function, the shape of an options
object, the exports of a module.

## Report as a violation

- A function that receives a whole object (the whole state, the whole
  configuration, a whole record) and reads one or two fields of it.
- An interface with members that some of its implementations leave empty, or
  some of its consumers never call.
- An options object or a parameter list where most callers pass values that do
  not matter to them (`undefined`, `null`, an empty value, a dummy).
- A test that has to build a large object to exercise code that needs a small
  part of it.
- A module that exports its internals, so that importers can depend on more than
  the module means to promise.
- One type serving two consumers with different needs, so that a change made for
  one of them forces a change on the other.

## Do not report

- A value passed whole because the receiver hands it on, whole, to something
  that does need all of it.
- A small data type passed whole when the receiver uses most of it.
- A project convention that fixes the signature of a kind of function (every
  view receives the same arguments, every handler has the same shape), when the
  project's rules state that convention.

## What a fix looks like

List what the consumer really uses, and show the narrower parameter or the
smaller interface that carries exactly that.
