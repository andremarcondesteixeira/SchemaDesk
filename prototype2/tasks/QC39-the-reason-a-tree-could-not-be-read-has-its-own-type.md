---
code: QC39
title: 'The reason a tree could not be read has a type of its own, never a bare text'
kind: change
test-level: check
status: done
requirements: []
---

# QC39 The reason a tree could not be read has a type of its own, never a bare text

## Description

The error reading each tree held its reason as `Option<string>`, and so did the view of a tree. Before T13 the view had held it as a text shown to the user, with a type of its own: T13 took the value out of that type and passed it on as a bare text.

## Objective

`core/reason-a-tree-could-not-be-read.ts` holds `ReasonATreeCouldNotBeRead`, `{ inWordsTheUserCanRead: string }`. The error reading each tree holds an `Option` of it, and so does the view of a tree, which shows its words. The type check refuses a bare text in its place.

## Justification

Principle 16 (no primitive obsession): "a value given a meaningful type at one place and taken out of it, back to a primitive, to be passed on", and "text with a meaning ... typed as plain text". Evidence: `readonly reasonStorageGives: Option<string>;` in `prototype2/src/core/data-layer/error-reading-the-data-tree.ts:18` and its Schema twin, and `type ErrorReadingATree = { readonly reasonStorageGives: Option<string> };` in `prototype2/src/gui/trees/tree-view.tsx:52` (the field is `reasonItCouldNotBeRead` since QC38). The mix-up the compiler now refuses: any other text, such as a path or a trace for the developer, given as the reason the user reads.

## Context

Found by the Quality Check of 84852cf (reviewer D, confidence likely). After QC38, which named the field. The same Quality Check gave two findings that were dropped: under principle 17, a field for the original cause of an error (no code of ours catches or converts one yet, as the in-memory storage never fails, so the field would have nothing to fill it; the first storage that catches a throw adds it, driven by its test); and under principle 20, announcing the tree's message to assistive technology (section 1 of the specification: prototype 2 has no care for it).

## Tradeoffs

The type is one for both trees, in `core/` beside `Result` and `Option`, since it holds nothing of a layer (D-4); each tree keeps its own error (D-1). The words inside are text, which is the one place the primitive lives. The check is a test file of `@ts-expect-error` lines, as the strict options of TypeScript have.

## Definition of Done

- [x] The error reading each tree, and the view of a tree, hold the reason as an `Option<ReasonATreeCouldNotBeRead>`.
- [x] The type check refuses a bare text for the reason, for both trees.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `src/core/reason-a-tree-could-not-be-read.test.ts`
- Name: `the error reading either tree refuses a bare text for the reason it could not be read`

## Red

2026-12-28: `error TS2578: Unused '@ts-expect-error' directive.` on both lines: the error reading each tree accepted `some('The disk is full.')`.

## Green

2026-12-28: the type check refused both lines. Type check, linter and stylelint passed; Vitest suite passed (55 tests), coverage 100%; Playwright suite passed (15 tests).
