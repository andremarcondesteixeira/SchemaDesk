---
code: QC31
title: 'The core declares the repository of each tree, and the GUI knows no repository'
kind: change
test-level: check
status: done
requirements: [A-1, A-2, A-3, A-5]
---

# QC31 The core declares the repository of each tree, and the GUI knows no repository

## Description

QC26 named the port that the core declares for whatever keeps a tree a "keeper": a term that the owner never gave, put into the specification, the READMEs and the code. And the GUI knew those ports: its integration test imported them and made the core's operations from them.

## Objective

The port is named "repository", the owner's term: `SchemaTreeRepository` and `DataTreeRepository`, each in a file of the core of its own (`schema-tree-repository.ts`, `data-tree-repository.ts`), each reading its tree whole (`readTheWholeSchemaTree`, `readTheWholeDataTree`, after ST-9). The linter refuses any import of a repository from `gui/`, and nothing in `gui/` names a repository.

## Justification

The owner's words: "do not add new terms to the glossary without asking me first. You introduced "keeper"", then "use "Repository"", and "be aware that the GUI should not know about repositories". Principles 24 (Ubiquitous Language) and 30 (the architectural layers follow Inversion of Control, strictly).

## Context

Asked by the owner on 2026-12-28, after QC26 (commit 2ae8bf7). The earlier task files keep the word "keeper", as the record of how the work was done.

## Tradeoffs

The operation of a repository is named after ST-9 ("each tree is read whole"), rather than "kept", which echoed the dropped term; it still differs from the core's `readTheSchemaTree`, so that a repository is never accepted where the operations are expected. A repository is in a file of its own, so that the linter can refuse it in `gui/` while the GUI still imports the operations. The GUI's integration test gives the application fake operations of the core, and no longer brings the real core in: the core's own tests show that the operations read the repository.

## Definition of Done

- [x] No word "keeper" outside the task files.
- [x] The linter refuses an import of a repository from `gui/`, and nothing in `gui/` names one.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `oxlint.config.ts`
- Name: the override of `src/gui/**` refuses `**/*-tree-repository`

## Red

2026-12-28: before the rule, the linter accepted `src/gui/application.integration.test.tsx`, which imported `../core/schema-layer/schema-tree-repository` and `../core/data-layer/data-tree-repository`.

## Green

2026-12-28: with the GUI's integration test giving the application fake operations of the core, the linter accepts every file. Type check, linter and stylelint passed; Vitest suite passed (40 tests), coverage 100%; Playwright suite passed (15 tests). `git grep -i keeper` finds nothing outside the task files, and `git grep -i repositor` nothing in `src/gui`.
