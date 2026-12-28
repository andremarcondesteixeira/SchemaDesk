---
code: T09
title: 'The user moves tree items by dragging them'
kind: feature
test-level: acceptance
status: todo
requirements: [G-50, G-51, D-14, ST-5]
---

# T09 The user moves tree items by dragging them

## Description

Moving tree items by dragging their rows.

## Objective

The user drags a row onto a folder, an entry or the tree's empty space to move it there, and sees the drop target and the reason of a refused drop.

## Justification

G-50, G-51, D-14 and ST-5; the decision log of 2026-12-15: entries can be dragged from any folder to any folder, root folder included.

## Context

Needs T08, whose core rules of moves it uses.

## Tradeoffs

Dragging uses the browser's native drag and drop, which Playwright can drive; it does not work on touch screens, which a prototype does not need.

## Definition of Done

- [ ] The user can move tree items by dragging them, with the drop target outlined and refusals explained.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
