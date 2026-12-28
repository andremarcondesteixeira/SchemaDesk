/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import { useEffect, useState, type ReactElement } from 'react';
import type { DataTreeStorage } from '../../storage/tree-storage';

/**
 * Where the reading of the Data tree is: still being read; read; or not read, because storage
 * failed, with the reason storage gave, or `undefined` when it gave none.
 */
type TheReadingOfTheDataTree =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read' }
    | { readonly stage: 'not read'; readonly reasonStorageGave: string | undefined };

/**
 * The Data tree, read from storage when the view is first drawn (ST-9). Until storage answers, it
 * says that the tree is loading; if storage fails, it says that the tree could not be read, and why
 * when storage says why. The whole failure is logged on the console, for the developer.
 *
 * @param props.dataTreeStorage The storage the Data tree is read from. Another storage reads the tree
 *     again, and the reading of the earlier one is then no longer wanted: what it gives is not shown.
 */
export function DataTreeView(props: { readonly dataTreeStorage: DataTreeStorage }): ReactElement {
    const [readingOfTheDataTree, setReadingOfTheDataTree] = useState<TheReadingOfTheDataTree>({ stage: 'being read' });
    const { readTheDataTree } = props.dataTreeStorage;
    useEffect(() => {
        // Once the storage changes, or the view is gone, this reading is no longer wanted: what it
        // gives late must not replace what the reading that came after it gave
        let theReadingIsStillWanted = true;
        const showIfTheReadingIsStillWanted = (whereTheReadingEnded: TheReadingOfTheDataTree): void => {
            if (theReadingIsStillWanted) {
                setReadingOfTheDataTree(whereTheReadingEnded);
            }
        };
        readTheDataTree().then(
            () => showIfTheReadingIsStillWanted({ stage: 'read' }),
            (failure: unknown) => {
                // The whole failure, its cause included, is kept for the developer, since the user
                // is shown only its message
                console.error('The Data tree could not be read from storage:', failure);
                // Storage is asked to fail with an Error, but a promise can fail with anything:
                // from anything else, no reason is taken
                showIfTheReadingIsStillWanted({ stage: 'not read', reasonStorageGave: failure instanceof Error ? failure.message : undefined });
            },
        );
        return () => {
            theReadingIsStillWanted = false;
        };
    }, [readTheDataTree]);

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
