---
code: QC11
title: 'The specification gives the first prototype one name, and never calls it a reference'
kind: change
test-level: none
status: done
requirements: []
---

# QC11 The specification gives the first prototype one name, and never calls it a reference

## Description

The specification's section 1 says the first prototype is not a reference for anything in prototype 2, while OQ-1 still says it stays in git history "as a reference". Section 1 calls it "the first prototype", while OQ-1, OQ-2, OQ-7 and OQ-9 call it "prototype 1".

## Objective

The specification calls the first prototype by one name, and no line of it says that the first prototype is a reference.

## Justification

Principles 26 (code is always well documented: documentation does not contradict itself) and 24 (Ubiquitous Language: one name for one thing). Evidence, `SPECIFICATION.md:19`: "It replaces the first prototype, which was deleted and is not a reference for anything in prototype 2"; `SPECIFICATION.md:325`: "**Moot:** prototype 1 was deleted (commit 3c57dd4), and stays in git history only, as a reference."

## Context

Found by the Quality Check of commit 8a7b312 (reviewers E and F), in `prototype2/SPECIFICATION.md`, lines 19 and 325.

## Tradeoffs

Section 1 names it "prototype 1, the first prototype", which the open questions already use, rather than renaming the questions, which record a past review. OQ-1 ends at "was deleted (commit 3c57dd4)". Text only: nothing runs, so there is no test.

## Definition of Done

- [x] Section 1 and the open questions use the name "prototype 1", and OQ-1 no longer says "as a reference".
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
