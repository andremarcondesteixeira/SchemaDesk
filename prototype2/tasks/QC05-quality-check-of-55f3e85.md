---
code: QC05
title: 'The finding of the Quality Check of commit 55f3e85 is corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC05 The finding of the Quality Check of commit 55f3e85 is corrected

## Description

One run of the Quality Check, on commit 55f3e85 ("Correct the findings of the Quality Check of 0e25c90 (QC04)"). Six reviewers verified the 28 principles. Two findings were reported; one was confirmed, and it is the task nested in this one.

## Objective

The finding is corrected, and the commit that corrects it has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the work goes on.

## Context

20 principles passed, 2 had a finding, 6 were not applicable.

## Tradeoffs

One finding was dropped: primitive obsession (principle 16) on the dev server's address, asking again for a branded port type. QC04.03 recorded why there is none: the address is read by the tools alone, which take a plain number and a plain string, so a brand would be removed at its only use.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
