---
code: QC24
title: 'How a reading of a tree is shown is written once, for both trees'
kind: change
test-level: none
status: done
requirements: []
---

# QC24 How a reading of a tree is shown is written once, for both trees

## Description

Both tree views map each stage of the reading to the same message, in the same element, with the same rule for the reason storage gave; only the words differ.

## Objective

One component shows a tree read from storage: it reads the tree and shows the stage of the reading, in the words of the tree it is given. Each tree view gives only its own words and its own storage.

## Justification

Principle 15 (WET): a responsibility is never written twice. Evidence: the same `switch (readingOfThe…Tree.stage)` with its three cases, and `reasonStorageGave === undefined ? … : …`, in `prototype2/src/gui/trees/schema-tree-view.tsx:17` and `data-tree-view.tsx:17`; a change such as showing the reason on a line of its own would be made in both.

## Context

Found by the Quality Check of 0044901..4863d37 (reviewer C). Done with QC25, whose fix is part of the same change.

## Tradeoffs

The words of a tree are a record of its own, given as data, never a layer (D-2): the component knows no layer. A refactoring: the tests of each view stay, and cover every stage through the component.

## Definition of Done

- [x] One component holds the stages and their messages; each view gives its words and its storage.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: a pure refactoring, done with QC24 and QC25 together, after QC26 had moved the views from storage to the core. `src/gui/trees/tree-view.tsx` holds the view of a tree: the stages, their messages, and the reading, which was `the-reading-of-a-tree.ts`. Each layer's view gives its operation and a `TheWordsOfATree` record, a constant of its module. The reading depends on the name of the tree in the log, not on the whole record, so that a record made anew with the same words does not read the tree again. The tests of each view were unchanged, and cover every stage through it. Type check, linter and stylelint passed; Vitest suite passed (42 tests), coverage 100%; Playwright suite passed (15 tests).