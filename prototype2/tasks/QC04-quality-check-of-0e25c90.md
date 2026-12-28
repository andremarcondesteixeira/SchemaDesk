---
code: QC04
title: 'The findings of the Quality Check of commit 0e25c90 are corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC04 The findings of the Quality Check of commit 0e25c90 are corrected

## Description

One run of the Quality Check, on commit 0e25c90 ("Open prototype 2 with its two panels and the resize handle in one grid (T01)"), the first commit of prototype 2's code. Six reviewers verified the 28 principles. Eight findings were reported; seven were confirmed, and each is a task nested in this one.

## Objective

The seven findings are corrected, and the commit that corrects them has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the work goes on.

## Context

16 principles passed, 7 had violations, 5 were not applicable. T01.01.03 was green in the working tree when the check ended, and is committed after this task.

## Tradeoffs

One finding was dropped: WET (principle 15) on `tests/box-of.ts`. The helper has five calls in two specs, three in one of them, so it is not an abstraction made before its third use. Inlining it would bring back a null check, or a `!`, at each call.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
