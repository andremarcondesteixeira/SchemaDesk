---
code: T03
title: 'The trees of both layers come from storage, and start empty'
kind: feature
test-level: acceptance
status: todo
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

Whether storage keeps whole trees or one change at a time was deferred (OQ-4): it is decided in T03.02, with the knowledge of what the first features need.

## Definition of Done

- [ ] Opening the page shows each layer's panel with the message of its empty tree, read from the in-memory storage.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
