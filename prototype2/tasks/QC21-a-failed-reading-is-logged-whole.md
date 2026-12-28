---
code: QC21
title: 'A tree that could not be read leaves the whole failure for the developer'
kind: change
test-level: unit
status: todo
requirements: []
---

# QC21 A tree that could not be read leaves the whole failure for the developer

## Description

When storage fails to read a tree, only the message of an Error is kept; a failure that is not an Error is dropped, with nothing left for the user or the developer.

## Objective

When storage fails to read a tree, the whole failure, whatever it is, is logged on the console with the tree that could not be read; the panel still says that the tree could not be read, with the reason when storage gives one as an Error (ST-9).

## Justification

Principle 17 (errors carry all the context needed). Evidence: `(failure: unknown) => showIfTheReadingIsStillWanted({ stage: 'not read', reasonStorageGave: failure instanceof Error ? failure.message : undefined })` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts:41`.

## Context

Found by the Quality Check of 2835865..0044901 (reviewer D). After QC20, the reading is in `schema-tree-view.tsx` and `data-tree-view.tsx`.

## Tradeoffs

The reviewer proposed turning any failure into an Error shown to the user; that would show the user text written for a developer and change the words of ST-9. Logging the whole failure keeps it, its cause included, for the developer, and leaves the panel as ST-9 says. A failure the user can meet only with a storage that fails, so it is shown by a unit test of each view.

## Definition of Done

- [ ] Each view logs the whole failure, naming its tree, when storage fails, with an Error or with anything else.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
