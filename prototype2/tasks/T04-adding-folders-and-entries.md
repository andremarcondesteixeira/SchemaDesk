---
code: T04
title: 'The user adds folders and entries to a tree by naming them'
kind: feature
test-level: acceptance
status: todo
requirements: [A-10, A-11, A-12, A-13, G-20, G-21, G-22, G-23, G-24, G-26, G-27, G-30, G-31, G-60, D-1, D-3, D-4, D-5, D-10, D-11, D-12, D-13, D-16, ST-4, ST-6]
---

# T04 The user adds folders and entries to a tree by naming them

## Description

Adding tree items: the "+" buttons of each layer, the name input in the tree, and the rules of names.

## Objective

The user adds folders and entries of the kinds of each layer by naming them. A folder is stored at once; an entry is a draft, open in a kept tab.

## Justification

G-20 to G-27, G-30, G-31 and G-60 describe what the user does and sees; D-1, D-3 to D-5, D-10 to D-13 and D-16 the rules of the core; ST-4 and ST-6 what is stored. A-10 to A-13 start applying here, since the GUI state first holds something of substance.

## Context

Needs T03 (the trees come from storage). Since storage starts empty (ST-3), every later acceptance test creates its tree items through what this task builds. Until T05.08, new tree items go into the root folder: the selected tree item does not exist yet.

## Tradeoffs

A-10 to A-13 are rules of design, kept by the Quality Check, not behaviors with a test of their own.

## Definition of Done

- [ ] The user can add a folder and an entry of each kind to each layer's tree, by name.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
