# Errors Carry All the Context Needed, and Explain Themselves

> The rule, in the repository owner's words: "Errors must always carry all the
> context needed, and must be self-explanatory"

## What the principle asks

Whoever receives an error can understand it and act on it with nothing but the
error itself: no debugger, no reading of the source, no attempt to make it
happen again. An error says what was being attempted, what went wrong, with
which actual values, what was expected instead, and, where it can be known,
what to do about it.

This covers every way the code reports that something went wrong: thrown
errors, error values and failed results, rejected promises, log lines for
failures, assertion messages in tests, and messages shown to the user.

## Report as a violation

- A message that states a category and no facts: "invalid input", "not found",
  "something went wrong", "unexpected state".
- An error that leaves out the value that caused it, the thing it was about
  (which item, which file, which field), or what would have been accepted.
- An error caught and replaced by another without the first one attached as its
  cause.
- An error caught and dropped: an empty handler, a handler that only logs and
  carries on as if nothing happened, a fallback value that hides the failure.
- An error type so general that the code receiving it cannot tell the different
  failures apart, where it needs to.
- Context kept only in the text of a message, when the code receiving the error
  needs it as data.
- An error raised far from its cause, because the faulty value was let through
  where it could have been stopped.
- A message shown to the user that the user cannot understand or act on, or one
  that exposes the program's internals in place of saying what happened.
- An assertion in a test that fails with nothing but "expected true, got
  false", when it could have said what was being compared.
- A function that reports failure by a value that looks like success: `null`,
  `-1`, an empty result, with no reason attached.

## Do not report

- An error passed on unchanged, with its context intact, by code that has
  nothing to add.
- A secret or a piece of personal data left out of an error. That is correct.
  If secrets appear in an error, say so, and the "Security" reviewer will
  report it too.

A change that neither raises, catches, converts, logs nor displays any failure
has nothing for this principle to judge: the verdict is NOT APPLICABLE.

## What a fix looks like

Quote the error as it is now and write out the error as it should be: the full
message with the values it should name, and the fields it should carry.
