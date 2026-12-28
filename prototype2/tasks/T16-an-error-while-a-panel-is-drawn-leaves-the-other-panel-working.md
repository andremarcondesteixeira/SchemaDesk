---
code: T16
title: 'An error thrown while a panel is drawn leaves the other panel working, and warns the user'
kind: feature
test-level: acceptance
status: blocked
blocked-by: "the owner's decision: OQ-12, and whether this feature may be shown by an integration test, since no acceptance test can cause an error of drawing"
requirements: [A-23, G-90]
---

# T16 An error thrown while a panel is drawn leaves the other panel working

## Description

An error thrown while React draws a part of the page, or in an effect of it, is a bug like any other (A-23). React's root, with no error boundary, takes the whole page away for it. OQ-12 assumes an error boundary around each of the two panels.

## Objective

When an error is thrown while a panel is drawn, that panel shows `The navigation panel could not be drawn.` or `The main panel could not be drawn.` *(starting values)* in place of its content, the other panel keeps working, the error is written to the console, and the banner of G-90 is shown.

## Justification

A-23: an unexpected error does not stop the application, and the handler takes it from React's root (`onUncaughtError`, `onCaughtError`) too. OQ-12 says what the user sees in place of the panel, until the owner decides.

## Context

After T15, which connected the global error handler to the window, and left this out (see its Tradeoffs). It touches `gui/` (an error boundary around each panel), `main.tsx` (which gives `onCaughtError` and `onUncaughtError` of React's root to the handler), and the styles.

## Tradeoffs

- **No acceptance test can cause it.** T15's acceptance tests cause an unexpected error from outside the application, with a throw and a rejection that nothing catches. An error of drawing must happen inside a component, and no bug of the application is known to cause one; causing it from the test would need a way into the application that is there only for the test. So this feature would be shown by an integration test (the application, given a shell whose function throws, which an effect of a tree's view calls), and the methodology says that every feature starts with an acceptance test: that is the owner's to allow.
- With error boundaries, React gives the error it caught to `onCaughtError`, whose default only writes it to the console, so `main.tsx` connects it to the handler.

## Definition of Done

- [ ] An error thrown while one panel is drawn shows, in its place, that it could not be drawn, and the other panel keeps working.
- [ ] That error is written to the console, and shows the banner.
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
