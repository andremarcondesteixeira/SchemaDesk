---
code: QC18
title: 'A key pressed with Alt, Ctrl, Meta or Shift leads to no layer tab'
kind: feature
test-level: acceptance
status: done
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

- [x] Alt, Ctrl and Shift with an arrow key, Home or End leave the selected tab and the focus where they were.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- `tests/the-layer-tabs.spec.ts`: `an arrow key, Home or End pressed with Alt, Ctrl, Meta or Shift leaves the selected layer tab and the focus where they were`

## Integration test

Left out: the component passes the browser's key press whole to the rule and adds no logic of its own (QC18.01 says why).

## Red

2026-12-28: `Alt+ArrowRight leaves the Schema tab selected`: Expected "true", Received "false".

## Green

2026-12-28: passed, then every suite (below). Probe: with Shift no longer read, it failed on `Shift+ArrowLeft leaves the Schema tab selected`.
