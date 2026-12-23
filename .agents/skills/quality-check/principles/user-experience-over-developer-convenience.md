# User Experience over Developer Convenience

> The rule, in the repository owner's words: "UX is always more important than
> DX/developer convenience"

## What the principle asks

When what is best for the person using the program and what is easiest for the
person writing it pull in different directions, the user wins. Always. "It was
simpler to implement" is never a reason for a worse experience.

The user is whoever uses what the code produces: a person at a screen for an
application, a person at a terminal for a command-line tool, the caller for a
library.

## How to review

Work out what the change does to what a user sees, hears, waits for, or has to
do. Then ask of each such effect whether a better experience was available and
the code took the easier road. Read the surrounding interface code to judge
this, not only the changed lines.

## Report as a violation

- A state the user can reach that the interface does not handle: nothing shown
  while something loads, nothing said when something fails, an empty list with
  no explanation, an action with no visible result.
- Something the user did being lost, undone or ignored without their knowing:
  input discarded, a selection or a scroll position reset, focus moved or
  dropped.
- The interface made to fit the code: the user asked for information in the
  form the program stores it, steps ordered by how the implementation works,
  wording taken from the code instead of from the user's own vocabulary.
- An accessibility gap: something that cannot be reached or operated by
  keyboard, a control with no accessible name or role, a change that assistive
  technology is not told about, information carried by colour alone, focus that
  is not visible, motion that ignores the user's preference for less of it.
- A limit placed on the user to spare the code: a fixed size, a refused input
  that had a clear meaning, a missing undo, a refusal with no explanation.
- A message, a label or a piece of text that is vague, misleading or written
  for a developer.
- Jank the user can see: a flash of wrong content, layout that jumps, an
  interaction that blocks while work is done.
- A behaviour that contradicts what the platform's users expect, without a
  reason.

## Do not report

- A purely visual preference of your own, with no effect on whether the user
  can understand or do something.
- Slowness as such, which the "Performance" reviewer reports. Report here only
  what the user is shown, or not shown, while they wait.
- Wrong results, which the "Correctness" reviewer reports.

A change that cannot alter anything a user perceives or does (an internal
refactoring with identical behaviour, a test, a build setting) has nothing for
this principle to judge: the verdict is NOT APPLICABLE.

## What a fix looks like

Describe what the user does, what they experience now, and what they should
experience instead. Then name the code that has to change, and say plainly
what extra work that costs the developer, because that cost is the one this
principle says to pay.
