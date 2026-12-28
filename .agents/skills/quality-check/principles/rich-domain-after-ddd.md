# A rich domain, after DDD: aggregates own their rules

> The rule, in the repository owner's words: "the architecture is Functional
> Core, Imperative Shell, using DDD principles and Clean Architecture
> principles", and "I dont want an anemic domain/core". The owner chose these
> patterns of DDD: aggregates, entities, value objects and domain events.

## What the principle asks

An anemic domain is one whose types are bags of data, while the rules that
change them live elsewhere, in services, in the shell, in the GUI. This
principle asks for the opposite, in a functional form:

- **An aggregate owns its rules.** Its type and every function that changes it
  are in one module. The type is opaque: no code outside that module can make
  one or change one, so that no rule can be gone around. In prototype 2 each
  tree is an aggregate, and its rules are D-10 to D-16 (specification, A-8).
- **A change of an aggregate is a function of the aggregate**, which gives
  either the new aggregate with a domain event that says what changed, or the
  reason the change is refused (as a `Result`, principle 36).
- **An entity is known by its id**, not by what it holds: two tree items with
  the same name are two items.
- **A value object is immutable and known by what it holds**, and only the
  function that checks it can make one: a name (D-11), an id (D-5).
- **A domain event is a value** that says what changed, named in the past
  tense of the domain, and is what the shell has stored.

## Report as a violation

- A rule of an aggregate written outside its module: in the shell, in the
  GUI, in storage, in another aggregate, or in a "service", "helper" or
  "utils" function that takes the aggregate and decides about it.
- An aggregate's type that code outside its module can build or change: an
  exported object type that can be written as a literal, a spread that builds
  a changed copy outside the module, an exported function that sets a part of
  it without its rules.
- A change of an aggregate that gives the new state without the domain event,
  when the change is to be stored; or a domain event built outside the
  aggregate.
- A value object made without its check: a name or an id built from a plain
  `string` anywhere but in the function that checks it, or a value object
  type that a plain `string` is accepted as.
- An entity compared by what it holds rather than by its id, or a value object
  compared by reference rather than by what it holds.
- Two aggregates whose rules reach into each other's insides.

## Do not report

- An aggregate that has no rule yet, because no feature has needed one (in
  prototype 2, the empty trees that are only read). Report it once a change of
  it exists outside its module.
- Code that only reads an aggregate through the functions its module offers.
- The GUI's own state, which is not the domain (A-10).
- The way the aggregate is stored, which is storage's business, as long as
  storage turns it into the core's types (principle 35).

## What a fix looks like

Name the rule or the type that leaks (quote it), the aggregate it belongs to,
and where it is. Move the rule into the aggregate's module, as a function of
the aggregate that gives the new aggregate and its domain event, or the
reason it is refused. Make the type opaque (a type only the module can build,
such as a branded type or a class with a private constructor), and give the
outside the functions it needs to read it.
