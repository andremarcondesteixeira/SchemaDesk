---
code: T07
title: 'Drafts are saved with Ctrl+S, and discarded only after confirmation'
kind: feature
test-level: acceptance
status: todo
requirements: [G-60, G-61, G-62, G-63, ST-5, ST-6, ST-8]
---

# T07 Drafts are saved with Ctrl+S, and discarded only after confirmation

## Description

Drafts and saving: Ctrl+S saves a draft, and closing a draft's tab asks first.

## Objective

The user saves the draft of the selected tab with Ctrl+S, and closes a draft's tab only after choosing to discard it.

## Justification

G-60 to G-63, ST-5, ST-6 and ST-8. A new entry is a draft until it is saved (decided in review).

## Context

Needs T04 (drafts) and T06 (tabs).

## Tradeoffs

Ctrl+S saves one draft, the selected tab's (OQ-8, still open, assumes so).

## Definition of Done

- [ ] The user can save a draft with Ctrl+S, and discard a draft only after confirming.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
