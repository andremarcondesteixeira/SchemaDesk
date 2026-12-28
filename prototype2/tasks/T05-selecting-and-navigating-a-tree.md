---
code: T05
title: 'The user selects tree items and expands folders, with the mouse and the keys'
kind: feature
test-level: acceptance
status: todo
requirements: [G-12, G-21, G-30, G-31, G-33, G-34, G-35, G-36, A-14]
---

# T05 The user selects tree items and expands folders, with the mouse and the keys

## Description

Selecting tree items and expanding folders, with the mouse and the keys.

## Objective

Each tree has one selected tree item, shown as selected; clicks and keys select tree items and expand and collapse folders.

## Justification

G-12, G-21, G-30, G-31, G-33 to G-36 and A-14. The selected tree item unifies prototype 1's current and highlighted tree items (decided in review).

## Context

Needs T04, which creates the tree items every test needs.

## Tradeoffs

Selecting with the keys opens nothing (G-34), as in Visual Studio Code: opening is a click or a key of its own (T06).

## Definition of Done

- [ ] The user can select any tree item and expand and collapse folders, with the mouse and with the keys.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
