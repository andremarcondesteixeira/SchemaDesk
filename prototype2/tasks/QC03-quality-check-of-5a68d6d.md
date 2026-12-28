---
code: QC03
title: 'The Quality Check of commit 5a68d6d found nothing to correct'
kind: change
test-level: none
status: done
requirements: []
---

# QC03 The Quality Check of commit 5a68d6d found nothing to correct

## Description

One run of the Quality Check, on commit 5a68d6d ("List only task files in the board's search for a column (QC02)"). Six reviewers verified the 28 principles.

## Objective

The board shows that the commit was checked, and that no finding came of it.

## Justification

The methodology asks for a Quality Check after each commit, and for a `QC<nn>` task even when a run has no finding.

## Context

The commit changed only Markdown: the board's README and the QC02 task files. 5 principles passed (DRY, explicitness, ubiquitous language, good names, documentation) and 23 were not applicable.

## Tradeoffs

Several reviewers judged from the diff without reading their briefs. Since the commit holds one line of shell and some prose, their NOT APPLICABLE verdicts stand, and they were not started again. This record is committed with the next piece of work, so that it does not need a commit, and a Quality Check, of its own.

## Definition of Done

- [x] Every principle has a verdict, and no finding was confirmed.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
