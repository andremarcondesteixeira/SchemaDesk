/**
 * The view of the Schema tree, in the panel of the Schema layer: the view of a tree, given the
 * function of the shell that reads the Schema tree, and the words of the Schema tree.
 */
import type { ReactElement } from 'react';
import type { SchemaTreeShell } from '../../core/schema-layer/schema-tree-shell';
import { TreeView, type TheWordsOfATree } from './tree-view';

/**
 * The Schema tree, read through the core when the view is first drawn (ST-9), and shown in its
 * own words.
 *
 * @param props.schemaTreeShell The shell of the Schema tree, which it is read with.
 */
export function SchemaTreeView(props: { readonly schemaTreeShell: SchemaTreeShell }): ReactElement {
    return <TreeView readTheTree={props.schemaTreeShell.readTheSchemaTree} wordsOfTheTree={THE_WORDS_OF_THE_SCHEMA_TREE} />;
}

/** What the view says about the Schema tree (ST-9, G-35). */
const THE_WORDS_OF_THE_SCHEMA_TREE: TheWordsOfATree = {
    nameOfTheTreeInTheLog: { nameInTheLog: 'The Schema tree' },
    whileItIsBeingRead: { textShownToTheUser: 'Loading the schema items…' },
    onceItIsReadAndEmpty: { textShownToTheUser: 'No schema items yet.' },
    whenItCouldNotBeRead: { textShownToTheUser: 'The schema items could not be read.' },
};
