---
code: T06
title: 'Open entries have tabs in one row, with a preview tab and kept tabs'
kind: feature
test-level: acceptance
status: todo
requirements: [G-40, G-41, G-42, G-43, G-45, G-46, G-47, D-3]
---

# T06 Open entries have tabs in one row, with a preview tab and kept tabs

## Description

The tabs of open entries in the main panel: one row for both layers, with a preview tab and kept tabs.

## Objective

The user opens entries in tabs: a click previews an entry in the preview tab, a double click keeps its tab, and the tabs can be selected, navigated and closed.

## Justification

G-40 to G-47 and D-3. The preview tab follows Visual Studio Code (decided in review): it lets one click look at an entry without filling the row with tabs.

## Context

Needs T04 (entries, and the first tab of a draft) and T05 (the selected tree item).

## Tradeoffs

The tabs are one list of tabs of either layer, in the order of the row: the one place where the two layers meet in one type (D-3).

## Definition of Done

- [ ] The user can preview, keep, select, navigate and close the tabs of entries of both layers.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
