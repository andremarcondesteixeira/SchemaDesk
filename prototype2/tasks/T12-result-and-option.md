---
code: T12
title: 'The core has Result and Option, as Rust has them'
kind: change
test-level: unit
status: done
requirements: [A-20, A-21]
---

# T12 The core has Result and Option, as Rust has them

## Description

The values that the rest of section 5 is written in: `Result<T, E>` (`Ok`, `Err`) for what can fail, and `Option<T>` (`Some`, `None`) for what may be absent, written in `core/` because T-2 allows no library.

## Objective

`core/` offers `Result` and `Option` as immutable objects, with the methods that chain as Rust's do (`map`, `andThen`, `mapErr`, `unwrapOr`, `okOr`, `match`) and the narrowing of `isOk`, `isErr`, `isSome` and `isNone`. The linter refuses `null` in the code of the project, except where React or the browser hand it to us.

## Justification

A-20 and A-21. The owner's words: "I want you using a Result monad and an Option monad instead, similar to Rust", and, of the API, "Methods, like Rust". Principle 36 of the Quality Check.

## Context

First of the tasks of section 5's architecture, done before T04 (specification, section 9). It touches `core/` only, and the linter's configuration. The code that already uses `undefined` for "no value" is changed in T13 and T14, where it is met.

## Tradeoffs

Each method is added when a test asks for it, not the whole of Rust's API at once: the list of A-20 is the starting set, since every one of them has a use in T13 to T15 or in T04. The two types live in files of their own at the top of `core/` (`result.ts`, `option.ts`), named after what they hold, as A-18 asks, because every tree uses them. How much of A-21 the linter can refuse is found out in a nested task: `null` at least; an optional property that means "absent" may be beyond what oxlint can see, and is then held by the Quality Check.

## Definition of Done

- [x] `Result` and `Option` exist in `core/`, each method shown by a unit test.
- [x] The linter refuses `null` where A-21 refuses it.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

The tests of T12.01, T12.02 and T12.03.

## Red

2026-12-28: see T12.01, T12.02 and T12.03.

## Green

2026-12-28: passed. Type check, linter and stylelint passed; Vitest suite passed (54 tests), coverage 100%; Playwright suite passed (15 tests).
