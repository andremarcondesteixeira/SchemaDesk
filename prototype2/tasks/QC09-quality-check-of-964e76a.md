---
code: QC09
title: 'The findings of the Quality Check of 964e76a are corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC09 The findings of the Quality Check of 964e76a are corrected

## Description

One run of the Quality Check on commit 964e76a (T01.08, the exact snapshot of the page as it opens). Six reviewers verified every principle. Two findings were reported and confirmed, both under principle 26, well-documented code; they are the tasks nested in this one.

## Objective

The findings are corrected, and the commit that corrects them has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the work goes on.

## Context

The commit changes a Playwright setting, one acceptance test, a baseline image and Markdown. 10 principles passed, 1 had findings, 18 were not applicable.

## Tradeoffs

None: one commit, one run.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
