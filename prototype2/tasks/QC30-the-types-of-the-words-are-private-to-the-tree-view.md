---
code: QC30
title: 'The name of a tree in the log and a text shown to the user are types of the tree view alone'
kind: change
test-level: none
status: done
requirements: []
---

# QC30 The name of a tree in the log and a text shown to the user are types of the tree view alone

## Description

`TheNameOfATreeInTheLog` and `ATextShownToTheUser` are exported from `src/gui/trees/tree-view.tsx`, and nothing imports them: the views of the layers type their words through `TheWordsOfATree`.

## Objective

Neither type is exported.

## Justification

Principle 11 (YAGNI). Evidence: `export type TheNameOfATreeInTheLog = { readonly nameInTheLog: string };` and `export type ATextShownToTheUser = { readonly textShownToTheUser: string };` in `prototype2/src/gui/trees/tree-view.tsx:59-62`.

## Context

Found by the Quality Check of e813149..570721e (reviewer C, confidence likely). The types came with QC28.

## Tradeoffs

A view that one day needs to name one of the types exports it then. A pure refactoring: the type check and every suite are green before and after.

## Definition of Done

- [x] Neither type is exported.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: `export` removed from both. Type check, linter and stylelint passed; Vitest suite passed (40 tests), coverage 100%; Playwright suite passed (15 tests).
