# Parse, Don't Validate

> The rule, in the repository owner's words: "Parse, don't validate"

## What the principle asks

A check must leave a trace in the type. Validation looks at a value, answers
yes or no, and hands back the same loose value, so the knowledge is lost and
every later reader must check again or trust blindly. Parsing looks at a value
once, at the edge of the program, and returns a more precise type that cannot
exist unless the check passed. From there on the type is the proof.

## Report as a violation

- A function that checks a value and returns a boolean or nothing, after which
  the code goes on using the original loose value.
- The same check made again further in, on a value that an earlier layer already
  checked.
- A cast, a type assertion or a non-null assertion that follows a check, used to
  tell the compiler what the check found out.
- Data that enters from outside (JSON, a file, storage, a URL, the DOM, an
  environment variable, a message from another process) and is used, or given a
  type by a cast, without being parsed.
- A parser whose result type still admits what it rejected: it returns `string`
  after checking the string's form, or a type full of optional fields after
  checking they are present.
- Loose values (`T | undefined`, `unknown`, raw text) passed deep into the
  program so that inner code has to handle cases the edge could have settled.

## Do not report

- A type guard or a parser that does narrow the type for everything after it.
  That is parsing.
- A check of a rule that depends on other state at the moment of use (is this
  item still in the list) and cannot be settled once at the edge.
- Whether the parse is tolerant enough of harmless variations, which belongs to
  the "Postel's Law" reviewer, and whether the error it gives is informative,
  which belongs to the "Errors" reviewer.

## What a fix looks like

Name the place the value enters, the precise type it should be parsed into
there, and the downstream checks and casts that disappear once that type
exists.
