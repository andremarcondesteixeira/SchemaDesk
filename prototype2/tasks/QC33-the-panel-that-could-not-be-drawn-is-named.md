---
code: QC33
title: 'The panel that could not be drawn is named'
kind: change
test-level: none
status: done
requirements: []
---

# QC33 The panel that could not be drawn is named

## Description

What OQ-12 assumed a panel shows when it could not be drawn, `This panel could not be drawn.`, did not say which panel.

## Objective

OQ-12 assumes `The navigation panel could not be drawn.` or `The main panel could not be drawn.` *(starting values)*, with no advice to reload, since reloading empties the trees (ST-3).

## Justification

Principle 17 of the Quality Check (errors carry all the context needed and explain themselves). The evidence: "The panel where it happened shows `This panel could not be drawn.` *(starting value)* in place of its content".

## Context

Found by the Quality Check of commit 3fd3654, reviewer D, in OQ-12 of `SPECIFICATION.md`. OQ-12 is the owner's to decide; this changes only what is assumed until then.

## Tradeoffs

The reviewer also proposed telling the user to reload. That was left out: a reload starts from empty trees (ST-3), so it would lose the user's work. The error itself goes to the console (A-23).

## Definition of Done

- [x] OQ-12 names the panel in what it assumes.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
