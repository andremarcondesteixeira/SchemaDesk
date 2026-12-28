/**
 * The tree of one application layer is never accepted where the other layer's tree is expected
 * (D-1, D-15).
 *
 * This file is read by the type check: each `@ts-expect-error` line must be refused by TypeScript. If the
 * two trees ever became interchangeable, the line would be accepted, the `@ts-expect-error` above it
 * would be unused, and the type check would fail. The test itself only makes the file part of the Vitest
 * run.
 */
import { expect, test } from 'vitest';
import { THE_EMPTY_DATA_TREE, type DataTree } from './data-layer/data-tree';
import { THE_EMPTY_SCHEMA_TREE, type SchemaTree } from './schema-layer/schema-tree';

test('a Data tree is not a Schema tree, and a Schema tree is not a Data tree', () => {
    // @ts-expect-error a Data tree where a Schema tree is expected
    const dataTreeTakenForTheSchemaTree: SchemaTree = THE_EMPTY_DATA_TREE;
    // @ts-expect-error a Schema tree where a Data tree is expected
    const schemaTreeTakenForTheDataTree: DataTree = THE_EMPTY_SCHEMA_TREE;

    expect([dataTreeTakenForTheSchemaTree, schemaTreeTakenForTheDataTree]).toHaveLength(2);
});
