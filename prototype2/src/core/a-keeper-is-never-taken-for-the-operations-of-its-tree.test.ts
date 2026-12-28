/**
 * The keeper of a tree is never accepted where the operations of that tree are expected (A-3): so
 * whatever keeps a tree can never be handed, in place of the core, to whoever talks to the core.
 *
 * This file is read by the type check: each `@ts-expect-error` line must be refused by TypeScript. If a
 * keeper ever became interchangeable with the operations, the line would be accepted, the
 * `@ts-expect-error` above it would be unused, and the type check would fail. The test itself only makes
 * the file part of the Vitest run.
 */
import { expect, test } from 'vitest';
import { THE_EMPTY_DATA_TREE } from './data-layer/data-tree';
import type { DataTreeKeeper, DataTreeOperations } from './data-layer/data-tree-operations';
import { THE_EMPTY_SCHEMA_TREE } from './schema-layer/schema-tree';
import type { SchemaTreeKeeper, SchemaTreeOperations } from './schema-layer/schema-tree-operations';

test('a keeper of the Schema tree is not its operations, and a keeper of the Data tree is not its operations', () => {
    const keeperOfTheSchemaTree: SchemaTreeKeeper = { readTheKeptSchemaTree: async () => THE_EMPTY_SCHEMA_TREE };
    const keeperOfTheDataTree: DataTreeKeeper = { readTheKeptDataTree: async () => THE_EMPTY_DATA_TREE };

    // @ts-expect-error a keeper of the Schema tree where the operations of the Schema tree are expected
    const keeperTakenForTheSchemaTreeOperations: SchemaTreeOperations = keeperOfTheSchemaTree;
    // @ts-expect-error a keeper of the Data tree where the operations of the Data tree are expected
    const keeperTakenForTheDataTreeOperations: DataTreeOperations = keeperOfTheDataTree;

    expect([keeperTakenForTheSchemaTreeOperations, keeperTakenForTheDataTreeOperations]).toHaveLength(2);
});
