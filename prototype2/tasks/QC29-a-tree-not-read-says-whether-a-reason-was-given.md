---
code: QC29
title: 'A tree that could not be read says in its stage whether a reason was given, and never with undefined'
kind: change
test-level: none
status: todo
requirements: []
---

# QC29 A tree that could not be read says in its stage whether a reason was given, and never with undefined

## Description

The stage `not read` holds `reasonItCouldNotBeRead: string | undefined`, and `undefined` stands for "no reason was given": the reader must know the convention, and the view branches on it.

## Objective

Two stages, `not read, with a reason` (which holds the reason, as a text shown to the user) and `not read, with no reason`, so that no value stands for a special case.

## Justification

Principle 19 (explicitness over convenience): "`null` or `-1` or an empty value standing for a special case". Principle 16 (no primitive obsession): the reason is a text shown to the user, typed `string`. Evidence: `{ readonly stage: 'not read'; readonly reasonItCouldNotBeRead: string | undefined }`, filled by `failure instanceof Error ? failure.message : undefined`, in `prototype2/src/gui/trees/tree-view.tsx:105`.

## Context

Found by the Quality Check of 4863d37..e813149 (reviewer D, confidence likely). Done with QC28, whose type of a text shown to the user it uses. The stage is private to `tree-view.tsx`.

## Tradeoffs

The `switch` over the stage gets one case more, and the view's `?:` goes away. A refactoring: the tests of each view, with and without a reason, stay and cover both stages.

## Definition of Done

- [ ] No stage of the reading holds `undefined`.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
