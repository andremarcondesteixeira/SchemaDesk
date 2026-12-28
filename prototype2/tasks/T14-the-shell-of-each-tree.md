---
code: T14
title: 'Each tree has a shell, and the linter keeps its functional core pure'
kind: change
test-level: check
status: done
requirements: [A-1, A-3, A-4, A-7, A-9]
---

# T14 Each tree has a shell, and the linter keeps its functional core pure

## Description

Today the core offers "the operations" of each tree. Under section 5 they are the shell of each tree: the imperative part of the core, which declares the repository, asks the tree's aggregate to decide, and decides nothing. The module of each tree is its functional core.

## Objective

The operations of each tree become its shell, in the words of section 5, in the code, the READMEs and the GUI's props. The linter refuses, in the module of a tree's aggregate, an import of its shell or of its repository, and, as far as oxlint can see them, `async`, `await` and `throw`.

## Justification

A-1, A-3, A-4, A-7 and A-9. The owner's words: "the architecture is Functional Core, Imperative Shell", and the term "shell", which the owner approved. Principles 33 and 35 of the Quality Check.

## Context

After T13, before T04. It touches `core/schema-layer/`, `core/data-layer/`, `main.tsx`, `gui/`, the linter's configuration and the READMEs.

## Tradeoffs

The shell keeps the new tree (A-9) once a change of a tree exists, in T04; reading a tree, the only thing the shell does today, needs nothing kept, so nothing is kept yet. The aggregate is made opaque (A-8) with its first rule, in T04, and not here: today a tree holds nothing that a rule could be gone around for.

## Definition of Done

- [x] No "operations" of a tree are left: the GUI is given the shell of each tree.
- [x] The linter refuses an import of the shell or of the repository in the module of a tree's aggregate, and what else of A-7 it can see.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: done through T14.01 (the operations are the shell) and T14.02 (the linter keeps the functional core pure). A throw of a value held in a variable is the one part of a `throw` that oxlint cannot see; it is left to the review of the Quality Check (principle 33).
