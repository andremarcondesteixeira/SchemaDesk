---
code: T11
title: 'Everything can be done with the keyboard, and the focus is never lost'
kind: feature
test-level: acceptance
status: todo
requirements: [G-80, G-85]
---

# T11 Everything can be done with the keyboard, and the focus is never lost

## Description

The keyboard, throughout the application.

## Objective

Everything the application offers can be done with the keyboard alone, and the focus is never lost.

## Justification

G-80 and G-85.

## Context

The last task: it checks all the others together.

## Tradeoffs

It may find gaps in earlier tasks; each gap is corrected in the task that left it, or in a new nested task here.

## Definition of Done

- [ ] A whole session is done with the keyboard alone, and the focus is never on the page's body after an action.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
