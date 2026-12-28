---
code: QC32
title: 'The core names no outer layer, not even in its comments'
kind: change
test-level: check
status: done
requirements: [A-1, A-2, A-3]
---

# QC32 The core names no outer layer, not even in its comments

## Description

The comments of the core's repositories and operations, and the READMEs of `core/schema-layer` and `core/data-layer`, named the layers outside the core: "Storage implements it, and `src/main.tsx` gives it to the core", "the GUI is given the operations", "which storage implements", "The GUI never knows it".

## Objective

The core describes its repositories and its operations in its own words only: a repository is what the core needs from whatever keeps a tree, given to the core from outside; the operations are what the core offers the rest of the application, never the repository. Who implements a repository and who connects it stays in the specification, `src/README.md` and the READMEs of the outer layers.

## Justification

Principle 30 (the architectural layers follow Inversion of Control, strictly): the core depends on no other layer, and a comment or a README inside a layer's folder that names another layer counts as knowing it. The owner's words: "this should not happen, not even in comments."

## Context

Found by the Quality Check of commits 0352d89 and 5275512 (QC31), reviewer F.

## Tradeoffs

Nothing in the core can say any more why the GUI is never given a repository; the comment of each operations factory still says that whoever is given the operations is never given the repository, in the core's own words, and A-3 says the rest.

## Definition of Done

- [x] `git grep -i -E "storage|main\.tsx|\bgui\b" -- src/core` finds nothing.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- Command: `git grep -n -i -E "storage|main\.tsx|\bgui\b" -- src/core`

## Red

2026-12-28: the command found eleven lines, in `schema-tree-repository.ts`, `schema-tree-operations.ts`, `data-tree-repository.ts`, `data-tree-operations.ts` and the READMEs of `core/schema-layer` and `core/data-layer`.

## Green

2026-12-28: the command finds nothing.
