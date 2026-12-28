---
name: ai-agents-development-methodology
description: The development methodology every AI coding agent follows in this repository. Strict TDD - always see a test failing first, and for the correct reason, with no exceptions. Use it whenever you write, change or fix code, tests, styles or configuration that changes what the software does.
---

# AI agents development methodology

The repository's owner set one rule for writing code here:

> Use strict TDD: always see a test failing first, and for the correct reason,
> no exceptions.

This file explains what the rule asks of you, step by step. It is written for
any AI coding agent. Nothing here relaxes the rule. Where a step looks like it
gets in the way, the step wins.

## What the rule covers

The rule covers every change to what the software does:

- application code,
- styles that change what the user sees or can do,
- configuration that changes how the software is built, checked or run (a
  linter rule, a compiler option, a test setting),
- test helpers.

It covers a fix as much as a feature, a one-line change as much as a large
one, and a change made "while you are at it".

It does not cover text that runs nothing: documentation, READMEs, comments,
and specifications. Changing those is not an exception to the rule. The rule
is about behavior, and they have none.

**No exceptions** means you never decide on your own that a change is too
small, too obvious, too urgent, or too hard to test. If you believe a change
cannot be tested, stop and ask the user before writing it. Do not write it
untested and explain afterwards.

## The cycle

Each behavior goes through these four steps, in this order. One behavior is one
thing the software does that a single test can show, for example "a folder
refuses a tree item whose name it already holds". Never write the tests for
several behaviors before the first one passes.

### 1. Red: write one test, and watch it fail for the correct reason

1. Write **one** test for the behavior. The test says what the software must
   do, in the words of the domain (see the Ubiquitous Language principle of
   the Quality Check).
2. Run it, and read the failure. Do not assume what it says.
3. Check that the test **fails for the correct reason**. The correct reason
   is that **the behavior is missing**: an assertion about that behavior did
   not hold, because the code does not do it yet.

These failures are **not** the correct reason, so they do not count as red:

| Failure | Why it does not count | What to do |
| --- | --- | --- |
| The test file does not compile, or an import is not found | It shows that a name is missing, not that the behavior is | Add the smallest stub that compiles (a function that throws `new Error('Not implemented')`, a component that returns `null`), then run the test again |
| A stub throws "Not implemented" | It shows that the stub exists, not what the behavior should give | Have the stub return a wrong but well-typed value, so that the assertion itself fails |
| A typo, a wrong selector, or a wrong path in the test | The test is broken | Fix the test, run it again |
| The test setup crashes: a missing provider, a fixture, an environment | Nothing about the behavior was checked | Fix the setup, run it again |
| A timeout, when the behavior is not about time | The test did not reach its assertion | Find out why, fix it, run it again |
| Another test fails | That one is not the test you wrote | Find out why before you go on |

For a rule enforced by the compiler (a type that refuses an invalid value),
"red" is a `@ts-expect-error` line that the compiler flags as unused, because
the invalid value is still accepted. For a rule enforced by the linter, it is
the linter accepting a file that it must refuse.

### 2. If the new test passes at once, it has not shown anything yet

A test that passes the first time it runs has never been seen failing. It may
be checking nothing. Do one of these, then go on:

- The behavior already exists. Prove that the test can fail: break the
  behavior on purpose in the code (reverse a condition, return early), see
  the test fail for the correct reason, then undo the break and see it pass.
  Say so in your report.
- The test asserts too little. Make the assertion precise, until it fails for
  the correct reason.

### 3. Green: write the least code that makes the test pass

1. Write only the code the failing test asks for. Code that no failing test
   asked for is not written yet; its own test comes first.
2. Run the new test, and then the whole suite of that kind (unit or
   end-to-end). Everything must pass. A test that passed before and fails now
   is a regression: fix it before anything else.

### 4. Refactor: improve the code while every test passes

1. Improve names, remove repetition, apply the design principles of the
   Quality Check.
2. Change no behavior. If you find that a refactoring needs a new behavior,
   stop the refactoring: that behavior starts its own cycle at step 1.
3. Run the tests after each refactoring step. They must stay green.

Then start the next behavior at step 1.

## Fixing a bug

A bug fix starts with a test that **reproduces the bug**: it fails because the
bug is there, and for no other reason. Only then is the code fixed, and the test
must then pass. A fix without a test that was first seen failing is not
finished.

## What to show the user

The user cannot see your test runs unless you report them. For every behavior
you add or change, your report says:

- the name of the test,
- the failure you saw at the red step, quoted in a line or two from the test
  output (the assertion and the values),
- that the test then passed, and that the whole suite passed.

When you have used step 2 (breaking the code on purpose), say so, and say how
you broke it.

Never report a test as having failed or passed when you did not run it.

## How it works with the rest of this repository

- **Coverage of 100%** (principle 27 of the Quality Check) follows from this
  method: no line is written before a failing test asks for it. If the coverage
  report shows a line that no test runs, that line was written outside the
  cycle. Either remove it, or put it back through the cycle: delete it, write
  the test, see it fail, write the line again.
- **The Quality Check** runs after every commit, as `AGENTS.md` says. It does
  not replace this method, and this method does not replace it.
- **Commits.** A commit holds behaviors whose tests pass. Never commit a red
  test, except when the user asks for one explicitly.
