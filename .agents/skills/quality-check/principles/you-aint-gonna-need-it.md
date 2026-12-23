# YAGNI: You Ain't Gonna Need It

> The rule, in the repository owner's words: "YAGNI (You A'int Gonna Need It)"

## What the principle asks

Code exists only for a need that exists now. Nothing is built because it might
be wanted later: when later comes, the need will be known and the code can be
written for it properly.

## Report as a violation

Search the repository for uses before you report any of these, and say what the
search found.

- A parameter, an option, a field, a return value, a type parameter or a
  variant that nothing uses, or that every caller sets to the same value.
- An exported name that nothing imports.
- A branch that no input can reach, or that handles a case the program cannot
  produce.
- An abstraction with one implementation, an interface with one implementer, a
  plug-in point with one plug-in, built in advance of a second.
- Configuration, a feature switch or a setting for behaviour that has only ever
  had one value.
- Code that is commented out, dead code, a leftover of an earlier attempt.
- A `TODO` or a comment that announces future use as the reason for present
  code ("for when we support...", "will be needed by...").
- A dependency added for a small part of what it offers, when that part is not
  needed yet either.

## Do not report

- Anything a present requirement needs: tests, documentation, error handling,
  precise types, handling of inputs that can really occur.
- A seam that exists so the code can be tested. The test is a present user.
- A complete match over every case of a type. Completeness is not speculation.
- Code that serves a real need in a complicated way, which the "KISS" reviewer
  reports.

## What a fix looks like

Name the thing, state the evidence that nothing needs it (the search you ran
and its result), and say what to delete.
