# Rules for AI coding agents in this repository

This file is read by every AI coding agent that works here. Claude Code reads it
through `CLAUDE.md`, which imports it.

## Development methodology: strict ATDD in nested cycles

Every feature starts with an end-to-end acceptance test (Playwright), seen
failing. Then a failing integration test, then a failing unit test, and they
are made green from the innermost out: unit, integration, acceptance. Every
test is seen failing first, for the correct reason, with no exceptions.
Coverage is 100%, always. Each loop of the cycle is a task with a task code,
kept in a file of the task board (`prototype2/tasks/`). The method, step by
step, is a skill:
[.agents/skills/ai-agents-development-methodology/SKILL.md](.agents/skills/ai-agents-development-methodology/SKILL.md).

Read that file in full before you write or change code, tests, styles or
configuration, and follow it. If your tool lists a skill named
`ai-agents-development-methodology`, invoking that skill does the same.

## Quality Check

The Quality Check is a skill. It reviews code against the design principles
of the repository's owner, with six independent reviewers that verify up to
five principles each, and reports every violation without changing any code. Its instructions are in
[.agents/skills/quality-check/SKILL.md](.agents/skills/quality-check/SKILL.md).

Run the Quality Check:

1. **When the user asks for it.**
2. **When you finish a task, on every commit made since the last Quality
   Check.** The owner's rule: "Instead of running the quality check after every
   commit, run the quality check after finishing a task instead." A task is the
   piece of work the user asked for; in work that follows the development
   methodology, it is a top-level task of the task board, with every task
   nested in it. Make the last commit of the task first, then run the Quality
   Check before you end your turn. No finished task is exempt: not a small one,
   not one that only touches documentation, and not one that applies the
   corrections of an earlier Quality Check. The corrections of one Quality
   Check are checked together, once they are all committed.

To run it, read the skill's `SKILL.md` in full and follow it. If your tool lists
a skill named `quality-check`, invoking that skill does the same.

The Quality Check ends with a report and a question to the user about which
findings to correct. Correct nothing it reports until the user has answered.

The one exception is work that follows the development methodology (see the
section above): its skill says, under "After each finished task", how the findings
become tasks instead.
