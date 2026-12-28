---
name: ai-agents-development-methodology
description: The development methodology every AI coding agent follows in this repository. Strict ATDD in nested cycles. Every feature starts with a failing end-to-end acceptance test (Playwright), then failing integration and unit tests, made green from the innermost out. Every test is seen failing first, for the correct reason. Each cycle is a task with a task code, kept in a file of the task board. Coverage is 100%, always. Use it whenever you write, change or fix code, tests, styles or configuration that changes what the software does.
---

# AI agents development methodology

The repository's owner set these rules for writing code here:

> Use a strict ATDD nested cycle: Start every feature with an Acceptance Test
> (end-to-end, with Playwright). It starts red, then you write a new failing
> integration test, then a new failing unit test, then you start by making
> green the unit test, then the integration test, then the acceptance e2e test.
> You can use as many nested loops as you like, but you need to keep track of
> them by their "task-code" in a file.
>
> If using an integration test is a dogmatic, bureaucratic step just for the
> sake of it, use your best judgement, but all features must always start with
> acceptance e2e tests and there must be unit tests. 100% code coverage
> required always.
>
> Each iteration will be a task, kept in a file. Each task is a feature or a
> specific change. Tasks can be nested at any arbitrary level as needed.

And, from before:

> Always see a test failing first, and for the correct reason, no exceptions.

This file explains what these rules ask of you, step by step. It is written for
any AI coding agent. Nothing here relaxes the rules. Where a step looks like it
gets in the way, the step wins.

## What the rules cover

They cover every change to what the software does:

- application code,
- styles that change what the user sees or can do,
- configuration that changes how the software is built, checked or run (a
  linter rule, a compiler option, a test setting),
- test helpers.

They cover a fix as much as a feature, a one-line change as much as a large
one, and a change made "while you are at it".

They do not cover text that runs nothing: documentation, READMEs, comments,
specifications, and the task files themselves. Changing those is not an
exception to the rules. The rules are about behavior, and these texts have
none.

**No exceptions** means you never decide on your own that a change is too
small, too obvious, too urgent, or too hard to test. If you believe a change
cannot be tested, stop and ask the user before writing it. Do not write it
untested and explain afterwards.

## The three levels of test

| Level | What it shows | How, in prototype 2 |
| --- | --- | --- |
| **Acceptance** | That the user can do the thing, in a real browser, through the page alone: what they see, click and type. | Playwright, in `prototype2/tests/`. Through visible text, labels and the native roles of elements (a button, a text box). Never through CSS classes, test ids or the application's internals. |
| **Integration** | That several parts work together: components with the GUI state, the reducers and the core, or the GUI with a storage. | Vitest and React Testing Library, on jsdom, next to the code (`*.integration.test.ts[x]`). |
| **Unit** | That one part does its job alone: a core function, a reducer case, a selector, one component. | Vitest, next to the code (`*.test.ts[x]`). Components through React Testing Library. |

### Acceptance tests are for what the user perceives, and nothing else

The owner's rule:

> Dont write acceptance tests for technical implementation details, like
> wheter the app uses css layers. Only write acceptance tests for user
> perceived behavior.

An acceptance test says what the user sees, does and gets: the panels side by
side, the navigation panel's width, a folder that opens, the words of an error,
the font the text is drawn in. Ask of each one: **would the user notice if
this broke?** If not, it is not an acceptance test, however real the browser
it runs in.

So no acceptance test checks how the page is built: how the stylesheets are
organized (cascade layers, tokens, `!important`), which policy headers or meta
elements the page has, where a file is loaded from, which element or library
draws a part of the page, or what the page reads from `document.styleSheets`,
`document.fonts` or the requests it makes. Such a rule of the code is a change
that is not a feature (see "A change that is not a feature" below): it is
enforced by the compiler or the linter when one of them can, or else held by
the review of the Quality Check, never by an acceptance test.

## Visual regressions: snapshot tests

The owner's rule:

> Make snapshot tests to detect visual regressions.

The acceptance tests show that the user can do a thing, through roles and
names; they do not see that a colour changed, that a border went missing or
that a panel moved by a few pixels. A **snapshot test** does: it takes a
screenshot of the page, or of one part of it, and compares it pixel by pixel
with a baseline image committed with the code. In prototype 2 it is
Playwright's `toHaveScreenshot`, in the acceptance tests of `prototype2/tests/`.

- **Every feature that changes what the user sees has a snapshot test**: the
  page grid, a component, and each visible state (selected, preview, focus
  ring, drop target, a refused drop, an error). One snapshot for each state the
  feature adds, not one for each step of its acceptance test.
- **It comes after the acceptance test is green**, and does not replace it.
  Before the feature exists there is nothing to compare, and the first run of a
  snapshot test only writes its baseline. So, once the feature is green:
  1. Write the snapshot test, and run it once to write the baseline.
  2. **Look at the baseline image yourself** (open the PNG), and check that it
     shows what the specification asks. A baseline is a claim that this look
     is right; nobody else checks it.
  3. **See it fail for the correct reason**: change a style on purpose (a
     colour, a width, a border), run the test, and see the comparison fail on
     the part you changed. Undo the change and see it pass. Write in the task
     file what you changed.
- **A baseline changes only when the look is meant to change.** The task that
  changes the look says so in its Objective, updates the baselines of its own
  tests only (`--update-snapshots` with the test's name), looks at each new
  image, and commits them with the code. A snapshot that fails in a change that
  did not mean to change the look is a regression: fix the code, never the
  image.
- **A snapshot must be stable**, or it fails for no reason: a fixed window
  size, the fonts served by the page itself, animations and the text caret
  turned off (Playwright does this for `toHaveScreenshot`), and anything that
  varies from run to run (a time, a random value) masked. Baselines belong to
  one browser and one operating system, and Playwright names them so; they
  are made on the owner's machine.

## The nested cycle

```
  Acceptance test        RED ───────────────────────────────────────────────── GREEN
    Integration test        RED ─────────────────────────────────── GREEN
      Unit test                RED ─── GREEN
      Unit test                            RED ─── GREEN
    Integration test                                        ...
```

Each test is written and seen failing before the test inside it is written.
The tests are made green from the innermost out: the unit tests first, then
the integration test around them, then the acceptance test around everything.

### 1. Start the feature with an acceptance test, and see it fail

1. Create the feature's task (see "The task board" below) and set its status
   to `doing`.
2. Write **one** acceptance test, in Playwright, that says what the user can
   do once the feature exists. Use the words of the domain (the Ubiquitous
   Language principle of the Quality Check).
3. Run it, and read the failure. Check that it fails **for the correct
   reason** (see below). Write the failure into the task file.

**Every feature starts this way, with no exception.** A feature is a task that
changes what the user can see or do.

### 2. Go one level in: an integration test, and see it fail

1. Create a nested task for it.
2. Write **one** integration test for one part of what the acceptance test
   needs. See it fail for the correct reason, and write the failure into the
   task file.

**When an integration test may be left out.** The owner allows it when it
would be "a dogmatic, bureaucratic step just for the sake of it". That is the
case when it would only check what the acceptance test already checks, or
what a unit test checks alone, with nothing in between to bring together.
An example is a component that only displays a value from the state. Then:

- go straight from the acceptance test to the unit tests;
- write in the task file, under "Integration test", in one sentence, why it was
  left out.

Leaving it out is a judgement you make each time, not a habit. When several
parts are brought together (a component, its reducer and the core; the GUI and
a storage), write the integration test.

### 3. Go one level further in: a unit test, and see it fail

1. Create a nested task for it.
2. Write **one** unit test for one behavior of one part. See it fail for the
   correct reason, and write the failure into the task file.

**There must be unit tests.** Every feature has at least one, whatever the
other levels are.

### 4. Green, from the innermost out

1. **Unit test.** Write the least code that makes it pass. Run it, then the
   whole Vitest suite: everything must pass. Refactor while it stays green.
   Set the unit task to `done`.
2. If the integration test needs more behavior, go back to step 3 with the
   next unit test. When it passes, refactor while it stays green, and set the
   integration task to `done`.
3. If the acceptance test needs more, go back to step 2 (or 3). When it passes,
   run every suite (Vitest with coverage, then Playwright). Refactor while it
   stays green. Set the feature's task to `done`.

**Write only the code a failing test asks for.** Code that no failing test
asked for is not written yet. Its own test comes first, inside its own task.

**Refactoring changes no behavior.** If a refactoring needs a new behavior,
stop the refactoring. That behavior starts its own nested cycle.

**Nest as deep as you need.** A feature may hold smaller features, each with
its own acceptance test. An integration test may need several unit tests, and
a unit may need a smaller unit first. Each of these loops is a task, and its
code says where it sits.

### A change that is not a feature

Some tasks change nothing the user can see or do: a linter rule that refuses a
forbidden import, a build setting, a refactoring, the way the stylesheets are
organized. Such a task has no
acceptance test, because there is nothing for the user to accept. It still
follows the cycle:

- a check that the change makes true is seen failing first (the linter
  accepting the file it must refuse, the compiler accepting what it must
  refuse);
- a pure refactoring adds no test. Every suite is green before it and after it,
  and coverage stays at 100%.

When you are unsure whether a task is a feature, ask whether the user would
notice if it broke. If they would, it is one: start it with an acceptance
test.

## The correct reason for a failure

A test is red for the correct reason when it runs and **an assertion about the
missing behavior** does not hold, because the code does not do it yet.

These failures are **not** the correct reason, so they do not count as red:

| Failure | Why it does not count | What to do |
| --- | --- | --- |
| The test file does not compile, or an import is not found | It shows that a name is missing, not that the behavior is | Add the smallest stub that compiles (a function that returns a wrong but well-typed value, a component that returns `null`), then run the test again |
| A stub throws "Not implemented" | It shows that the stub exists, not what the behavior should give | Have the stub return a wrong but well-typed value, so that the assertion itself fails |
| A typo, a wrong selector, or a wrong path in the test | The test is broken | Fix the test, run it again |
| The test setup crashes: the dev server does not start, a missing provider, a fixture | Nothing about the behavior was checked | Fix the setup, run it again |
| A timeout before the test reaches what it checks | The test did not reach its assertion | Find out why, fix it, run it again |
| Another test fails | That one is not the test you wrote | Find out why before you go on |
| A snapshot test has no baseline yet, so Playwright writes one and fails | Nothing was compared | Look at the baseline, then change a style on purpose to see the comparison fail (see "Visual regressions") |

In Playwright, an assertion waits for the page and then fails with a timeout.
That is the correct reason when the assertion waited for the very thing the
feature adds, for example `expect(getByRole('button', { name: '+ Folder' })).toBeVisible()`
on a page that does not have the button yet. It is not the correct reason when
the test timed out earlier, on the way there.

For a rule enforced by the compiler (a type that refuses an invalid value),
"red" is a `@ts-expect-error` line that the compiler flags as unused, because
the invalid value is still accepted. For a rule enforced by the linter, it is
the linter accepting a file that it must refuse.

### A test that passes at once has not shown anything yet

A test that passes the first time it runs has never been seen failing. It may
be checking nothing. Do one of these, then go on:

- The behavior already exists. Prove that the test can fail: break the
  behavior on purpose in the code (reverse a condition, return early), see the
  test fail for the correct reason, then undo the break and see it pass.
  Write in the task file how you broke it.
- The test asserts too little. Make the assertion precise, until it fails for
  the correct reason.

## Coverage: 100%, always

The Vitest suite (unit and integration tests) covers 100% of statements,
branches, functions and lines, and the run fails below that. Lines that only
the acceptance tests run do not count toward it. No file is left out of the
measurement.

No commit and no `done` task leaves coverage below 100%. A line that no test
runs was written outside the cycle. Either remove it, or put it back through
the cycle: delete it, write the test, see it fail, write the line again.

## How the code is written: literate programming, as far as it goes

The owner's rule:

> try to follow literate programming, but dont take it as dogma or gospel.
> when its impossible, its fine.

Write each file to be read by a person, from top to bottom, as an
explanation of what the computer is asked to do and why. That holds for code
and tests alike, and in every step of the cycle, the refactoring included:

- **Start with the idea.** The file opens with prose that says what it is about
  and why. Then comes its main part (the exported function, component or type
  the file is about), and after it the details that serve it, wherever the
  language allows that order: a function declaration can be used before it is
  written; a `const` cannot.
- **Keep the reasoning next to the code it is about.** The prose says how the
  parts make the whole, why they are split this way, and what the code guards
  against, so that the reader follows the thought and does not rebuild it from
  the instructions. Prose that would only repeat the code is left out.
- **Order a test file as a statement of what the unit does**, the main case
  first, then the cases that refine it.

It is a direction, not a dogma. Where the language or a tool fixes the order
(the imports at the top, a declaration needed before its use, the cascade of a
stylesheet, the schema of a configuration file), or where following it would
make the code worse, do what the code needs and go on. The Quality Check holds
the code to it as principle 31, with the same allowance.

## How the code is built: Functional Core, Imperative Shell, with DDD and Clean Architecture

The owner's rules:

> the architecture is Functional Core, Imperative Shell, using DDD principles
> and Clean Architecture principles

> I dont want an anemic domain/core

> I want you using a Result monad and an Option monad instead, similar to Rust

> do not crash the application. Use a global error handler for unexpected
> errors and warn the user.

What they ask of the code, in every step of the cycle. In prototype 2 the
specification says it in full, in section 5 (A-7 to A-9, A-15 to A-18, A-20 to
A-23), with the words it uses:

- **A functional core, pure.** The domain is values in, values out: no promise,
  no input or output, no clock, no random value, no mutation, no `throw`. Its
  unit tests give it values and check the values it gives back, with no fake.
- **A domain that is not anemic.** Each aggregate (in prototype 2, each tree)
  owns its rules: its type and every function that changes it are in one module,
  and the type is opaque, so that nothing outside the module can make one or
  change one. A rule is never written outside its aggregate: not in the shell,
  not in the GUI, not in storage. Entities are known by their id; value objects
  are immutable, and made only by the function that checks them. A change of an
  aggregate gives the new aggregate and a domain event that says what changed.
- **A thin imperative shell, with no rule.** For each thing the user can do, one
  function of the shell asks the aggregate to decide, has the domain event
  stored, and keeps the new aggregate. Its only branches are on `Ok` and `Err`.
  It is tested with a fake repository.
- **Clean Architecture.** The dependencies point inwards. The GUI is humble: it
  shows and forwards, and every decision is the core's. Only the core's types
  cross a boundary. The names of folders and files say what the application is
  about, not which framework or pattern it uses.
- **Errors are values, as in Rust.** A failure that can be expected (a rule that
  refuses, a reading or a storing that went wrong) is an `Err` of a `Result`,
  and a promise always resolves, to `Ok` or to `Err`. A value that may be absent
  is an `Option`, never `undefined` or `null`, except where React or the browser
  hand those to us or require them, and there they are turned into an `Option`
  or out of one. Only the outermost edge catches what can throw, and turns it
  into an `Err`.
- **An unexpected error does not stop the application.** A bug is the only
  thing that throws. A global error handler takes it, writes it to the console,
  warns the user, and the application keeps running.

When a test of the cycle asks for code that would break one of these (a rule
in the shell, a `throw` for a refusal, an `undefined` for "no value"), the code
is written the way these rules say, and the test is written for that code. The
Quality Check holds the code to them as principles 33 to 36.

## Fixing a bug

A bug fix is a task like any other. It starts with a test that **reproduces
the bug**, at the highest level where the user meets it. That is an acceptance
test when the user can see the bug. The test fails because the bug is there,
and for no other reason. The nested cycle then goes inward to the unit that is
wrong, and back out.

## The task board

Each iteration of the cycle is a **task**, kept in a file. The files of a
project's tasks are its **task board**. For prototype 2 it is
`prototype2/tasks/`, and the format of its files is in
[`prototype2/tasks/README.md`](../../../prototype2/tasks/README.md). Read that
README before you create or change a task.

- **Every task file has six sections, all filled in:** Description, Objective,
  Justification, Context, Tradeoffs, and Definition of Done. What each one
  holds is in the README. A task without all six is not ready to start: write
  the missing sections first. That holds for a nested task created in the
  middle of a cycle too.
- **A task is done when its Definition of Done holds**, every item of it,
  checked one by one. The items that every task has are written once, in the
  README's "The common items of the Definition of Done"; a task's own
  Definition of Done refers to them in one line.
- **A task is a feature or a specific change.** Each test written in the cycle
  belongs to exactly one task: an acceptance test to a feature's task, an
  integration test or a unit test to a task nested inside it.
- **Every task has a task code** that says where it is nested (`T03`, `T03.02`,
  `T03.02.01`). Refer to a task by its code, in the task files, in your reports
  and in commit messages.
- **A task code is never written in a code comment.** The owner's rule:

  > Task codes should NEVER be mentioned in code comments.

  That holds for every file that is code: source, tests, stylesheets,
  configuration, the page itself. The task board is a record of how the code
  was built; the code says what it is and why, and must read without the board
  open. So a comment says the reason in its own words ("the handle gets its
  resize cursor once it can be dragged"), not "comes with T10.02". To trace a
  line back to its task, the commit message names the task. A requirement code
  of the specification (`G-1`, `T-4`) is not a task code, and a comment may
  give one, since the specification describes the software and not the work.
- **The tasks are created from the specification** (`prototype2/SPECIFICATION.md`).
  Each top-level task names the requirements it carries out (`G-22`, `D-12`).
  Nested tasks are created as the cycle goes in.
- **The board is kept true at all times.** When you write a test and see it
  red, the task is `doing`. When its test is green and its nested tasks are
  `done`, it is `done`. The open loops of the nested cycle are always readable
  from the board: the task being worked on, and every `doing` task around it.
  After an interruption, the work resumes from the board, not from memory.
- **The red and the green are written into the task file**: the failure quoted
  in a line or two (the assertion and the values), then that the test passed,
  with the suites that were run.

## What to show the user

The user cannot see your test runs unless you report them. For every task you
finish, your report says:

- its task code and title;
- the name of each test, the failure you saw at the red step (quoted in a line
  or two), and that it then passed;
- for an integration test left out, why;
- that every suite passed, and that coverage is 100%.

When you broke code on purpose to see a test fail, say so, and say how.

Never report a test as having failed or passed when you did not run it.

## How it works with the rest of this repository

- **The Quality Check** runs when a task is finished, as `AGENTS.md` says. It
  does not replace this method, and this method does not replace it.

## Commits

The owner's rule:

> Make regular commits. Each atomic change or new feature or fix or anything
> that belongs to the same work is committed together regularly. Avoid large
> commits.

- **Commit often, as soon as one piece of work is finished.** A piece of work
  is one task, or a few small tasks that make sense only together: a feature,
  a fix, one change to the tools, a refactoring. Do not wait for a top-level
  task to be finished before committing its nested tasks.
- **One commit holds one piece of work, and the whole of it.** It holds
  the code, its tests, its documentation and its task files. It holds nothing
  of another piece of work. If you notice something else on the way, it gets
  its own commit, before or after.
- **Avoid large commits.** A commit that is hard to describe in one sentence
  holds more than one piece of work: split it.
- **Every commit is green.** Every test passes, coverage is 100%, and the type
  check and the linter pass. Never commit a red test, unless the user asks for
  one explicitly. So a commit is made at the end of a cycle, when the test
  that was red has turned green, not in the middle of one.
- **The message names the tasks by their codes** (`T04.02.01`), and says in
  its first line what the commit makes true.

## After each finished task: the Quality Check, and its findings as tasks

The owner's rules:

> After each commit, run the quality check skill and take note of the findings
> as new tasks.

and, later, in place of its first part:

> Instead of running the quality check after every commit, run the quality
> check after finishing a task instead.

1. **Run the Quality Check when a task is finished**, as the skill
   `quality-check` says under "When to run it": which task that is here, and
   which commits it covers, are written there.
2. **Each finding becomes a task on the board, and only a finding does.** The
   owner's rule:

   > Stop creating quality checks tasks for when the quality check finds no
   > violations. The tasks should be for each violation found only.

   - A run of the Quality Check has no task of its own: the board holds the
     findings, not the runs. A run with no finding leaves no trace on the
     board; it is told to the owner in the report of the turn.
   - Each finding is a task of its own, `QC<nn>`, numbered on from the last
     `QC` code given, in the order the findings are recorded. Its title says
     what will be true once the finding is corrected.
   - A finding task has the six sections like any other task. The
     Justification names the principle or principles and quotes the evidence.
     The Context names the commit that was checked and gives the location. The
     Tradeoffs give the proposed fix and what it costs.
   - Its kind is `change` when no behavior changes (most findings). Its test
     level is the level of the test that shows the fix, and `none` for a pure
     refactoring or a correction of text that runs nothing. It is `feature` when the
     finding is a bug the user can meet. Then it starts with a test that
     reproduces the bug, as any fix does.
3. **The finding tasks are done next**, before the work goes on with the next
   task of the specification, and each goes through the cycle like any other
   task. Their commits get a Quality Check of their own, as "When to run it"
   says.
4. **What is the owner's to decide stays the owner's.** Two kinds of finding
   become `blocked` tasks, with `blocked-by: the owner's decision`, and are put
   to the owner:
   - a conflict between principles (the Quality Check shows both sides, and
     the owner chooses);
   - a finding whose fix would change a requirement of the specification.

   Every other finding is corrected without asking: recording the findings as
   tasks replaces the question that ends the Quality Check.
