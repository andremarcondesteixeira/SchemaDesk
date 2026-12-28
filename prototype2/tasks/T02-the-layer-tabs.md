---
code: T02
title: 'The layer tabs show the panel of each application layer'
kind: feature
test-level: acceptance
status: todo
requirements: [G-10, G-11, G-12]
---

# T02 The layer tabs show the panel of each application layer

## Description

The two layer tabs at the top of the navigation panel, Schema and Data, and the panel that each one shows.

## Objective

The user can switch between the Schema layer and the Data layer with a click or with the keys.

## Justification

G-10 to G-12. The two application layers are the two halves of SchemaDesk: the user works in one at a time.

## Context

Needs T01. What each layer's panel holds (its "+" buttons and its tree) comes with T03 and T04.

## Tradeoffs

The layer tabs are plain buttons with the ARIA tab roles and states, which the tests read: the care for assistive technology is out of scope, but the roles and states are the plainest way to show which tab is selected in the markup.

## Definition of Done

- [ ] The user can switch between the two layers with a click and with the keys, and sees each layer's panel.
- [ ] Its acceptance test was seen failing for the correct reason, then passing.
- [ ] Every task nested in it is `done` or `dropped`.
- [ ] It has unit tests, and integration tests unless a task file says why one was left out.
- [ ] Every suite passes, coverage is 100 %, and the type check and the linter pass.
- [ ] This file records the red and the green, and its status is `done`.
- [ ] Committed, with the task code in the commit message.
