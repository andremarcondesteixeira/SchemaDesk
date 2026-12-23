# Law of Demeter

> The rule, in the repository owner's words: "Law of Demeter"

## What the principle asks

A unit talks only to what it was directly given or what it made itself: its own
fields, its arguments, the things it creates. It does not reach through one
thing to get at another, because every step of such a reach is a piece of
someone else's structure that this unit now depends on.

## Report as a violation

- A chain that walks through other units' structure: `a.getB().getC().run()`,
  `order.customer.address.city`, when `a` or `order` is not this unit's own
  data.
- A function that is given an object only to dig a nested part out of it.
- Code that knows how another module arranges its data: which field holds
  which, how deep something sits, which index means what.
- A caller that receives an internal collection from another unit and then
  searches or changes it itself.
- A test that reaches into the internals of the unit it tests, or of that unit's
  collaborators, instead of using what the unit offers.

## Do not report

- A chain in which every step returns the same kind of thing and no structure is
  crossed: a sequence of collection operations, a builder, text operations.
- A module reading its own data structure, however deep, in the code that owns
  that structure.
- Destructuring of a value the function was given, one level deep.
- A selector or an accessor whose stated job is to know the path, so that nobody
  else has to. Report the callers that go around it, not the selector.
- The standard library and the platform: `document.body.classList` is the
  platform's shape and there is no nearer collaborator to ask.

## What a fix looks like

Quote the reach, name the nearest unit that should have been asked, and show
either the operation it should offer or the narrower argument the function
should have received.
