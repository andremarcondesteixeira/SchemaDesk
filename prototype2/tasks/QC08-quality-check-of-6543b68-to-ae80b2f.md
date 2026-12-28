---
code: QC08
title: 'The Quality Check of the commits after 6543b68, up to ae80b2f, found nothing to correct'
kind: change
test-level: none
status: done
requirements: []
---

# QC08 The Quality Check of the commits after 6543b68, up to ae80b2f, found nothing to correct

## Description

One run of the Quality Check, on two commits taken together: 564ad60 (QC06, the linter's configuration in TypeScript) and ae80b2f (QC07, the number of principles written once). Six reviewers verified the 29 principles.

## Objective

The board shows that the commits were checked, and that no finding came of them.

## Justification

The methodology asks for a Quality Check after each commit, and for a `QC<nn>` task even when a run has no finding.

## Context

13 principles passed and 16 were not applicable.

## Tradeoffs

The two commits were checked in one run, as step 1 of the Quality Check allows; both corrected findings of earlier runs. This record is committed with the next piece of work (T01.08), so that it does not need a commit, and a Quality Check, of its own.

## Definition of Done

- [x] Every principle has a verdict, and no finding was confirmed.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
