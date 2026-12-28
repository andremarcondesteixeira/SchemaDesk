/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import type { ReactElement } from 'react';
import type { DataTreeOperations } from '../../core/data-layer/data-tree-operations';
import { useTheReadingOfATree } from './the-reading-of-a-tree';

/**
 * The Data tree, read through the core when the view is first drawn (ST-9). Until the tree is
 * read, it says that the tree is loading; if it cannot be read, it says so, and why when a reason
 * is given.
 *
 * @param props.dataTreeOperations The operations of the core that the Data tree is read with.
 */
export function DataTreeView(props: { readonly dataTreeOperations: DataTreeOperations }): ReactElement {
    const readingOfTheDataTree = useTheReadingOfATree(props.dataTreeOperations.readTheDataTree, 'The Data tree');
    switch (readingOfTheDataTree.stage) {
        case 'being read':
            return <p className="tree-message">Loading the data items…</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">No data items yet.</p>;
        case 'not read':
            return (
                <p className="tree-message">
                    {readingOfTheDataTree.reasonItCouldNotBeRead === undefined
                        ? 'The data items could not be read.'
                        : `The data items could not be read. ${readingOfTheDataTree.reasonItCouldNotBeRead}`}
                </p>
            );
    }
}
