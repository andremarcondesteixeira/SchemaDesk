---
code: T03
title: 'The trees of both layers come from storage, and start empty'
kind: feature
test-level: acceptance
status: done
requirements: [ST-1, ST-2, ST-3, ST-7, ST-9, G-35, A-3, A-4]
---

# T03 The trees of both layers come from storage, and start empty

## Description

Where the trees come from: storage, read when the application starts.

## Objective

At start the GUI reads both trees from the storage it is given. The in-memory storage starts empty, so each layer's panel says that its tree has nothing yet.

## Justification

ST-1 to ST-3, ST-7 and ST-9 ask for a storage layer that keeps the trees, separate from the core and the GUI (A-3, A-4): the owner's direction is that things are recovered from storage, the core models them, and the GUI only displays them.

## Context

Needs T02 for the layer panels. The storage interface and its in-memory implementation are nested here, because this is the first feature that needs them (ATDD builds them from the outside in).

## Tradeoffs

Whether storage keeps whole trees or one change at a time was deferred (OQ-4), and the owner decided it in T03.02: one operation per change. T03 needs only the reading of each tree.

## Definition of Done

- [x] Opening the page shows each layer's panel with the message of its empty tree, read from the in-memory storage.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: The acceptance test of this feature is the one of T03.01, which was written first and seen red, and passed last; the Definition of Done of T03 is that test's.
