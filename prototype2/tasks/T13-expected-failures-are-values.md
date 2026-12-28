---
code: T13
title: 'An expected failure is an Err: the repositories always resolve'
kind: change
test-level: unit
status: todo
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

The name of the error type that an `Err` of a reading holds is a new term: it is asked of the owner when the task starts ("failure" was not approved). The in-memory storage never fails, so the `Err` path is shown with a fake repository in the core's and the GUI's tests, as today.

## Definition of Done

- [ ] No repository and no function of the core rejects its promise for a reading that went wrong.
- [ ] The GUI shows ST-9's error through `match`, with no `catch`.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
