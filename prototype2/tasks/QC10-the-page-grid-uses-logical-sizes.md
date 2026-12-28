---
code: QC10
title: 'The page grid gives its heights as logical sizes, with block-size'
kind: change
test-level: none
status: done
requirements: []
---

# QC10 The page grid gives its heights as logical sizes, with block-size

## Description

`styles/layout.css` gave the page's height chain and the grid's height with the physical property `height: 100%`, twice.

## Objective

Every size of the page grid is a logical property: `block-size: 100%` on `html`, `body`, `#application` and `.application`.

## Justification

Principle 29, modern CSS: its brief reports "a physical property where the logical one says what is meant: `margin-left`, `width`, `top`". The page fills the window in its block direction, which is what `block-size` says. The reviewers of the Quality Check of 964e76a to 01fe8d5 did not report it; it was found while their verdicts were being verified.

## Context

Found by the Quality Check of the commits after 964e76a, up to 01fe8d5. `prototype2/styles/layout.css`, the rules for `html, body, #application` and for `.application`.

## Tradeoffs

The fix is a renaming with the same effect in a horizontal writing mode, the only one the page has. It is a refactoring, so it has no test of its own: the grid's measurements (each column from the top of the window to its bottom) and the exact snapshot of the page, both unchanged, show that it changed nothing.

## Definition of Done

- [x] No `height` or `width` property is left in `styles/`.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
