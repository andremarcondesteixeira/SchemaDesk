/**
 * The view of the Schema tree, in the panel of the Schema layer: the view of a tree, given the
 * operation of the core that reads the Schema tree, and the words of the Schema tree.
 */
import type { ReactElement } from 'react';
import type { SchemaTreeOperations } from '../../core/schema-layer/schema-tree-operations';
import { TreeView, type TheWordsOfATree } from './tree-view';

/**
 * The Schema tree, read through the core when the view is first drawn (ST-9), and shown in its
 * own words.
 *
 * @param props.schemaTreeOperations The operations of the core that the Schema tree is read with.
 */
export function SchemaTreeView(props: { readonly schemaTreeOperations: SchemaTreeOperations }): ReactElement {
    return <TreeView readTheTree={props.schemaTreeOperations.readTheSchemaTree} wordsOfTheTree={THE_WORDS_OF_THE_SCHEMA_TREE} />;
}

/** What the view says about the Schema tree (ST-9, G-35). */
const THE_WORDS_OF_THE_SCHEMA_TREE: TheWordsOfATree = {
    nameOfTheTreeInTheLog: 'The Schema tree',
    whileItIsBeingRead: 'Loading the schema items…',
    onceItIsReadAndEmpty: 'No schema items yet.',
    whenItCouldNotBeRead: 'The schema items could not be read.',
};
