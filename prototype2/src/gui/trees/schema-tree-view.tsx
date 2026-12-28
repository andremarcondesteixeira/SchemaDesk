/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import type { ReactElement } from 'react';
import type { SchemaTreeOperations } from '../../core/schema-layer/schema-tree-operations';
import { useTheReadingOfATree } from './the-reading-of-a-tree';

/**
 * The Schema tree, read through the core when the view is first drawn (ST-9). Until the tree is
 * read, it says that the tree is loading; if it cannot be read, it says so, and why when a reason
 * is given.
 *
 * @param props.schemaTreeOperations The operations of the core that the Schema tree is read with.
 */
export function SchemaTreeView(props: { readonly schemaTreeOperations: SchemaTreeOperations }): ReactElement {
    const readingOfTheSchemaTree = useTheReadingOfATree(props.schemaTreeOperations.readTheSchemaTree, 'The Schema tree');
    switch (readingOfTheSchemaTree.stage) {
        case 'being read':
            return <p className="tree-message">Loading the schema items…</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">No schema items yet.</p>;
        case 'not read':
            return (
                <p className="tree-message">
                    {readingOfTheSchemaTree.reasonItCouldNotBeRead === undefined
                        ? 'The schema items could not be read.'
                        : `The schema items could not be read. ${readingOfTheSchemaTree.reasonItCouldNotBeRead}`}
                </p>
            );
    }
}
