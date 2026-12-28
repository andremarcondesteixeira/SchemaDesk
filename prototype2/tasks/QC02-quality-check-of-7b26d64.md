---
code: QC02
title: 'The findings of the Quality Check of commit 7b26d64 are corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC02 The findings of the Quality Check of commit 7b26d64 are corrected

## Description

One run of the Quality Check, on commit 7b26d64 ("Write the common Definition of Done and the findings rule once (QC01)"). Six reviewers verified the 28 principles. One finding was confirmed, and it is the task nested in this one.

## Objective

The finding is corrected, and the commit that corrects it has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the next task of the specification.

## Context

The commit changed only Markdown. 23 principles were not applicable, 4 passed, and principle 22 (correctness) had one violation. Task T01 waits for this one.

## Tradeoffs

Reviewers A and B judged from the list of changed files without reading their briefs. Since every file is Markdown, their NOT APPLICABLE verdicts stand, and they were not started again.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
