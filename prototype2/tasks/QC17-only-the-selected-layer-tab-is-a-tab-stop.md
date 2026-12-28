---
code: QC17
title: 'Only the selected layer tab is a stop of the Tab key'
kind: feature
test-level: acceptance
status: done
requirements: []
---

# QC17 Only the selected layer tab is a stop of the Tab key

## Description

Both layer tabs are stops of the Tab key, so the focus can rest on the tab that is not selected. The keys then start from the selected tab rather than from the focused one: with Schema selected and Data focused, ArrowRight selects Data instead of wrapping around to Schema. And the user must Tab through a tab that the arrow keys already reach.

## Objective

The Tab key stops on the selected layer tab only, so the focus reaches a layer tab only by selecting it, and the keys always start from the tab that has the focus.

## Justification

Principles 22 (correctness: the keys lead to the wrong tab) and 20 (user experience: an extra stop of the Tab key, against the usual behavior of tabs). Evidence: `prototype2/src/gui/layer-tabs/layer-tabs.tsx:28`, `theLayerTabAKeyLeadsTo(selectedLayer, keyboardEvent.key)`, with no `tabIndex` on the tabs (line 47). G-11: the focus and the selection go together.

## Context

Found by the Quality Check of 01130f5..5182e9f, the commits of T02 (reviewers D and E). `src/gui/layer-tabs/layer-tabs.tsx`.

## Tradeoffs

The selected tab has `tabIndex` 0 and the other -1 (a roving tabindex), so the invariant that the focused tab is the selected one holds by construction, and the rule of the keys keeps starting from the selected layer. The other proposal, starting the rule from the tab that received the key, would fix the wrong tab but keep the extra stop. A bug the user can meet, so it starts with an acceptance test that reproduces it.

## Definition of Done

- [x] Tab from the selected layer tab leaves the tabs, and Shift+Tab back to them lands on the selected tab.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- `tests/the-layer-tabs.spec.ts`: `the Tab key stops on the selected layer tab only, so the keys always start from the focused tab`

## Integration test

Left out: the place of each tab in the order of the Tab key is the component's alone, which its unit test (QC17.01) checks; the acceptance test presses the Tab key, which jsdom does not.

## Red

2026-12-28: `the tab that is not selected is no stop of the Tab key`: `expect(locator).not.toBeFocused() failed`, Data focused after Tab, Tab.

## Green

2026-12-28: passed, then every suite (below).
