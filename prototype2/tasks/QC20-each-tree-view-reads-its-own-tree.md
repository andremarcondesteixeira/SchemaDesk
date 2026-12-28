---
code: QC20
title: 'Each tree view reads its own tree, with no reading shared before a third use'
kind: change
test-level: unit
status: done
requirements: []
---

# QC20 Each tree view reads its own tree, with no reading shared before a third use

## Description

The reading of a tree was written once, generic over the type of the tree, for its two users, the Schema tree view and the Data tree view.

## Objective

Each tree view holds its own reading of its tree: its state, and the effect that reads the tree and drops a reading no longer wanted. The shared, generic reading is gone.

## Justification

Principle 15 (WET): an abstraction that joined two occurrences, before the third that the owner asks for. Evidence: `export function useTheReadingOfATree<Tree>(readTheTree: () => Promise<Tree>): TheReadingOfATree<Tree>` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts:23`, used by `schema-tree-view.tsx` and `data-tree-view.tsx` only.

## Context

Found by the Quality Check of 2835865..0044901 (reviewer C). D-4 allows code that is the same for both trees to be written once, but does not ask for it; the owner's WET rule decides when.

## Tradeoffs

The reading, with its guard against a late answer, is written twice, which WET prefers to an abstraction made too soon; a third tree reading, if one comes, would earn it back. The test of a late answer moves from the shared reading to each view: an earlier storage that fails late does not replace the tree of the later one.

## Definition of Done

- [x] `the-reading-of-a-tree.ts` and its test are gone, and each view reads its own tree.
- [x] Each view has a test that an earlier reading, answered late, does not replace the later one, seen failing with the guard removed.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- `src/gui/trees/schema-tree-view.test.tsx`: `given another storage, a failure of the earlier one, answered late, does not replace the Schema tree of the later one`
- `src/gui/trees/data-tree-view.test.tsx`: `given another storage, a failure of the earlier one, answered late, does not replace the Data tree of the later one`

## Red

2026-12-28: written while the shared reading still had its guard, so both passed at once. Probe: with the guard made always true, both failed: `Unable to find an element with the text: No schema items yet.` (and `No data items yet.`); the guard was then restored.

## Green

2026-12-28: after the reading was written out in each view and the shared one deleted, both passed, with every suite, coverage 100 %.

## Notes

2026-12-28: Undone by QC22: the owner rephrased WET the same day (a responsibility is never duplicated), and the reading written out in each view was one responsibility in two places. Its tests stay, in each view.
