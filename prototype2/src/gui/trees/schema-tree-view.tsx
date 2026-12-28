/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import type { ReactElement } from 'react';
import type { SchemaTreeStorage } from '../../storage/tree-storage';
import { useTheReadingOfATree } from './the-reading-of-a-tree';

/**
 * The Schema tree, read from storage when the view is first drawn (ST-9). Until storage answers, it
 * says that the tree is loading; if storage fails, it says that the tree could not be read, and why
 * when storage says why.
 *
 * @param props.schemaTreeStorage The storage the Schema tree is read from.
 */
export function SchemaTreeView(props: { readonly schemaTreeStorage: SchemaTreeStorage }): ReactElement {
    const readingOfTheSchemaTree = useTheReadingOfATree(props.schemaTreeStorage.readTheSchemaTree, 'The Schema tree');
    switch (readingOfTheSchemaTree.stage) {
        case 'being read':
            return <p className="tree-message">Loading the schema items…</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">No schema items yet.</p>;
        case 'not read':
            return (
                <p className="tree-message">
                    {readingOfTheSchemaTree.reasonStorageGave === undefined
                        ? 'The schema items could not be read.'
                        : `The schema items could not be read. ${readingOfTheSchemaTree.reasonStorageGave}`}
                </p>
            );
    }
}
