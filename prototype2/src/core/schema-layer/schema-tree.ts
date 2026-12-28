/**
 * The tree of the Schema layer (D-1): its folders and its entries, each in exactly one folder (D-10).
 */

/**
 * The tree of the Schema layer. It holds no tree item yet: the folders and the entries come with
 * the first feature that adds one, so that every part of the type is asked for by a test.
 */
export type SchemaTree = {
    /**
     * Says which tree this is, so that a Data tree is never accepted where a Schema tree is
     * expected (D-1, D-15): two types with the same properties would otherwise be interchangeable.
     */
    readonly whichTree: 'the Schema tree';
};

/** The Schema tree with nothing in it, as it is before the user adds anything (ST-3). */
export const THE_EMPTY_SCHEMA_TREE: SchemaTree = { whichTree: 'the Schema tree' };
