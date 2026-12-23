# Ubiquitous Language (from Domain-Driven Design)

> The rule, in the repository owner's words: "Ubiquitous Language (from DDD)"

## What the principle asks

The project has one vocabulary for the things it is about, and that vocabulary
is used everywhere and by everyone: in conversation, in the documentation, in
the names in the code, in the tests, in the text the user reads, and in commit
messages. One concept has one word. One word has one meaning. The code speaks
the language of the domain, not a private language of its own.

## How to review

First learn the project's vocabulary. Read what the project offers for that: a
glossary if there is one, the README files, the design and decision documents,
the project rules, and the names already used in the domain part of the code.
Write down the terms that matter for the change before you judge it.

## Report as a violation

- Two words for one concept: the change calls something by a name other than
  the one the project already uses for it, or uses two names for it itself
  ("folder" here and "directory" there, "item" and "node" and "entry").
- One word for two concepts: a term the project already uses with one meaning,
  used with another.
- A technical name where the domain has a word: a thing named after how it is
  stored or built (`data`, `record`, `map`, `list`, `payload`, `handler`) when
  the project has a name for what it is.
- A new concept introduced without a name the domain would recognise, or with a
  name invented in the code that appears nowhere in the project's
  documentation.
- A mismatch between layers: the user is shown one word, the code uses another,
  the tests a third, for the same thing.
- A name in the code that contradicts the documented meaning of the term.
- A rename done in part: the old term left behind in a comment, a test
  description, a file name, a document or a piece of text shown to the user.
- A commit message for the change that uses other words than the code does.

## Do not report

- Names of things that are not domain concepts (a loop variable, a technical
  mechanism such as a cache or a listener), which the "Good names" reviewer
  judges. You judge only whether domain concepts carry the domain's words.
- A term you would have chosen differently. The project's established term is
  right by definition, as long as it is used consistently.

When the project has no stated vocabulary at all (no glossary, no document that
names its concepts), report that once, as a finding of its own, and then judge
the change against the vocabulary that the existing code and documents show in
practice.

## What a fix looks like

Name the concept, the project's term for it and where that term is
established, every place in the change that departs from it, and the rename to
make. For a new concept, propose the term and say where it should be written
down.
