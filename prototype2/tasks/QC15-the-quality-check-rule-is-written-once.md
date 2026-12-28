---
code: QC15
title: 'The rule of when the Quality Check runs is written once, in the quality-check skill'
kind: change
test-level: none
status: done
requirements: []
---

# QC15 The rule of when the Quality Check runs is written once, in the quality-check skill

## Description

Since 738ae7c, the rule of when the Quality Check runs is written out in full three times: what a task is, which commits are checked, and that the corrections of one Quality Check are checked together. It is in `AGENTS.md`, in the quality-check skill ("When to run it") and in the methodology skill ("After each finished task").

## Objective

The whole rule is in the quality-check skill's "When to run it". `AGENTS.md` and the methodology skill name it and point to it, and the methodology skill keeps only what is its own: that the findings become tasks.

## Justification

Principle 14 (DRY: one decision, one home). Evidence: `AGENTS.md:31` and `.agents/skills/quality-check/SKILL.md:27` both say "A task is the piece of work the user asked for; in work that follows the [development methodology], it is a top-level task of the task board, with every task nested in it." and "The corrections of one Quality Check are checked together, once they are all committed."; the methodology skill says both again in its own words. 738ae7c had to change all three.

## Context

Found by the Quality Check of commit 738ae7c (reviewer C). `AGENTS.md`, `.agents/skills/quality-check/SKILL.md`, `.agents/skills/ai-agents-development-methodology/SKILL.md`.

## Tradeoffs

The quality-check skill is the home, since it is what an agent reads to run the check. The owner's rule is quoted there and in the methodology skill, which quotes every rule of the owner about its own work; `AGENTS.md` no longer quotes it. The two `description:` lines of the quality-check skill and of its pointer in `.claude/skills/` stay the same text: Claude Code finds a skill by its description, so the pointer cannot point to it. Text only: no test.

## Definition of Done

- [x] What a task is, which commits are checked, and that the corrections are checked together, are each written only in the quality-check skill.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
