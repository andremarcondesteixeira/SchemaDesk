---
code: QC37
title: 'The type of the arms of a match is named MatchArms'
kind: change
test-level: none
status: done
requirements: []
---

# QC37 The type of the arms of a match is named MatchArms

## Description

`src/core/result.ts` and `src/core/option.ts` name the type of the arms that `match` takes `TheArmsOfAMatch`. The leading "The" distinguishes nothing.

## Objective

The type is named `MatchArms` in both files, the name Rust gives to the arms of a `match`.

## Justification

Principle 25 (Good names). The brief counts "`The`, when it distinguishes nothing" among the words that carry no information. Evidence: `type TheArmsOfAMatch<T, E, R> = {` in `prototype2/src/core/result.ts:34`, and `type TheArmsOfAMatch<T, R> = {` in `prototype2/src/core/option.ts:31`.

## Context

Found by the Quality Check of 6ac95f7 (reviewer E, confidence likely). The type came with T12.01 and T12.02. The other finding of that Quality Check (YAGNI, reviewer C, confidence unsure: the methods have no caller yet) was dropped, because A-20 names each of the methods, as the owner decided.

## Tradeoffs

A pure refactoring of a private type: the type check and every suite are green before and after.

## Definition of Done

- [x] The type is named `MatchArms` in both files.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: renamed, three occurrences in each file. Type check, linter and stylelint passed; Vitest suite passed (54 tests), coverage 100%; Playwright suite passed (15 tests).
