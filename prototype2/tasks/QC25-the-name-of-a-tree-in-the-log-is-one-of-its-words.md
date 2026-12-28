---
code: QC25
title: 'The name of a tree in the log is part of that tree''s words, not loose text'
kind: change
test-level: none
status: todo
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

- [ ] No function takes the name of a tree as a loose string.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
