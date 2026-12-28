---
code: T10
title: 'The user resizes the panels with the handle between them'
kind: feature
test-level: acceptance
status: todo
requirements: [G-2, G-70, G-71]
---

# T10 The user resizes the panels with the handle between them

## Description

Resizing the two panels with the handle between them.

## Objective

The user gives the navigation panel the width they want, with the pointer or the keys, within limits that keep both panels usable.

## Justification

G-2, G-70 and G-71.

## Context

Needs T01 (the grid and the handle).

## Tradeoffs

How the real widths are measured was dropped from the specification: the limits are left to CSS Grid (`minmax`, `clamp`) wherever it can enforce them.

## Definition of Done

- [ ] The user can resize the panels with the pointer and the keys, within the limits.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
