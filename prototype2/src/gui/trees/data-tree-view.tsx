/**
 * The view of the Data tree, in the panel of the Data layer: the view of a tree, given the
 * operation of the core that reads the Data tree, and the words of the Data tree.
 */
import type { ReactElement } from 'react';
import type { DataTreeOperations } from '../../core/data-layer/data-tree-operations';
import { TreeView, type TheWordsOfATree } from './tree-view';

/**
 * The Data tree, read through the core when the view is first drawn (ST-9), and shown in its own
 * words.
 *
 * @param props.dataTreeOperations The operations of the core that the Data tree is read with.
 */
export function DataTreeView(props: { readonly dataTreeOperations: DataTreeOperations }): ReactElement {
    return <TreeView readTheTree={props.dataTreeOperations.readTheDataTree} wordsOfTheTree={THE_WORDS_OF_THE_DATA_TREE} />;
}

/** What the view says about the Data tree (ST-9, G-35). */
const THE_WORDS_OF_THE_DATA_TREE: TheWordsOfATree = {
    nameOfTheTreeInTheLog: { nameInTheLog: 'The Data tree' },
    whileItIsBeingRead: { textShownToTheUser: 'Loading the data items…' },
    onceItIsReadAndEmpty: { textShownToTheUser: 'No data items yet.' },
    whenItCouldNotBeRead: { textShownToTheUser: 'The data items could not be read.' },
};
