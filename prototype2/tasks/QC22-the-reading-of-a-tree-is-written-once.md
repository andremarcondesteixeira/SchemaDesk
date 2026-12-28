---
code: QC22
title: 'The reading of a tree is written once, for both trees'
kind: change
test-level: none
status: done
requirements: []
---

# QC22 The reading of a tree is written once, for both trees

## Description

Each tree view reads its tree with its own copy of the same code: its state, the effect that drops a reading no longer wanted, and the logging of a failure.

## Objective

The reading of a tree has one place, used by the Schema tree view and the Data tree view; each view keeps only its own words.

## Justification

Principle 15 (WET), as the owner rephrased it on 2026-12-28: "its not about code duplication, its about responsibility duplication. Responsibility should never be duplicated." Evidence: the effect from `let theReadingIsStillWanted = true;` to its cleanup, in both `prototype2/src/gui/trees/schema-tree-view.tsx` and `data-tree-view.tsx`: a change to how a tree is read, such as a retry, would have to be made in both.

## Context

Raised by the owner's new wording of WET, against the result of QC20, which wrote the reading out in each view under the earlier wording. D-4 allows it to be written once, generic over the tree and never over a layer.

## Tradeoffs

The reading keeps no tree (QC19), so it takes an operation whose answer it does not use, and the name of the tree for the log. The words each view shows stay in each view: they are the view's own. A refactoring: no new test, since the tests of each view already cover every stage, the late answer and the log.

## Definition of Done

- [x] The reading of a tree is in one file, and both views use it.
- [x] Every suite passes, with coverage at 100 %.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: A refactoring with no new test: the tests of both views cover every stage, the late answer and the log, and every suite passed, coverage 100 %.
