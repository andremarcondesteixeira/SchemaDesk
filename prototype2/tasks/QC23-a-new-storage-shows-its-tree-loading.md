---
code: QC23
title: 'Given another storage, a tree view says that its tree is loading until that storage answers'
kind: feature
test-level: unit
status: done
requirements: []
---

# QC23 Given another storage, a tree view says that its tree is loading until that storage answers

## Description

When a tree view is given another storage after its first reading ended, it keeps showing what the earlier storage gave until the new one answers.

## Objective

While the reading from a new storage has not ended, the view says that its tree is loading, whatever the earlier reading ended with.

## Justification

Principle 22 (correctness). Evidence: `const [readingOfTheTree, setReadingOfTheTree] = useState<TheReadingOfATree>({ stage: 'being read' });` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts:30`, which the effect never resets when the operation changes, while its doc says that another operation reads the tree again.

## Context

Found by the Quality Check of 0044901..4863d37 (reviewer E). The application gives one storage for its whole life, so the page does not meet this today; the reading promises to handle it, so it must handle it right.

## Tradeoffs

The state remembers which operation its ending belongs to, and the view shows `being read` for any other: the stage is worked out from the state (A-14) rather than reset by the effect, which would draw the stale ending once before the reset. A unit test of each view shows it.

## Definition of Done

- [x] Each view says that its tree is loading while a new storage has not answered, after an earlier one did.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `src/gui/trees/schema-tree-view.test.tsx`
- Name: `given another storage, after the earlier one answered, the Schema tree is said to be loading until the new one answers`
- File: `src/gui/trees/data-tree-view.test.tsx`
- Name: `given another storage, after the earlier one answered, the Data tree is said to be loading until the new one answers`

## Red

2026-12-28, the Schema tree: `TestingLibraryElementError: Unable to find an element with the text: Loading the schema items…` (the view still said "No schema items yet.").

2026-12-28, the Data tree: `TestingLibraryElementError: Unable to find an element with the text: Loading the data items…` (the view still said "No data items yet.").

## Green

2026-12-28, both tests: passed. Type check, linter and stylelint passed; Vitest suite passed (35 tests), coverage 100%; Playwright suite passed (15 tests).

## Notes

The session that started this task was interrupted after the tests and the fix were written, before either was run. Both tests were then seen red with the fix set aside, and green with it back.
