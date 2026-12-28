---
code: QC18
title: 'A key pressed with Alt, Ctrl, Meta or Shift leads to no layer tab'
kind: feature
test-level: acceptance
status: todo
requirements: []
---

# QC18 A key pressed with Alt, Ctrl, Meta or Shift leads to no layer tab

## Description

The keys of the layer tabs are read without their modifiers, so Alt+ArrowLeft, which is the browser's Back, also selects the previous tab, and so do Ctrl, Meta or Shift with an arrow, Home or End.

## Objective

An arrow key, Home or End pressed with Alt, Ctrl, Meta or Shift changes neither the selected layer tab nor the focus, and is left to the browser.

## Justification

Principle 20 (user experience: one key press does two things, a change of tab and the browser's own shortcut). Evidence: `prototype2/src/gui/layer-tabs/layer-tabs.tsx:27-28`, the key handler, which passes `keyboardEvent.key` alone.

## Context

Found by the Quality Check of 01130f5..5182e9f (reviewer D). `src/gui/layer-tabs/the-layer-tab-a-key-leads-to.ts` and the component that calls it.

## Tradeoffs

The rule of the keys takes the key with its modifiers, as the browser gives them (`key`, `altKey`, `ctrlKey`, `metaKey`, `shiftKey`), so that it stays the one place that says which key press leads where. The other half of the finding, stopping the default action of Home and End, is left out: no box around the tabs scrolls, so it changes nothing the user can see. A bug the user can meet, so it starts with an acceptance test.

## Definition of Done

- [ ] Alt, Ctrl and Shift with an arrow key, Home or End leave the selected tab and the focus where they were.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
