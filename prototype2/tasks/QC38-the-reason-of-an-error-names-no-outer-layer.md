---
code: QC38
title: 'The reason a tree could not be read is named in the core''s words, and neither the core nor the GUI names storage'
kind: change
test-level: none
status: done
requirements: []
---

# QC38 The reason a tree could not be read is named in the core's words, and neither the core nor the GUI names storage

## Description

The field of the error reading each tree was named `reasonStorageGives`, and the comments around it said "the reason storage gives" and "when storage gives a reason". So the name of the storage layer was in the core's own types, and in the view of a tree, its tests and its README, which may know the core only.

## Objective

The field is `reasonItCouldNotBeRead`, in the core, in the GUI and in their tests. The comments and READMEs of `core/` and `gui/` say "the repository" or "the reading" where they said storage, and the repositories say "whatever keeps the tree, if it can throw" where they said "a storage that can throw".

## Justification

Principle 30 (the layers follow Inversion of Control, strictly): "The gui talks to the core only", and not even a comment names another layer. Evidence: `type ErrorReadingATree = { readonly reasonStorageGives: Option<string> };` in `prototype2/src/gui/trees/tree-view.tsx:52`, `readonly reasonStorageGives: Option<string>;` in `prototype2/src/core/data-layer/error-reading-the-data-tree.ts:18` and its Schema twin, and "and why when storage gives a reason" in `prototype2/src/gui/trees/README.md:6`.

## Context

Found by the Quality Check of 84852cf (reviewer F, confidence certain for the GUI, likely for the core; one finding in three places). The field came with T13. The specification may name storage, since it describes the whole application: ST-9's "the reason storage gives" stays.

## Tradeoffs

`reasonItCouldNotBeRead` is the name the view gave the reason before T13, so it adds no word. A pure refactoring: the type check and every suite are green before and after. QC39, which gives the reason its own type, follows.

## Definition of Done

- [x] No file of `core/` or `gui/` names storage.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: renamed and reworded; `git grep -i storage` finds nothing in `src/core` or `src/gui`. Type check, linter and stylelint passed; Vitest suite passed (54 tests), coverage 100%; Playwright suite passed (15 tests).
