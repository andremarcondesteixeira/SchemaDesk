---
code: QC27
title: 'No test checks that a keeper of a tree is not the operations of that tree'
kind: change
test-level: none
status: done
requirements: []
---

# QC27 No test checks that a keeper of a tree is not the operations of that tree

## Description

`src/core/a-keeper-is-never-taken-for-the-operations-of-its-tree.test.ts` holds two `@ts-expect-error` lines that the type check turns into errors if a keeper of a tree were ever accepted where the operations of that tree are expected.

## Objective

The test is gone, with the README line that describes it and the claim in QC26 that rests on it.

## Justification

Principle 32 (no useless tests, ever). The owner's words: "NO USELESS TESTS, EVER. Example of a useless test: `a keeper of the Schema tree is not its operations, and a keeper of the Data tree is not its operations`". It shows only that TypeScript tells two different property names apart; it guards a choice of the implementation, which no requirement asks for.

## Context

Reported by the owner on 2026-12-28, when principle 32 was added (commit 7a8005e). The test came with QC26 (commit 2ae8bf7). The test that the operations of the core are never the keeper's own function stays: it holds the owner's rule that the GUI is never given anything made by storage (A-3).

## Tradeoffs

The keeper and the operations keep their different names, which read better, but nothing tests that they differ. Removing a test is a change with no test of its own: every suite is green before and after, and coverage stays at 100%.

## Definition of Done

- [x] The test file is gone, and nothing describes it.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: removed, with its line in `src/core/README.md`; a note in QC26 says so. Type check, linter and stylelint passed; Vitest suite passed (41 tests), coverage 100%; Playwright suite passed (15 tests).

The owner also removed, by hand and on purpose, `src/core/a-tree-is-never-taken-for-the-other-layers-tree.test.ts`, a type test of the same kind (a Schema tree is not a Data tree). Its removal went into the commit of this task, and its README line was removed after it.
