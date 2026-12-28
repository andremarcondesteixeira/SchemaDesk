# WET: Write Everything Twice

> The rule, in the repository owner's words: "WET - See notes in DRY"
>
> And, rephrased by the owner: "its not about code duplication, its about
> responsibility duplication. Responsibility should never be duplicated."

## What the principle asks

Code may be written twice, or more. Two pieces of code that look alike are
not a problem when each has its own responsibility, so that each would change
for reasons of its own.

What is never written twice is a responsibility: a rule, a decision, or a
behavior that the program owns. Each one has exactly one place. This starts at
the second occurrence, not at the third.

The "DRY" reviewer reports the same code repeated three times. You judge
responsibility, in both directions:

- one responsibility found in two places or more;
- one abstraction that joined code with different responsibilities only
  because the code looked alike.

## Report as a violation

Search the whole repository, not only the change, and list every place.

- The same responsibility in two places or more. That is the same rule,
  decision or behavior written out in each place, even in different words, so
  that one change to it has to be made in each of them. Argue each finding:
  name the responsibility, and name a realistic change that would have to
  reach every place.
- An abstraction that joins code with different responsibilities, and shows
  it. Typical signs: a flag or a mode parameter, a conditional on who is
  calling, or an option that only one user sets.

## Do not report

- Code that looks alike but has different responsibilities, however many times
  it occurs. Name a realistic change that would touch one and not the other.
- Repetition inside tests that keeps each test readable by itself: the data a
  test sets up and the result it expects, written out in full.
- The separate types of the Schema layer and of the Data layer, which principle
  28 requires. Each layer's types are its own. Behavior that both trees have in
  common is a single responsibility, though. It is written once, generic over
  the types of a tree and never over a layer (D-4 of prototype 2's
  specification).
- A seam that another principle requires, such as a dependency passed in so
  that code can be tested.

## What a fix looks like

For a duplicated responsibility: name the responsibility, list its places, and
say where its single home should be.

For an abstraction that joins different responsibilities: name each
responsibility, and show the abstraction split back into them.
