---
code: QC12
title: 'T01.03 no longer cites S-CSS-4 for a rule it has lost'
kind: change
test-level: none
status: done
requirements: []
---

# QC12 T01.03 no longer cites S-CSS-4 for a rule it has lost

## Description

The Context of T01.03 says "The tokens of prototype 1 (git history, commit d57c388, prototype/styles/tokens.css) are the starting tokens (S-CSS-4)." Since commit 8a7b312, S-CSS-4 says only that every color, space and size comes from a token, added when a style first needs it.

## Objective

A reader of T01.03 is told that S-CSS-4 has changed since, and is not sent to the first prototype's tokens.

## Justification

Principle 26 (code is always well documented: no documentation contradicts what it cites). Evidence, `tasks/T01.03-the-cascade-layers-are-declared-first.md:26`, quoted above, against `SPECIFICATION.md`, S-CSS-4.

## Context

Found by the Quality Check of commit 8a7b312 (reviewers E and F). T01.03 is done, and its file is the record of how it was done, so its sections stay as they were.

## Tradeoffs

A note is added, as T01.09 did for the tests it removed, rather than rewriting the Context of a done task, which would make the record say what was not true then. The other done tasks of T01 that compare a choice with prototype 1 (T01, T01.01, T01.01.02, T01.05) cite no requirement that changed, so they are left as they are. Text only: no test.

## Definition of Done

- [x] T01.03 has a note saying that S-CSS-4 no longer takes the first prototype's tokens as the starting point, since 8a7b312.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
