---
code: QC14
title: 'The names of the hook''s notice and program no longer say that every commit awaits a Quality Check'
kind: change
test-level: none
status: done
requirements: []
---

# QC14 The names of the hook's notice and program no longer say that every commit awaits a Quality Check

## Description

The constant `COMMIT_AWAITS_QUALITY_CHECK_NOTICE` and the program `announce-commit-awaiting-quality-check.mjs` say that a commit awaits a Quality Check. Since 738ae7c the notice says the opposite of every commit: a Quality Check is due only when the commit finishes a task.

## Objective

The constant and the program are named for what they are: the notice of the rule of the Quality Check, given after a commit.

## Justification

Principle 25 (good names: a name that a change made untrue misleads its reader). Evidence: `.claude/hooks/quality-check-after-commit/quality-check-notice.mjs:53`, `export const COMMIT_AWAITS_QUALITY_CHECK_NOTICE = [ ... "If this commit does not finish a task, no Quality Check is due for it."`.

## Context

Found by the Quality Check of commit 738ae7c (reviewer E). The hook in `.claude/hooks/quality-check-after-commit/`, its registration in `.claude/settings.json`, and its README.

## Tradeoffs

The constant becomes `QUALITY_CHECK_RULE_NOTICE_AFTER_A_COMMIT` and the program `announce-quality-check-rule-after-commit.mjs`, so that `.claude/settings.json` must name the new file. The folder keeps its name, `quality-check-after-commit`, which is still true: the hook runs after a commit. A pure rename: the hook's 42 tests pass before and after, with 100% coverage.

## Definition of Done

- [x] No name of the hook says that a commit awaits a Quality Check, and the hook's tests pass with 100% coverage.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Notes

2026-12-28: the hook's 42 tests passed before and after the rename, with 100% coverage of both files, and the renamed program, run by hand on a sample input of a commit, wrote the notice.
