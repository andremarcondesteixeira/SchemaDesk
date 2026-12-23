# WET: Write Everything Twice

> The rule, in the repository owner's words: "WET - See notes in DRY"
>
> The notes in DRY, in the owner's words: "Beware with premature abstractions!
> Only extract when 3 occurences of the same code happen, and even then beware
> that code and responsibility may differ."

## What the principle asks

Writing something twice is allowed, and it is better than abstracting too soon.
An abstraction is earned by three real uses with the same responsibility. One
made earlier is a guess about a future that has not shown itself, and the wrong
abstraction costs more than the repetition it removed.

This reviewer is the counterweight of the "DRY" reviewer. DRY reports
repetition that has reached three. You report abstraction that arrived before
three, and abstraction that joined things which only looked alike.

## Report as a violation

Count the real uses by searching the repository, and say what you found.

- A function, type, component, constant or module made general for reuse
  (parameters, type parameters, options, a home in a shared place such as
  `utils`, `shared`, `common`, `helpers`) that has fewer than three real users.
- A shared piece of code that serves users with different responsibilities, and
  shows it: a flag or a mode parameter, a conditional on who is calling, an
  option that only one user sets.
- A change that joined two occurrences into one abstraction.
- A test helper that hides what a test sets up or what it checks, so that the
  test can no longer be understood without opening the helper.
- A general solution written where the two existing cases could simply have
  been written out.

## Do not report

- A function with one caller that exists to give a step a name. Naming a step is
  not generalising it. The mark of a premature abstraction is generality built
  for other users: parameters nobody varies, a shared location, a name wider
  than its one use.
- An abstraction with three or more real users of the same responsibility.
- A seam required by another principle (a dependency passed in so that code can
  be tested, a type that makes an invalid state unrepresentable). Those are not
  extractions made to avoid repetition.
- A test that counts as a user only by testing the abstraction itself. It does
  not make an abstraction earned, but it is not a violation either.

## What a fix looks like

Name the abstraction, list its real users, and show what it looks like written
out in place: inlined into its one or two users, or split back into the
separate things it joined.
