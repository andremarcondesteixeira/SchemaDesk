---
code: QC25
title: 'The name of a tree in the log is part of that tree''s words, not loose text'
kind: change
test-level: none
status: done
requirements: []
---

# QC25 The name of a tree in the log is part of that tree's words, not loose text

## Description

The reading of a tree takes the name the log gives the tree as a plain string, which can only be one of two values.

## Objective

The name in the log is one of the words of a tree, given with the others in the one record each view defines once.

## Justification

Principle 16 (no primitive obsession). Evidence: `export function useTheReadingOfATree(readTheTree: () => Promise<unknown>, nameOfTheTreeInTheLog: string)` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts:30`.

## Context

Found by the Quality Check of 0044901..4863d37 (reviewer D). Corrected together with QC24.

## Tradeoffs

The reviewer proposed a union of the two names; a type that names both layers' trees together would mix the layers (D-3). A record of the words of a tree, typed once and filled in by each view, keeps each name next to the words it goes with, written once.

## Definition of Done

- [x] No function takes the name of a tree as a loose string.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: a pure refactoring, done with QC24 and QC25 together, after QC26 had moved the views from storage to the core. `src/gui/trees/tree-view.tsx` holds the view of a tree: the stages, their messages, and the reading, which was `the-reading-of-a-tree.ts`. Each layer's view gives its operation and a `TheWordsOfATree` record, a constant of its module. The reading depends on the name of the tree in the log, not on the whole record, so that a record made anew with the same words does not read the tree again. The tests of each view were unchanged, and cover every stage through it. Type check, linter and stylelint passed; Vitest suite passed (42 tests), coverage 100%; Playwright suite passed (15 tests).