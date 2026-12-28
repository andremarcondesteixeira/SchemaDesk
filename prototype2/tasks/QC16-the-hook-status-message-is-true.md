---
code: QC16
title: 'The hook''s status message no longer says that a commit awaits a Quality Check'
kind: change
test-level: none
status: done
requirements: []
---

# QC16 The hook's status message no longer says that a commit awaits a Quality Check

## Description

`.claude/settings.json` registers the hook with the status message "Checking whether a commit awaits its Quality Check", which Claude Code shows each time the hook runs. Since 738ae7c a commit awaits a Quality Check only when it finishes a task, and QC14 renamed the hook's constant and program for that reason.

## Objective

The status message says what the hook does: it checks whether a commit was made, to give the rule of the Quality Check.

## Justification

Principles 25 (good names: QC14's rename was done in part, and the wording it removed is still shown) and 26 (code is always well documented: the hook's own description was left untrue). Evidence: `.claude/settings.json:14`, `"statusMessage": "Checking whether a commit awaits its Quality Check"`.

## Context

Found by the Quality Check of commit 01130f5 (reviewers E and F). `.claude/settings.json`, the registration of the hook in `.claude/hooks/quality-check-after-commit/`.

## Tradeoffs

Only the text shown to the user changes; the hook's command and its matcher stay as they are. Text only: no test.

## Definition of Done

- [x] The status message reads "Checking whether a commit was made, to give the rule of the Quality Check".
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
