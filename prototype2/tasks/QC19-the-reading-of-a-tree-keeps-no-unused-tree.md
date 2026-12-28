---
code: QC19
title: 'The reading of a tree keeps no tree that nothing shows'
kind: change
test-level: none
status: done
requirements: []
---

# QC19 The reading of a tree keeps no tree that nothing shows

## Description

The state of a tree that was read holds the tree, which no view reads: a tree holds no tree item yet, so a view that has read its tree only says that it is empty.

## Objective

The `read` stage holds nothing but its stage; the tree comes back into it with the first feature that shows a tree item.

## Justification

Principle 11 (YAGNI): a field that nothing uses. Evidence: `| { readonly stage: 'read'; readonly tree: Tree }` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts:14`, read only by its own test.

## Context

Found by the Quality Check of 2835865..0044901 (reviewer C). Corrected together with QC20, which writes the reading out in each view.

## Tradeoffs

The tree is read and then dropped, which is what the views do with it today; T04 will keep it when it first draws a folder. A refactoring, with no test of its own: every suite stays green.

## Definition of Done

- [x] No state of a view holds a tree that nothing reads.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: Done with QC20: the reading written out in each view keeps `{ stage: 'read' }` alone. A refactoring with no test of its own; every suite passed, coverage 100 %.
