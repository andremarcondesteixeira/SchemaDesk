# The task board of prototype 2

This folder is the kanban board of prototype 2. Each file is one **task**: a
feature, or a specific change. Each task is one iteration of the nested ATDD
cycle described in the skill
[`ai-agents-development-methodology`](../../.agents/skills/ai-agents-development-methodology/SKILL.md).
Read that skill first.

The tasks are created from [`../SPECIFICATION.md`](../SPECIFICATION.md). The
top-level tasks are the features and changes that the specification asks for.
The nested tasks are created as the cycle goes in: one for each integration
test and each unit test, and one for each smaller feature inside a larger one.

## Task codes

Every task has a **task code** that says where it is nested:

```
T03             a top-level task: the third
T03.02          the second task nested in T03
T03.02.01       the first task nested in T03.02
```

- The findings of a Quality Check are tasks too, in a series of their own:
  each finding is one `QC<nn>` task, numbered on from the last `QC` code, and a
  run with no finding has no task (see "After each finished task" in the skill). They
  are done before the work goes on with the next `T` task. The tasks `QC01` to
  `QC09` were written under an earlier rule, when each run was a task and its
  findings were nested in it (`QC04.03`), and a run with no finding had a task
  of its own (`QC03`, `QC08`); they keep their codes.
- Each part has two digits, so that the files sort in order. A task with more
  than 99 nested tasks should be split.
- A code is given once and never reused or renumbered, even when a task is
  dropped. A dropped task keeps its file, with the status `dropped`.
- The parent of a task is its code without the last part. That is the only
  place the nesting is written: a task file does not list its parent or its
  nested tasks. Listing the files that start with its code shows them.

## File names

One Markdown file per task, all in this folder, with no subfolders:

```
<task code>-<a few words in kebab-case>.md

T03-the-trees-of-both-layers.md
T03.02-arrow-keys-move-through-visible-tree-items.md
T03.02.01-visible-tree-items-from-top-to-bottom.md
```

Keep the words of a file name when the title changes. The code is what
identifies the task.

## What a task file holds

```markdown
---
code: T03.02
title: The arrow keys select the visible tree items one after the other
kind: feature
test-level: integration
status: doing
requirements: [G-34]
---

# T03.02 The arrow keys select the visible tree items one after the other

## Description

What the task is about, in the words of the domain.

## Objective

What is true once the task is done, as the user (or the developer, for a change) can see it.

## Justification

Why the task is worth doing: the requirements of the specification it carries out, and the
reason behind them.

## Context

Where the task sits: the task it is nested in, the tasks it needs done first, the parts of the
code it touches, and anything already decided that it must respect.

## Tradeoffs

The choices the task makes, what each one costs, and what was given up for it.

## Definition of Done

- [ ] Down selects the next visible tree item, and skips what is inside a collapsed folder.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `src/gui/folder-trees/folder-tree-keyboard.integration.test.tsx`
- Name: `Down selects the next visible tree item, skipping what is inside a collapsed folder`

## Red

2026-12-29: `expected "Status" but received "Sales"` (name of the selected tree item after Down)

## Green

2026-12-29: passed. Vitest suite passed, coverage 100%.

## Notes

Anything that the next person to work on this task needs to know.
```

### The front matter

| Field | Values | Meaning |
| --- | --- | --- |
| `code` | `T03.02` | The task code. The same as at the start of the file name. |
| `title` | text | What the task makes true, as a sentence about the software. |
| `kind` | `feature`, `change` | A `feature` changes what the user can see or do. A `change` does not: a linter rule, a build setting, a refactoring. |
| `test-level` | `acceptance`, `integration`, `unit`, `check`, `none` | The level of this task's own test. A top-level `feature` is always `acceptance`. A nested task's level is the same as its parent's or lower. `check` is for a `change` that a tool verifies: the compiler, the linter, or the coverage threshold refusing what it must refuse. `none` is for a task with no test of its own: a pure refactoring, or a change to text that runs nothing (documentation, the task files). |
| `status` | `todo`, `doing`, `done`, `blocked`, `dropped` | The task's column on the board (see below). |
| `requirements` | list of IDs | The requirements of the specification that the task carries out. It is required for a top-level `T` task, and may be left empty for a nested task and for a `QC` task, whose Justification names the principles instead. |
| `blocked-by` | text | Only when `status` is `blocked`: what it waits for, such as an open question of the specification (`OQ-5`) or another task (`T02`). |

### The sections

| Section | When it is written |
| --- | --- |
| **Description** | When the task is created. What the task is about. |
| **Objective** | When the task is created. What is true once it is done, as someone can see it. |
| **Justification** | When the task is created. Why it is worth doing: the requirements it carries out, and why. |
| **Context** | When the task is created. Where it sits: its parent, what it needs first, the code it touches, what is already decided. |
| **Tradeoffs** | When the task is created. The choices it makes and what they cost. When a choice is made later, while the task is worked on, it is added here. |
| **Definition of Done** | When the task is created. A checklist: the observable outcomes of this task, then one line saying that the common items hold (see below). Each item is ticked (`[x]`) once it holds. The task is `done` only when every item is ticked. |
| **Test** | When the test is written: the file, and the test's name exactly as it is in the code. A task with several tests of the same level lists each one, and has a **Red** and a **Green** line for each. |
| **Integration test** | Only in a `feature` task whose integration test was left out. Say why, in one sentence. |
| **Red** | When the test has been run and seen failing for the correct reason: the date, and the failure quoted in a line or two. When code was broken on purpose to see the test fail, say how. |
| **Green** | When the test passes: the date, and the suites that were run then. |
| **Notes** | When there is something to say. Leave the section out otherwise. |

**The six sections from Description to Definition of Done are required** in every task file,
nested tasks included. A task that lacks one is not ready to start.

### The common items of the Definition of Done

Every task has these items, and they are written here only. A task's
Definition of Done lists its own items, and ends with the line:

```markdown
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
```

That line is ticked when all of these hold:

1. **Its own test was seen failing for the correct reason, then passing**, at
   its `test-level`. For a `check` task: the tool was seen accepting what it
   must refuse, then refusing it. A `none` task has no test, and skips this
   item and the red and green of item 5.
2. **Every task nested in it is `done` or `dropped`.**
3. **A top-level `feature` has unit tests**, and integration tests unless one
   of its task files says, under **Integration test**, why one was left out.
4. **Every suite passes, coverage is 100 %, and the type check and the linter
   pass.**
5. **This file records the red and the green, and its status is `done`.**
6. **Committed, with the task code in the commit message.**
7. **A `feature` that changes what the user sees has a snapshot test** of each
   visible state it adds, whose baseline image was looked at, and which was
   seen failing on a style changed on purpose (see "Visual regressions" in the
   skill). A task that changes the look on purpose updates its own baselines
   only.

## The columns of the board

| Status | Meaning | It moves on when |
| --- | --- | --- |
| `todo` | Created, not started. | Its test is written and seen red: `doing`. |
| `doing` | Its test is red, and the work on it, or on a task nested in it, is going on. | Every item of its Definition of Done is ticked, and every nested task is `done` or `dropped`: `done`. |
| `done` | Finished. | It does not move. A later change to the behavior is a new task. |
| `blocked` | It cannot go on until something else happens, which `blocked-by` names. | The block is gone: back to `todo` or `doing`. |
| `dropped` | Not to be done after all. Say why in **Notes**. | It does not move. |

The open loops of the nested cycle are the `doing` tasks. At any moment the
board shows which task is being worked on and every loop around it. Work that
was interrupted resumes from here.

To see a column, search the front matter of the task files, for example (the
README is left out because its template holds a front matter too):

```
grep -l --exclude=README.md "^status: doing" prototype2/tasks/*.md
```
