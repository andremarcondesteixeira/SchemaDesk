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

## What it is for

One or two sentences: what this task makes true, in the words of the domain.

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
| `test-level` | `acceptance`, `integration`, `unit`, `check`, `none` | The level of this task's own test. A top-level `feature` is always `acceptance`. A nested task's level is the same as its parent's or lower. `check` is for a `change` that a tool verifies: the compiler, the linter, or the coverage threshold refusing what it must refuse. `none` is only for a pure refactoring. |
| `status` | `todo`, `doing`, `done`, `blocked`, `dropped` | The task's column on the board (see below). |
| `requirements` | list of IDs | The requirements of the specification that the task carries out. It is required for a top-level task, and may be left empty for a nested task. |
| `blocked-by` | text | Only when `status` is `blocked`: what it waits for, such as an open question of the specification (`OQ-5`) or another task (`T02`). |

### The sections

| Section | When it is written |
| --- | --- |
| **What it is for** | When the task is created. |
| **Test** | When the test is written: the file, and the test's name exactly as it is in the code. A task with several tests of the same level lists each one, and has a **Red** and a **Green** line for each. |
| **Integration test** | Only in a `feature` task whose integration test was left out. Say why, in one sentence. |
| **Red** | When the test has been run and seen failing for the correct reason: the date, and the failure quoted in a line or two. When code was broken on purpose to see the test fail, say how. |
| **Green** | When the test passes: the date, and the suites that were run then. |
| **Notes** | When there is something to say. Leave the section out otherwise. |

## The columns of the board

| Status | Meaning | It moves on when |
| --- | --- | --- |
| `todo` | Created, not started. | Its test is written and seen red: `doing`. |
| `doing` | Its test is red, and the work on it, or on a task nested in it, is going on. | Its test is green, every nested task is `done` or `dropped`, and coverage is 100%: `done`. |
| `done` | Finished. | It does not move. A later change to the behavior is a new task. |
| `blocked` | It cannot go on until something else happens, which `blocked-by` names. | The block is gone: back to `todo` or `doing`. |
| `dropped` | Not to be done after all. Say why in **Notes**. | It does not move. |

The open loops of the nested cycle are the `doing` tasks. At any moment the
board shows which task is being worked on and every loop around it. Work that
was interrupted resumes from here.

To see a column, search the front matter, for example:

```
grep -l "^status: doing" prototype2/tasks/T*.md
```
