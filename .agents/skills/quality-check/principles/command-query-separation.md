# CQS: Command/Query Separation

> The rule, in the repository owner's words: "CQS (Command/Query Separation)"

## What the principle asks

Every function is one of two things. A query answers a question and changes
nothing that anyone can observe. A command changes something and gives no
answer. Asking a question must never change the answer.

## Report as a violation

- A function named as a question (`get`, `is`, `has`, `find`, `compute`,
  `read`, `to...`) that changes state, writes somewhere, sends something or
  schedules something.
- A function that changes state and also returns data that its callers go on to
  use.
- A function that changes one of its arguments and also returns it.
- A getter or a property whose reading has an effect that a later reader can
  notice.
- A function that sometimes only answers and sometimes also acts, depending on
  an argument.
- A test that must call a query to make something happen, or call a command to
  find something out.

## Do not report

- A pure function that returns a new value built from its arguments, including a
  new version of a state. It changes nothing, so it is a query, whatever it is
  called.
- A command that returns only the outcome of the command itself: whether it
  succeeded, or the error that stopped it.
- A query that keeps a cache nobody can observe. The answers are the same with
  or without it.
- An operation that must be one indivisible step to be correct (take the next
  item from a queue, create a thing and return its new identifier), and for
  which the platform offers no split form. Report it only if the split was
  possible.
- A function that creates and returns a new object without changing anything
  that already existed.

## What a fix looks like

Say which of the two the function should be, and show the split: the query that
answers, and the command that acts.
