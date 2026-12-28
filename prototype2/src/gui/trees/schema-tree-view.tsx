/**
 * The view of the Schema tree, in the panel of the Schema layer.
 */
import { useEffect, useState, type ReactElement } from 'react';
import type { SchemaTreeStorage } from '../../storage/tree-storage';

/**
 * Where the reading of the Schema tree is: still being read; read; or not read, because storage
 * failed, with the reason storage gave, or `undefined` when it gave none.
 */
type TheReadingOfTheSchemaTree =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read' }
    | { readonly stage: 'not read'; readonly reasonStorageGave: string | undefined };

/**
 * The Schema tree, read from storage when the view is first drawn (ST-9). Until storage answers, it
 * says that the tree is loading; if storage fails, it says that the tree could not be read, and why
 * when storage says why. The whole failure is logged on the console, for the developer.
 *
 * @param props.schemaTreeStorage The storage the Schema tree is read from. Another storage reads the tree
 *     again, and the reading of the earlier one is then no longer wanted: what it gives is not shown.
 */
export function SchemaTreeView(props: { readonly schemaTreeStorage: SchemaTreeStorage }): ReactElement {
    const [readingOfTheSchemaTree, setReadingOfTheSchemaTree] = useState<TheReadingOfTheSchemaTree>({ stage: 'being read' });
    const { readTheSchemaTree } = props.schemaTreeStorage;
    useEffect(() => {
        // Once the storage changes, or the view is gone, this reading is no longer wanted: what it
        // gives late must not replace what the reading that came after it gave
        let theReadingIsStillWanted = true;
        const showIfTheReadingIsStillWanted = (whereTheReadingEnded: TheReadingOfTheSchemaTree): void => {
            if (theReadingIsStillWanted) {
                setReadingOfTheSchemaTree(whereTheReadingEnded);
            }
        };
        readTheSchemaTree().then(
            () => showIfTheReadingIsStillWanted({ stage: 'read' }),
            (failure: unknown) => {
                // The whole failure, its cause included, is kept for the developer, since the user
                // is shown only its message
                console.error('The Schema tree could not be read from storage:', failure);
                // Storage is asked to fail with an Error, but a promise can fail with anything:
                // from anything else, no reason is taken
                showIfTheReadingIsStillWanted({ stage: 'not read', reasonStorageGave: failure instanceof Error ? failure.message : undefined });
            },
        );
        return () => {
            theReadingIsStillWanted = false;
        };
    }, [readTheSchemaTree]);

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
