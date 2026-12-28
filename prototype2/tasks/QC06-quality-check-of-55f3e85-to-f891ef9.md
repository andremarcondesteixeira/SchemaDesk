---
code: QC06
title: 'The finding of the Quality Check of the commits after 55f3e85, up to f891ef9, is corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC06 The finding of the Quality Check of the commits after 55f3e85, up to f891ef9, is corrected

## Description

One run of the Quality Check, on four commits taken together: 7056668 (QC05), 3576f98 (no task codes in code comments), 04951d1 (the scope of the primitive obsession principle) and f891ef9 (T01.01.03). Six reviewers verified the 28 principles there were then. One finding was reported and confirmed, and it is the task nested in this one.

## Objective

The finding is corrected, and the commit that corrects it has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the work goes on.

## Context

11 principles passed, 1 had a finding, 16 were not applicable.

## Tradeoffs

The four commits were checked in one run, as step 1 of the Quality Check allows for several commits since the last check, rather than one run each as the methodology asks. They had been made one after the other, while the owner's two new rules came in, and checking them together cost one run instead of four. The cost is that a finding is traced to the range, not to one commit.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
