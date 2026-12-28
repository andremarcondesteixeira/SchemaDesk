---
code: QC01
title: 'The findings of the Quality Check of commit 971808c are corrected'
kind: change
test-level: none
status: done
requirements: []
---

# QC01 The findings of the Quality Check of commit 971808c are corrected

## Description

One run of the Quality Check, on commit 971808c ("Require regular commits, six sections per task, and Quality Check findings as tasks"). Six reviewers verified the 28 principles. Five findings were confirmed, and each is a task nested in this one.

## Objective

The five findings are corrected, and the commit that corrects them has had a Quality Check of its own.

## Justification

The methodology asks for a Quality Check after each commit, with its findings recorded as tasks and done before the next task of the specification.

## Context

The commit changed only Markdown: the methodology skill, the Quality Check skill, AGENTS.md, the board's README and the 97 task files. Principles 27 and 28 did not apply, since there is no code in it. Task T01 was in progress when the check ran, and waits for this one.

## Tradeoffs

The five findings are corrected in one commit, not five. They are all corrections of text that came out of one review, and five commits would mean five more runs of six reviewers for text that runs nothing. The cost is a commit that touches the 97 task files, though only through one mechanical change to their Definitions of Done.

## Definition of Done

- [x] Every task nested in it is `done`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
