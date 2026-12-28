/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import type { ReactElement } from 'react';
import type { DataTreeStorage } from '../../storage/tree-storage';
import { useTheReadingOfATree } from './the-reading-of-a-tree';

/**
 * The Data tree, read from storage when the view is first drawn (ST-9). Until storage answers, it
 * says that the tree is loading; if storage fails, it says that the tree could not be read, and why
 * when storage says why.
 *
 * @param props.dataTreeStorage The storage the Data tree is read from.
 */
export function DataTreeView(props: { readonly dataTreeStorage: DataTreeStorage }): ReactElement {
    const readingOfTheDataTree = useTheReadingOfATree(props.dataTreeStorage.readTheDataTree, 'The Data tree');
    switch (readingOfTheDataTree.stage) {
        case 'being read':
            return <p className="tree-message">Loading the data items…</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">No data items yet.</p>;
        case 'not read':
            return (
                <p className="tree-message">
                    {readingOfTheDataTree.reasonStorageGave === undefined
                        ? 'The data items could not be read.'
                        : `The data items could not be read. ${readingOfTheDataTree.reasonStorageGave}`}
                </p>
            );
    }
}
