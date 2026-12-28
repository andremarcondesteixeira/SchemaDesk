---
code: T08
title: 'The user moves tree items with Ctrl+X and Ctrl+V'
kind: feature
test-level: acceptance
status: todo
requirements: [G-52, G-53, G-64, G-65, D-14, D-15, ST-5]
---

# T08 The user moves tree items with Ctrl+X and Ctrl+V

## Description

Moving tree items with the keyboard: Ctrl+X, then Ctrl+V.

## Objective

The user moves a tree item to another folder of its tree with the keys, and sees why when a move is refused.

## Justification

G-52, G-53, G-64, G-65, D-14, D-15 and ST-5.

## Context

Needs T05 (the selected tree item). The core's rules of moves are nested here (T08.01.01), as this is the first feature that needs them.

## Tradeoffs

Cut and paste are the keys of a file explorer, which the user has to know; a "Move to…" menu was left out of scope (OQ-9).

## Definition of Done

- [ ] The user can move tree items with Ctrl+X and Ctrl+V, and refused moves show their reason.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
