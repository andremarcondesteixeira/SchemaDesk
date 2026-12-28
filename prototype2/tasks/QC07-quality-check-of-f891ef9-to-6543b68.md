---
code: QC07
title: 'The finding of the Quality Check of the commits after f891ef9, up to 6543b68, is corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC07 The finding of the Quality Check of the commits after f891ef9, up to 6543b68, is corrected

## Description

One run of the Quality Check, on two commits taken together: 2049903 (principle 29, modern CSS) and 6543b68 (snapshot tests for visual regressions). Six reviewers verified the 29 principles. One finding was reported and confirmed, and it is the task nested in this one.

## Objective

The finding is corrected, and the commit that corrects it has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the work goes on.

## Context

Both commits change only Markdown. 4 principles passed, 1 had a finding, 24 were not applicable.

## Tradeoffs

The two commits were checked in one run, as step 1 of the Quality Check allows, since both are owner's rules written into the skills one after the other; one run cost a sixth of the reviewers' time of two.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
