---
code: QC34
title: 'T15 shows that closing the banner keeps the focus on the page'
kind: change
test-level: none
status: done
requirements: []
---

# QC34 T15 shows that closing the banner keeps the focus on the page

## Description

The close button of the banner of G-90 goes away with the banner. If it had the focus, the focus would fall to `<body>`, which G-85 forbids, and T15 did not ask for it to be shown.

## Objective

T15's Definition of Done asks that closing the banner leave the keyboard focus on an element of the page, never on `<body>`, and T15 names G-85.

## Justification

Principle 20 of the Quality Check (user experience over developer convenience), and G-85. The evidence, in G-90: "with a close button. It stays until the user closes it".

## Context

Found by the Quality Check of commit 3fd3654, reviewer D. It touches the task file of T15 only; G-85 already says what is required.

## Tradeoffs

The reviewer also asked that the banner be announced to assistive technology; that was left out, because prototype 2 has no care for assistive technology (section 1). Where the focus goes exactly is decided when T15 is built, within G-85.

## Definition of Done

- [x] T15's Definition of Done holds G-85 for closing the banner.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
