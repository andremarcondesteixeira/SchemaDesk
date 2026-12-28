---
name: quality-check
description: Quality Check. Reviews code against the repository owner's design principles, with eight independent reviewers that verify up to five principles each, and reports every violation without changing any code. Use it when the user asks for a quality check, and when a task is finished, on the commits made since the last Quality Check.
---

# Quality Check

The Quality Check holds code to the principles of the repository's owner,
listed in the table of Step 2.
The principles are shared among eight reviewers, at most five each. Each reviewer
looks for violations of its own principles, judges each of them separately, and
looks for nothing else. You are the coordinator: you decide
what is reviewed, start the reviewers, check what they send back, and report to
the user.

The Quality Check reports. It never changes code.

This file is written for any AI coding agent. Where it says "reviewer", use
whatever your tool offers for delegated work (a subagent, a task, a separate
agent). [If your tool offers none](#if-your-tool-cannot-start-reviewers), you
play each reviewer yourself, one at a time.

## When to run it

1. **When the user asks for it**, in any wording: "quality check", "run the
   Quality Check", "check the quality of this".
2. **When you finish a task**, on every commit made since the last Quality
   Check. The owner's rule: "Instead of running the quality check after every
   commit, run the quality check after finishing a task instead." This is the
   one place where the rule is written in full. A task is the piece of work the
   user asked for;
   in work that follows the skill `ai-agents-development-methodology`, it is a
   top-level task of the task board, with every task nested in it. Make the
   last commit of the task first, then run the Quality Check before you end
   your turn. This holds for every finished task: a small one, one that only
   touches documentation, and one that applies the corrections of an earlier
   Quality Check. The corrections of one Quality Check are checked together,
   once they are all committed. A commit that finishes no task is not checked
   on its own: it is checked with the task it belongs to.

## Step 1: decide what is reviewed

| Situation | What is reviewed | Command that shows it |
| --- | --- | --- |
| A task is finished, in one commit since the last Quality Check | The changes of that commit | `git show HEAD` |
| A task is finished, in several commits since the last Quality Check | The changes of all of them together | `git diff <last checked commit> HEAD` |
| The user named something (a file, a folder, a commit, a range, "everything") | Exactly that | Whatever shows it |
| The user asked and named nothing, and there are uncommitted changes | The uncommitted changes, new files included | `git status` and `git diff HEAD` |
| The user asked and named nothing, and the working tree is clean | The last commit | `git show HEAD` |

A reviewer judges the code that is under review. It reads as much of the rest
of the repository as it needs to judge well, but a problem in code that the
change did not touch is reported only when the change relies on it, repeats it
or makes it worse. When what is reviewed is "everything", all code is under
review.

## Step 2: start eight reviewers, with up to five principles each

The principles are listed in this table, which is the one place that says
how many there are. Each brief is a file in the `principles` folder next to
this file.

| # | Principle | Brief |
| --- | --- | --- |
| 1 | Make Invalid States Unrepresentable | [make-invalid-states-unrepresentable.md](principles/make-invalid-states-unrepresentable.md) |
| 2 | Immutability by default | [immutability-by-default.md](principles/immutability-by-default.md) |
| 3 | S from SOLID: Single Responsibility | [solid-single-responsibility.md](principles/solid-single-responsibility.md) |
| 4 | O from SOLID: Open/Closed | [solid-open-closed.md](principles/solid-open-closed.md) |
| 5 | L from SOLID: Liskov Substitution | [solid-liskov-substitution.md](principles/solid-liskov-substitution.md) |
| 6 | I from SOLID: Interface Segregation | [solid-interface-segregation.md](principles/solid-interface-segregation.md) |
| 7 | D from SOLID: Dependency Inversion | [solid-dependency-inversion.md](principles/solid-dependency-inversion.md) |
| 8 | Parse, don't validate | [parse-dont-validate.md](principles/parse-dont-validate.md) |
| 9 | Tell, don't ask | [tell-dont-ask.md](principles/tell-dont-ask.md) |
| 10 | KISS: Keep It Simple, Stupid | [keep-it-simple.md](principles/keep-it-simple.md) |
| 11 | YAGNI: You Ain't Gonna Need It | [you-aint-gonna-need-it.md](principles/you-aint-gonna-need-it.md) |
| 12 | CQS: Command/Query Separation | [command-query-separation.md](principles/command-query-separation.md) |
| 13 | Law of Demeter | [law-of-demeter.md](principles/law-of-demeter.md) |
| 14 | DRY: Don't Repeat Yourself | [dont-repeat-yourself.md](principles/dont-repeat-yourself.md) |
| 15 | WET: Write Everything Twice | [write-everything-twice.md](principles/write-everything-twice.md) |
| 16 | No primitive obsession, ever | [no-primitive-obsession.md](principles/no-primitive-obsession.md) |
| 17 | Errors carry all the context needed and explain themselves | [errors-carry-full-context.md](principles/errors-carry-full-context.md) |
| 18 | Postel's Law, only at the outermost boundaries | [postels-law-at-outermost-boundaries.md](principles/postels-law-at-outermost-boundaries.md) |
| 19 | Explicitness over convenience | [explicitness-over-convenience.md](principles/explicitness-over-convenience.md) |
| 20 | User experience over developer convenience | [user-experience-over-developer-convenience.md](principles/user-experience-over-developer-convenience.md) |
| 21 | Performance over developer convenience | [performance-over-developer-convenience.md](principles/performance-over-developer-convenience.md) |
| 22 | Correctness over developer convenience | [correctness-over-developer-convenience.md](principles/correctness-over-developer-convenience.md) |
| 23 | Security over developer convenience | [security-over-developer-convenience.md](principles/security-over-developer-convenience.md) |
| 24 | Ubiquitous Language | [ubiquitous-language.md](principles/ubiquitous-language.md) |
| 25 | Good names for every code artifact | [good-names.md](principles/good-names.md) |
| 26 | Code is always well documented | [well-documented-code.md](principles/well-documented-code.md) |
| 27 | Code is always covered by automated tests, 100% | [automated-test-coverage.md](principles/automated-test-coverage.md) |
| 28 | Types of the Schema layer and of the Data layer are never mixed | [separate-schema-and-data-layer-types.md](principles/separate-schema-and-data-layer-types.md) |
| 29 | CSS uses the most modern approach that the latest Chrome, Edge and Firefox support | [modern-css.md](principles/modern-css.md) |
| 30 | The architectural layers follow Inversion of Control, strictly | [layers-follow-inversion-of-control.md](principles/layers-follow-inversion-of-control.md) |
| 31 | Literate programming, as far as it goes | [literate-programming.md](principles/literate-programming.md) |
| 32 | No useless tests, ever | [no-useless-tests.md](principles/no-useless-tests.md) |
| 33 | Functional Core, Imperative Shell | [functional-core-imperative-shell.md](principles/functional-core-imperative-shell.md) |
| 34 | A rich domain, after DDD: aggregates own their rules | [rich-domain-after-ddd.md](principles/rich-domain-after-ddd.md) |
| 35 | Clean Architecture | [clean-architecture.md](principles/clean-architecture.md) |
| 36 | Errors and absent values are Result and Option, as in Rust | [result-and-option.md](principles/result-and-option.md) |

The principles go to the reviewers in the order of the table, five at a time:

| Reviewer | Principles |
| --- | --- |
| A | 1 to 5 |
| B | 6 to 10 |
| C | 11 to 15 |
| D | 16 to 20 |
| E | 21 to 25 |
| F | 26 to 30 |
| G | 31 to 35 |
| H | 36 |

Rules for starting them:

- **Every principle of the table, every time.** Do not leave a principle out because the
  change looks unrelated to it, because the change is small, or to save time or
  cost. A reviewer that finds nothing a principle can judge answers NOT
  APPLICABLE for that principle, and that answer is the reviewer's to give, not
  yours.
- **At most five principles for each reviewer, in the groups above.** One
  reviewer for each principle is too slow. More than five is too many: a
  reviewer that watches for many things at once sees each of them less well.
  Do not regroup the principles, so that every Quality Check splits them the
  same way.
- **Together.** Start all eight at once if your tool allows that many, and
  otherwise in the largest groups it allows. They do not depend on one another.
- **Independent.** A reviewer starts with no knowledge of your conversation. It
  knows only what its message tells it, so the message must be complete. Do not
  tell a reviewer what you expect it to find, and do not show one reviewer the
  findings of another.
- **Read-only.** No reviewer changes, creates or deletes a file, and none makes
  a commit. Only reviewer F, which has principle 27, runs the automated tests.
  If every reviewer ran them, the test runs would compete for the same machine
  and for the same files.
- **In Claude Code, as the `quality-check-reviewer` agent.** It is defined in
  `.claude/agents/quality-check-reviewer.md`, runs on a cheaper model than the
  coordinator, and has no tool that edits files. In any other tool, use
  whatever it offers for delegated work.

### The message for a reviewer

Send each reviewer this message, with the five placeholders filled in. Give
paths in full, from the root of the file system, so that a reviewer started in
another directory still finds them.

```text
You are one reviewer in a Quality Check of this repository. You verify these
principles, and only these:

    <NUMBER AND NAME OF EACH PRINCIPLE OF THE GROUP, AS IN THE TABLE, ONE PER LINE>

Other reviewers verify the other principles of the Quality Check. Leave every
other concern to them, including problems you happen to notice: report only
violations of your own principles.

Repository: <FULL PATH OF THE REPOSITORY ROOT>
What is under review: <ONE SENTENCE SAYING WHAT IS REVIEWED>
Command that shows it: <THE COMMAND FROM STEP 1>
Your briefs, one for each principle, in the same order:
    <FULL PATH OF EACH BRIEF FILE, ONE PER LINE>

How to work:

1. Read your briefs first, each of them in full. Each says what counts as a
   violation of its principle and what does not, and it is the standard you
   apply for that principle.
2. Read the project's own rules: AGENTS.md or CLAUDE.md at the root of the
   repository if they exist, and the README of every folder that holds a file
   under review. They give the conventions and the vocabulary of the project.
3. Run the command that shows what is under review. Then read every file under
   review in full, not only the changed lines, and read whatever else you need
   (callers, types, tests, documentation) to judge it.
4. Judge the code under review against each of your principles in turn, with
   that principle's brief, as if it were your only one. Report a problem in
   code that is not under review only when the code under review relies on it,
   repeats it or makes it worse.
5. Put each finding under the one principle whose brief it breaks. When two of
   your principles pull in opposite directions on the same code, report both
   findings, each under its own principle, and do not choose between them.

Rules:

- Change nothing. Do not edit, create, move or delete any file, and do not make
  a commit. Do not run the project's tests, its build or its linter, unless
  one of your briefs says that you are the reviewer who does.
- Report only what you verified by reading the code. Quote the code.
- Finding nothing is a good result. Do not report a doubtful case to have
  something to report, and do not soften a certain one.

Answer with one section for each of your principles, in the order given above,
each in exactly this form:

PRINCIPLE: <name of the principle>
VERDICT: PASS | VIOLATIONS | NOT APPLICABLE
SUMMARY: <one or two sentences: what you examined and what you concluded>

Then, for each violation of that principle, one block:

FINDING <number>
Location: <path from the repository root>:<line number>
Evidence: <the code, quoted>
Violation: <how this breaks the principle, and the concrete consequence here>
Fix: <the concrete change that would satisfy the principle>
Confidence: certain | likely | unsure

Use PASS when you examined code that the principle applies to and found no
violation. Use NOT APPLICABLE only when nothing under review is something the
principle can judge, and say why in the summary.
```

### If your tool cannot start reviewers

Make eight passes yourself, one group of principles at a time, in the order of
the groups. For each pass: read the briefs of that group again, follow "How to
work" from the message above with only those principles in mind, and write down
the answer in the form the message gives before you open the next group's
briefs. Do not combine passes, and do not carry a finding from one pass into
another.

## Step 3: check what the reviewers sent back

A reviewer can be wrong, and you are the one who answers to the user.

1. **Account for every principle of the table.** A reviewer that failed, returned nothing,
   or did not answer in the required form for every principle of its group is
   started once more, with the same message. If it fails again, each principle
   it gave no answer for is reported as NOT CHECKED. A principle is never
   reported as passed because nothing came back for it.
2. **Verify every finding.** Open the location. Confirm that the quoted code is
   there, and that it does what the finding says. Drop a finding that is wrong,
   and keep count of what you dropped and why.
3. **Join findings about the same code.** When several principles, from one
   reviewer or from several, have findings on the same lines, make one entry
   that names all of the principles.
4. **Show conflicts, do not settle them.** Principles can pull in opposite
   directions on the same code (DRY against WET, KISS against a stricter type,
   performance against simplicity). When two findings ask for opposite changes,
   present both, side by side, and leave the choice to the user.

## Step 4: report to the user

Give the report in this order:

1. **What was reviewed**, in one line, with the commit or the files.
2. **The result in numbers**: how many principles passed, how many have
   violations, how many were not applicable, how many were not checked.
3. **The findings**, grouped by file, most serious first. For each one: the
   principle or principles, the location, what is wrong and why it matters, the
   proposed fix, and the confidence. Keep the reviewer's evidence.
4. **The conflicts** between principles, if there are any.
5. **The table of all the principles**, each with its verdict: PASS, VIOLATIONS
   (with the number), NOT APPLICABLE, or NOT CHECKED.
6. **What you dropped**: how many findings did not survive your verification,
   and in a line each, why.

If there are no findings, say so plainly, and still give the table.

Then ask the user which findings to correct. Do not correct anything on your own
initiative: the Quality Check reports, and the user decides.

**The one exception is work that follows the development methodology**: the
skill `ai-agents-development-methodology` says, under "After each finished
task", how the findings become tasks there instead.

In any other work, once the user has chosen which findings to correct, make
the corrections as ordinary work under the project's rules. Once they are all
committed, they get a Quality Check of their own, like every other finished
task.
