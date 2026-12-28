---
code: T13
title: 'An expected failure is an Err: the repositories always resolve'
kind: change
test-level: unit
status: done
requirements: [A-22, ST-7, ST-9]
---

# T13 An expected failure is an Err: the repositories always resolve

## Description

Today a repository rejects its promise when a tree cannot be read, and the GUI catches the rejection to say so. Under A-22 a reading that went wrong is an `Err`, and the promise resolves to it.

## Objective

Each repository's reading returns a promise that always resolves, to `Ok` with the tree or to `Err` with an error that explains itself. The core hands the `Err` on, and the GUI handles it with `match`, with no `catch`. The two stages of a tree that could not be read ("with a reason", "with no reason") become one, whose reason is an `Option`. What the user sees does not change: ST-9's words stay as they are.

## Justification

A-22 and ST-7. The owner chose that a promise "always resolve, to Ok or Err", because TypeScript cannot type a rejection. Principle 36 of the Quality Check.

## Context

After T12, before T04. It touches the repositories and the reading in `core/`, the in-memory storage, and the tree view of `gui/trees/`. The acceptance tests of T03.05 and T03.06 show that nothing changes for the user, and must stay green.

## Tradeoffs

The name of the error type that an `Err` of a reading holds is a new term, asked of the owner when the task started ("failure" was not approved). The owner chose "error, as in the glossary", named per tree: `ErrorReadingTheSchemaTree` and `ErrorReadingTheDataTree`. Each says which tree it is about, as each tree does, so that the two are never interchangeable (D-1, D-15), and holds the reason storage gives as an `Option` (ST-9). The in-memory storage never fails, so the `Err` path is shown with a fake repository in the core's and the GUI's tests, as today.

## Definition of Done

- [x] No repository and no function of the core rejects its promise for a reading that went wrong.
- [x] The GUI shows ST-9's error through `match`, with no `catch`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: done through T13.01 (with T13.01.01), T13.02 and T13.03. The acceptance tests of T03.05 and T03.06 stayed green: Playwright suite passed (15 tests). Type check, linter and stylelint passed; Vitest suite passed (54 tests), coverage 100%. The new term is in the words of the architecture, in section 5 of the specification.