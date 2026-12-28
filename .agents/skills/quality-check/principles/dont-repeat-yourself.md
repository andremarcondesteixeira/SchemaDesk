# DRY: Don't Repeat Yourself

> The rule, in the repository owner's words: "DRY (Don't Repeat Yourself) -
> Beware with premature abstractions! Only extract when 3 occurences of the same
> code happen, and even then beware that code and responsibility may differ."

## What the principle asks

Every piece of knowledge has one place in the program. When the same decision
is written down three times, a change to that decision has to be made three
times, and one of them will be missed.

The owner's rule has two guards, and both are part of the principle:

1. **Three occurrences.** Two occurrences are never a violation. Extraction
   starts to be considered at the third.
2. **Same responsibility, not same text.** Code that reads the same but would
   change for different reasons is not a repetition. It is a coincidence, and
   joining it would tie together things that must stay free to move apart.

## Report as a violation

Search the whole repository, not only the change, and list every occurrence.

- The same logic, with the same responsibility, in three or more places, of
  which at least one is in the code under review.
- The same rule or fact stated in three or more places: a limit, a format, a
  list of cases, a value with a meaning.
- A change that adds a third copy of something that already existed twice.

For each finding, argue the second guard explicitly: say what single decision
all the occurrences express, and why a change to that decision would have to
reach every one of them.

## Do not report

- Anything that occurs twice.
- Occurrences that look alike but belong to different responsibilities. If you
  can name a realistic change that would touch one and not the others, they
  are not the same knowledge.
- Repetition inside tests that keeps each test readable by itself: the data a
  test sets up and the result it expects, written out in full.
- A test that states an expected value which the code also states. A test that
  computed its expectation from the code's own constant would prove nothing.
- A responsibility written in two places, or an abstraction that joins code
  with different responsibilities. The "WET" reviewer reports both.

## What a fix looks like

List the occurrences with their locations, name the one decision they share,
and say where its single home should be.
