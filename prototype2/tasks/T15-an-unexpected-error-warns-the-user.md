---
code: T15
title: 'An unexpected error warns the user, and the application keeps running'
kind: feature
test-level: acceptance
status: todo
requirements: [A-23, G-90, G-85]
---

# T15 An unexpected error warns the user, and the application keeps running

## Description

A bug is the only thing that throws or rejects (A-23). When one happens, the application does not stop: a global error handler writes it to the console and warns the user with a banner.

## Objective

When an unexpected error happens, a banner above the panels says "Something unexpected went wrong, and what you just did may not have worked.", with a close button, and the application keeps working under it. There is one banner at most, and it stays until the user closes it.

## Justification

A-23 and G-90. The owner's words: "do not crash the application. Use a global error handler for unexpected errors and warn the user", and, of the warning, "A closable banner".

## Context

After T14, before T04. It touches `gui/` (the banner and the handler), `main.tsx` (which connects the handler to React's root and to the window), the styles, and the acceptance tests. The acceptance test makes the unexpected error happen from the test itself, with a throw and a rejection that nothing of the application catches, since no bug of the application is known to cause one.

## Tradeoffs

An error thrown while React draws a part of the page leaves that part with nothing to draw: OQ-12 says what is assumed until the owner decides. The handler connects to the window's `error` and `unhandledrejection` and to React's `onUncaughtError` and `onCaughtError`; the error boundaries that OQ-12 assumes are what keeps the rest of the page running after an error of drawing.

## Definition of Done

- [ ] A throw and a rejection that nothing catches each show the banner, once, and the application keeps working.
- [ ] Closing the banner removes it, and leaves the keyboard focus on an element of the page, never on `<body>` (G-85).
- [ ] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).
