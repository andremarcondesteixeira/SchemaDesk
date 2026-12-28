# Literate programming, as far as it goes

> The rule, in the repository owner's words: "try to follow literate
> programming, but dont take it as dogma or gospel. when its impossible, its
> fine."

## What the principle asks

Literate programming, as Donald Knuth put it: "Instead of imagining that our
main task is to instruct a computer what to do, let us concentrate rather on
explaining to human beings what we want a computer to do." A file is written
to be read by a person, from top to bottom, as an explanation. It says what
it is about and why first, presents its main idea before the details that
serve it, and carries its reasoning in prose next to the code that the
reasoning is about. The order of the file is the order in which a reader
understands it, wherever the language leaves the order free.

The owner asks for this as a direction, not as a dogma. The project has no
literate programming tool (no WEB, no noweb: nothing tangles or weaves the
files), and much of the order of a file is fixed by the language and the
tools. Where following the principle is impossible, or would make the code
worse, it is fine not to.

Principle 26 (well-documented code) judges whether the documentation is there
and true. This principle judges whether the file reads as an explanation: its
order, and whether its prose carries the reasoning, so that a reader follows
the thought and not only the instructions.

## Report as a violation

- A file whose main idea is buried: the exported function, component or type
  that the file is about comes after the helpers it uses, with nothing in the
  language that forces that order (a function declaration is hoisted; a type
  can be used before it is declared).
- A file whose parts are in an order that serves nothing: related parts apart
  from one another, a detail before what it is a detail of, a sequence of
  steps that does not follow the order in which they happen or are explained.
- A decision of the code whose reasoning is in no prose at all, so that the
  reader must rebuild the thought from the instructions: why the parts are
  split this way, why this step comes before that one, what the code is
  guarding against. Report it here when the file explains its parts one by one
  but never how they make the whole.
- A test file that does not read as a statement of what the unit does: tests
  in no meaningful order, or a setup that hides what each test shows.

## Do not report

- An order the language or the tools impose: the imports at the top, a `const`
  or a class that must be declared before it is used, the order the cascade of
  a stylesheet needs, a configuration file whose schema fixes its shape, a
  file that a tool generates.
- A short file, or a small function, whose names already tell the whole
  thought. Prose that would only repeat the code is worse than none.
- The absence of a literate programming tool, of a woven document, or of a
  chapter-like structure: the principle is a direction for ordinary source
  files.
- What principle 26 judges: a missing or untrue comment or README, a comment
  that repeats the code.
- Anything where following the principle would conflict with another
  principle of the Quality Check: report the conflict, under both, only when
  the gain for the reader is clear.

When a case is doubtful, say why, and report it as `unsure`. This principle is
not a dogma: a finding under it says what the reader gains, not only which rule
of literate programming is not followed.

## What a fix looks like

Say which reader loses the thread, and where. Propose the new order of the
file, or the prose to add, written in full, in the place where the reasoning
belongs, in the project's own style and vocabulary. Name what the language
allows, so that the fix does not break the code (a `const` arrow function
cannot be moved below its use; a function declaration can).
