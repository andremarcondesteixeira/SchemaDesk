/**
 * The reason a tree could not be read has a type of its own (ST-9): the error reading either tree
 * refuses a bare text in its place, which might as well be a path or a trace for the developer.
 *
 * This file is read by the type check: each `@ts-expect-error` line must be refused by TypeScript.
 * If a bare text were accepted again, the `@ts-expect-error` above it would be unused, and the type
 * check would fail. The test itself only makes the file part of the Vitest run.
 */
import { expect, test } from 'vitest';
import type { ErrorReadingTheDataTree } from './data-layer/error-reading-the-data-tree';
import { some } from './option';
import type { ErrorReadingTheSchemaTree } from './schema-layer/error-reading-the-schema-tree';

test('the error reading either tree refuses a bare text for the reason it could not be read', () => {
    // @ts-expect-error a bare text is not the reason the Schema tree could not be read
    const errorReadingTheSchemaTree: ErrorReadingTheSchemaTree = { whichTree: 'the Schema tree', reasonItCouldNotBeRead: some('The disk is full.') };
    // @ts-expect-error a bare text is not the reason the Data tree could not be read
    const errorReadingTheDataTree: ErrorReadingTheDataTree = { whichTree: 'the Data tree', reasonItCouldNotBeRead: some('The disk is full.') };

    expect([errorReadingTheSchemaTree, errorReadingTheDataTree]).toHaveLength(2);
});
