---
code: QC24
title: 'How a reading of a tree is shown is written once, for both trees'
kind: change
test-level: none
status: todo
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

- [ ] One component holds the stages and their messages; each view gives its words and its storage.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
