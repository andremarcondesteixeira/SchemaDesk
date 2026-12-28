---
code: QC26
title: 'The GUI talks to the core only, and storage serves the core only: neither knows the other'
kind: change
test-level: check
status: done
requirements: [A-1, A-2, A-3, A-4, A-5]
---

# QC26 The GUI talks to the core only, and storage serves the core only: neither knows the other

## Description

The GUI imports the storage interface (`SchemaTreeStorage`, `DataTreeStorage`, `TreeStorage`), is handed the in-memory storage object at runtime, and names storage in its props, its comments, its log message and its test names. Storage declares the interface the others depend on, and names the GUI in its comments. The core's READMEs name storage.

## Objective

The core declares, in its own words, what it needs from whatever keeps each tree (a keeper of the Schema tree, a keeper of the Data tree), and what it lets the rest of the application do with each tree (the operations of the Schema tree, the operations of the Data tree). Storage implements the keepers and knows the core only. The GUI is given the operations of the core and knows the core only. Only `src/main.tsx` knows every layer: it creates the in-memory storage, gives it to the core, and gives the GUI what the core gives back. The linter refuses any import of `storage/` from `gui/`, and no name or text of a layer names a layer it must not know.

## Justification

Principle 30 (the architectural layers follow Inversion of Control, strictly), in the owner's words: "The GUI module of the prototype, in the trees folder, has knowledge about the storage layer. this should not happen, not even in comments", and "The gui talks to the core only." Evidence: `import type { SchemaTreeStorage } from '../../storage/tree-storage';` in `prototype2/src/gui/trees/schema-tree-view.tsx:5`, `<Application treeStorage={createAnInMemoryTreeStorage()} />` in `prototype2/src/main.tsx`, and `console.error(`${nameOfTheTreeInTheLog} could not be read from storage:`, failure)` in `prototype2/src/gui/trees/the-reading-of-a-tree.ts`.

## Context

Reported by the owner on 2026-12-28, when principle 30 was added to the Quality Check (commit 4c65e6c). The owner decided the architecture, so requirements A-1 to A-5, A-12, ST-7, ST-9, the diagram of section 5 and the folders of section 8 of the specification are reworded with it. Done before QC24 and QC25, which rework the same views.

## Tradeoffs

- The core's operations call the keeper through a function of their own, never by handing on the keeper's function: otherwise the GUI would hold, at runtime, a function of storage.
- The operation of a keeper and the operation of the core have different names (`readTheKeptSchemaTree`, `readTheSchemaTree`), so that the compiler refuses a keeper where the core's operations are expected: storage can never be handed to the GUI by mistake, since both are plain records of functions.
- The core's operations only hand on what the keeper gives, for now. They are the place where the rules of the core will go, when a feature brings one.
- How a failed reading is shown, and logged, stays in the GUI: this task moves no rule.

## Definition of Done

- [x] The linter refuses an import of `storage/` from `gui/`.
- [x] The core declares the keepers and the operations of both trees, with unit tests (QC26.01).
- [x] The log of a failed reading does not name storage (QC26.02).
- [x] No name, comment or README of `gui/` names storage, none of `storage/` names the GUI, and none of `core/` names either.
- [x] The specification and the READMEs say how the layers fit together now.
- [x] The common items of the Definition of Done hold ([README](README.md#the-common-items-of-the-definition-of-done)).

## Test

- File: `oxlint.config.ts`
- Name: the override of `src/gui/**` refuses `**/storage` and `**/storage/**`
- File: `src/core/a-keeper-is-never-taken-for-the-operations-of-its-tree.test.ts`
- Name: `a keeper of the Schema tree is not its operations, and a keeper of the Data tree is not its operations`

## Red

2026-12-28, the linter: before the rule, `npm run check` accepted the five files of `gui/` that imported `storage/tree-storage`. With the rule, it refused them: `'../../storage/tree-storage' import is restricted from being used by a pattern. help: gui/ imports core/ only: it talks to the core, and is given what the core offers (A-3).` (`application.tsx`, `application.test.tsx`, `application.integration.test.tsx`, `schema-tree-view.tsx`, `data-tree-view.tsx`).

2026-12-28, the type check: with the operation of each keeper renamed on purpose to the name of the core's operation (`readTheSchemaTree`, `readTheDataTree`), it gave `TS2578: Unused '@ts-expect-error' directive` on both lines; the names were then put back.

## Green

2026-12-28: the linter accepts every file, now that no file of `gui/` imports `storage/`; the type check refuses both lines. Type check, linter and stylelint passed; Vitest suite passed (42 tests), coverage 100%; Playwright suite passed (15 tests). `git grep -i storage` finds nothing in `src/gui` or `src/core`, and `git grep -i "gui\|view\|screen"` nothing in `src/storage`.

## Notes

The specification was reworded with the owner's decision: the diagram of section 5, A-1 to A-4, A-12, ST-7, ST-9 and the folders of section 8. `src/storage/tree-storage.ts` is gone: the keepers it declared are now declared by the core.
The type test `a-keeper-is-never-taken-for-the-operations-of-its-tree.test.ts` was removed by QC27, at the owner's word: it was a useless test. The keeper and the operations keep their different names.
