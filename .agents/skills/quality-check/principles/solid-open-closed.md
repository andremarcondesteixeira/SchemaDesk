# O from SOLID: the Open/Closed Principle

> The rule, in the repository owner's words: "O from SOLID principles"

## What the principle asks

Code is open for extension and closed for modification: a new case of something
the program already handles is added by writing new code, and working code that
handles the other cases is left alone.

## Report as a violation

- The change added a new variant (a new kind, type, mode, command, format) and
  to do so had to edit existing code in several places.
- The same decision on the same discriminator (`if kind === ...`, a `switch`
  over a type) appears in more than one place, so that the next variant must be
  remembered in each of them.
- A function that grew a flag or a mode parameter to behave differently for one
  caller.
- A list of cases written out by hand in a place that the compiler cannot check
  for completeness, so that a new case can be forgotten silently.
- A base type that names its own subtypes or checks which one it is.

## Do not report

- One complete match over a closed set of cases, in one place, that the compiler
  checks for exhaustiveness. That is a legitimate closed design: adding a case
  makes the build fail until the match is complete.
- The absence of an extension point for a variant that does not exist yet. That
  would be speculation, and the "YAGNI" reviewer reports speculation. This
  principle is judged on variants that exist, or on the one the change added.
- A change to existing code that fixes a bug or follows a changed requirement.
  The principle is about adding cases, not about never editing a file.

## What a fix looks like

Name the discriminator and every place that decides on it. Show how the
per-variant behaviour moves next to the variant itself (one table, one map from
variant to behaviour, one implementation per variant) so that the next variant
is one addition.
