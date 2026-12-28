---
code: QC35
title: 'The shell says how it orders two changes of one tree'
kind: change
test-level: none
status: done
requirements: []
---

# QC35 The shell says how it orders two changes of one tree

## Description

A-9 has a function of the shell ask the aggregate to decide, await the storing, then keep the new tree. A second change started while the first one's storing is still pending decides on the old tree: it can accept a name or a move that D-12 or D-14 refuse on the new tree, and the tree kept can disagree with the events stored.

## Objective

A-9 says how the shell of a tree orders its changes, and principle 33's brief says the same, so that a rule of a tree holds however quickly the user acts.

## Justification

Principle 22 of the Quality Check (correctness over developer convenience). The evidence, A-9: "Such a function asks the aggregate to decide, gives back the `Err` of a refusal, has the domain event stored by the repository, gives back the `Err` of the storing, and keeps the new tree", with the storing asynchronous (ST-7).

## Context

Found by the Quality Check of commit 3fd3654, reviewer E. The in-memory storage resolves at once, so it does not happen today, but a real storage would make it happen (ST-7). It changes a requirement of the specification, so it is the owner's to decide.

## Tradeoffs

Two ways, proposed:

- **One change at a time**: the shell of a tree starts a change only when the storing of the one before it has resolved, and changes wait their turn. Nothing on screen claims what was not stored (ST-8). A change waits for the one before it.
- **Keep first, take back on failure**: the shell keeps the new tree before the storing, and takes it back if the storing gives `Err`. The screen answers at once, but for a moment it shows what is not stored yet, against ST-8.

The owner chose one change at a time, on 2026-12-28. It is built with the first change of a tree, in T04, whose tests show it.

## Definition of Done

- [x] A-9 and principle 33's brief say how the shell orders two changes of one tree.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
