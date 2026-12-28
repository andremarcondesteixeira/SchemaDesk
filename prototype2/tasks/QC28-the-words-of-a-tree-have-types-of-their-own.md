---
code: QC28
title: 'The words of a tree have types that say what they are: the name in the log, and the text shown to the user'
kind: change
test-level: none
status: done
requirements: []
---

# QC28 The words of a tree have types that say what they are: the name in the log, and the text shown to the user

## Description

`TheWordsOfATree` holds four fields typed `string`: the name of the tree in the log, and three texts shown to the user. The compiler accepts the log name where a text for the user is expected, and the other way round.

## Objective

The name of a tree in the log has a type of its own, and every text that the view shows the user has another, so that the compiler refuses the one where the other is expected.

## Justification

Principle 16 (no primitive obsession, ever). Evidence: `readonly nameOfTheTreeInTheLog: string; readonly whileItIsBeingRead: string; readonly onceItIsReadAndEmpty: string; readonly whenItCouldNotBeRead: string;` in `prototype2/src/gui/trees/tree-view.tsx:49-60`.

## Context

Found by the Quality Check of 4863d37..e813149 (reviewer D, confidence unsure). The brief of principle 16 reports "any other text with a meaning", and the owner wrote "EVER": the name in the log and a text on the screen are two meanings. Done with QC29, which gives the reason a tree could not be read the type of a text shown to the user.

## Tradeoffs

Each type is a record of one field (`{ nameInTheLog }`, `{ textShownToTheUser }`), as the project's trees are records with a field that says which tree they are: no cast, and the field's name says what the text is. The words of each tree are a little longer to write. The two texts shown to the user still have the same type as each other, and their field names keep them apart. No test checks that the compiler tells the two types apart: it would only show that TypeScript tells two property names apart, a useless test (principle 32). A refactoring: the tests of each view stay, and every suite is green before and after.

## Definition of Done

- [x] The name in the log and the texts shown to the user have types of their own, and no field of the words of a tree is a `string`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: a pure refactoring, done with QC28 and QC29 together, in `src/gui/trees/tree-view.tsx` and the words of each view. The words of a tree are `TheNameOfATreeInTheLog` (`{ nameInTheLog }`) and `ATextShownToTheUser` (`{ textShownToTheUser }`); the stage `not read` became `not read, with a reason`, which holds the reason as a text shown to the user, and `not read, with no reason`. The hook takes the record of the name, and depends on its text. The tests of each view were unchanged, and cover every stage. Type check, linter and stylelint passed; Vitest suite passed (40 tests), coverage 100%; Playwright suite passed (15 tests).
