---
code: T15
title: 'An unexpected error warns the user, and the application keeps running'
kind: feature
test-level: acceptance
status: done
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

After T14, before T04. It touches `gui/` (the banner and the handler), `main.tsx` (which connects the handler to the window), the styles, and the acceptance tests. The acceptance test makes the unexpected error happen from the test itself, with a throw and a rejection that nothing of the application catches, since no bug of the application is known to cause one.

## Tradeoffs

- **The handler is the GUI's, and holds whether the banner is shown.** It is `gui/unexpected-errors/global-error-handler.ts`: it writes each unexpected error to the console and shows the banner. The banner reads it through React's `useSyncExternalStore`, so that an error that happens before the banner is first drawn is not missed. `main.tsx` creates it, connects it to the window, and gives it to the application (A-4).
- **The window, not React's root, for now.** The handler is connected to the window's `error` and `unhandledrejection`. React's root gives an error thrown while it draws to `onUncaughtError`, whose default reports it to the window, where the handler takes it; `onCaughtError` is called only by an error boundary, and there is none yet. The error boundaries that OQ-12 assumes, and `onCaughtError` with them, are T16: an error of drawing cannot be caused from an acceptance test, since no bug of the application causes one, and a feature without an acceptance test is the owner's to allow.
- **Nothing is kept from the browser's own report.** The browser also writes an error that nothing catches on the console; the handler writes it again, as A-23 says, with no `preventDefault` to keep the console to one line, which no test asks for.
- **A new row of the page grid.** The banner is the first row of the grid, across its three columns; the panels are the second. With no banner, the first row has no height, so the page looks as before (G-1).
- **The focus when the banner is closed.** The specification does not say where it goes. OQ-13 assumes that it goes back to what had it before the close button got it, as G-85 asks, so that a user who went up to the banner from a tree goes back there. When nothing had it, nothing has it after: the focus was not lost, since it was nowhere.
- **The close button** shows "×" and is named "Close" *(starting value)*.

## Definition of Done

- [x] An error and a rejection that nothing catches each show the banner, above the panels, once, and the application keeps working.
- [x] Closing the banner removes it, and gives the keyboard focus back to what had it before the close button, so that it is not lost to `<body>` (G-85, OQ-13).
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `tests/unexpected-errors.spec.ts`
- Names: `an error that nothing catches shows the banner above the panels, and the application keeps working`; `a rejection that nothing catches shows the banner too, and another unexpected error leaves the one banner as it is`; `closing the banner removes it, and gives the keyboard focus back to what had it`; `the page with the banner looks as its baseline image`

## Red

2026-12-28: the first test failed on `expect(locator).toContainText(expected) failed`, waiting for `getByRole('alert')`, before any code of T15 was written. The next three were written once the first was green, and the first three passed at once; each was seen failing with the code broken on purpose, and the break undone:

- The window's `unhandledrejection` left unconnected in `main.tsx`: the second test failed on `Expected substring: "Something unexpected went wrong, …"`, `element(s) not found`.
- The banner drawn twice by the application: it failed on `strict mode violation: getByRole('alert') resolved to 2 elements`.
- The close button made to keep nothing of what had the focus: the third test failed on `expect(locator).toBeFocused() failed`, `Received: inactive`.
- The snapshot: its first run wrote the baseline, which was looked at. It showed the warning above the three columns, across the page, with the close button at the end of its line, and the panels under it as before. The cross was then made larger (`--size-of-a-close-cross`, 1.5rem), so that it is easy to hit, and the baseline written again and looked at. With the color of the warning changed on purpose (`--color-of-a-warning` to a hue of 150), it failed on `41216 pixels (ratio 0.05 of all image pixels) are different`.

## Green

2026-12-28: the four tests passed. Every suite passed (`npm test`: the type check, oxlint, stylelint, Vitest with coverage 100%, and Playwright), and the snapshots of the page as it opens were unchanged: with no banner, its row has no height.

## Notes

- The error boundaries of OQ-12, and React's `onCaughtError` with them, are T16, blocked on the owner's decision (see its Tradeoffs).
- OQ-13 was added to the specification, with what is assumed of the focus once the banner is closed.
