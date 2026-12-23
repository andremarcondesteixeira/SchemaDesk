# Code Is Always Well Documented

> The rule, in the repository owner's words: "Code must always be well
> documented"

## What the principle asks

Someone who has never seen the project can open any file and learn what it is
for, why it is the way it is, and how to use what it offers, without asking
anyone and without working it out from the implementation. Documentation is
part of the code: a change is not complete until the documentation is true
again.

## How to review

First read the project's own rules about documentation (the project rules file,
the README files, the comments in neighbouring files) and hold the change to
them. Where the project has a convention, such as a README in every folder or a
header in every file, the convention is the standard. Then read each changed
file as a newcomer would.

## Report as a violation: documentation that is missing

- A file with nothing that says what it is for and where it fits.
- A folder or a module with no description of its purpose, of what belongs in
  it and of what does not, where the project describes its other folders.
- A function, type, class, constant or module that others use, with no
  statement of what it does or represents, what its inputs mean, what it
  returns, when it fails, and what the caller must respect.
- A decision that is not obvious, left unexplained: why this approach and not
  the plain one, why this value, why this order, why this exception, what
  would break if it were changed.
- A rule the code relies on and nothing states: an invariant, an assumption
  about its callers, a unit, a range, an ownership.
- A workaround with no explanation of what it works around and when it can be
  removed.
- A test whose purpose cannot be told from its description and its comments.
- A new command, setting or step that the project's instructions do not
  mention.

## Report as a violation: documentation that is wrong or worthless

- A comment, a README or a document that the change made untrue, anywhere in
  the repository. Search for descriptions of what was changed, and report every
  stale one.
- A comment that repeats the code in words and adds nothing.
- A comment that describes what was changed or how the code used to be. That
  belongs in the history of the repository, not in the file.
- Documentation that contradicts the code or other documentation.
- Commented-out code standing where an explanation should be.
- An explanation placed where its reader will not find it.
- Text that is vague or that assumes knowledge the reader has no means of
  getting.

## Do not report

- The absence of a comment on a line whose meaning its names make plain.
  Documentation explains what the code cannot say for itself: purpose, reason,
  contract, context.
- The quality of the names themselves, which the "Good names" reviewer judges.
- A style of documentation that differs from your preference and follows the
  project's own.

## What a fix looks like

Say which reader is left without which piece of knowledge, and write the
missing or corrected text in full, in the place where it belongs and in the
project's own style and vocabulary.
