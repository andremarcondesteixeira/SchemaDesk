---
code: T01
title: 'The application opens with its two panels side by side'
kind: feature
test-level: acceptance
status: done
requirements: [G-1, T-1, T-2, T-3, T-4, T-5, T-6, T-8, T-9, S-CSS-1, S-CSS-2, S-CSS-3, S-CSS-4, A-1, A-2, A-3, A-4, A-5, Q-2]
---

# T01 The application opens with its two panels side by side

## Description

The first feature of prototype 2: the page opens and shows its two panels side by side. It also brings in the project's tools, since nothing can be tested before they exist.

## Objective

Opening the page shows the navigation panel on the left and the main panel on the right, with the resize handle between them, and every tool of the project runs with one command.

## Justification

G-1 asks for the three columns; T-1 to T-9 and S-CSS-1 to S-CSS-4 ask for the technology and the styles; A-1 to A-5 for the architectural layers and their import rules; Q-2 for full coverage. Every later task needs all of this to exist.

## Context

The first top-level task: nothing is needed before it. Every later task builds on its tools, its page and its styles. Prototype 1's configurations, in git history (commit d57c388), are the starting point for the tools.

## Tradeoffs

The tools are set up before the first test can run, which is the only work of the project done before a test: a test needs the tools that run it. React's Vite plugin is not used (see T01.01), so React components do not reload in place during development.

## Definition of Done

- [x] The page opens in the browser with the navigation panel on the left and the main panel on the right.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- `tests/the-application-opens.spec.ts`: `opening the page shows the navigation panel on the left and the main panel on the right`

## Red

2026-12-28: Playwright: `expect(locator).toBeVisible() failed ... getByRole('navigation') ... element(s) not found`. The page had no navigation panel yet.

## Green

2026-12-28: passed, once T01.06 and T01.02 were green. Vitest suite (100 % coverage) and Playwright suite passed.
2026-12-28: with every nested task done (the last, T01.05, the Content-Security-Policy), the Vitest suite at 100 % coverage, the type check, the linter and the 15 acceptance tests passed.
2026-12-28: done again once T01.09 was done: the technical acceptance tests were replaced by stylelint and the review of the Quality Check; every suite passed, with 6 acceptance tests.

