---
code: QC36
title: 'A-9 says which change waits its turn'
kind: change
test-level: none
status: done
requirements: []
---

# QC36 A-9 says which change waits its turn

## Description

The sentence of A-9 that QC35 added said "a change started earlier waits its turn", the opposite of what it means: the change that waits is the one asked for while the storing of the one before it is pending.

## Objective

A-9 says "a change the user asks for meanwhile waits its turn, and is decided only then", which can be read one way only: a change is decided once the storing of the one before it has resolved.

## Justification

Principle 22 of the Quality Check (correctness over developer convenience). The evidence: "the shell starts a change only once the storing of the change before it has resolved, and a change started earlier waits its turn". Read the second way, a change would be decided before the storing of the one before it resolved, the very bug QC35 is about.

## Context

Found by the Quality Check of commits 15282ba and f6d409d, reviewer E, in A-9 of `SPECIFICATION.md`. Principle 33's brief already says it the right way.

## Tradeoffs

A correction of wording only: the owner's decision of QC35, one change at a time, is unchanged.

## Definition of Done

- [x] A-9 says which change waits, in words that can be read one way only.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
