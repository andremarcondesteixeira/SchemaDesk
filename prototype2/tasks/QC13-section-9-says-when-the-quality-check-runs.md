---
code: QC13
title: 'Section 9 of the specification says that a finished top-level task gets the Quality Check'
kind: change
test-level: none
status: done
requirements: []
---

# QC13 Section 9 of the specification says that a finished top-level task gets the Quality Check

## Description

Section 9 says "The work goes one task at a time (Q-1, Q-3), each committed, each followed by a Quality Check.", while Q-4, since 738ae7c, says that the Quality Check runs when a task is finished: a top-level task, with every task nested in it.

## Objective

Section 9 and Q-4 say the same thing about when the Quality Check runs.

## Justification

Principle 26 (code is always well documented: no description is left untrue by a change). Evidence: `prototype2/SPECIFICATION.md:289`, quoted above, against Q-4.

## Context

Found by the Quality Check of commit 738ae7c (reviewer F). `prototype2/SPECIFICATION.md`, section 9.

## Tradeoffs

Section 9 names Q-4 rather than saying the rule again. Text only: no test.

## Definition of Done

- [x] Section 9 says that each task is committed, and that a Quality Check follows each finished top-level task (Q-4).
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
