/**
 * The reading of a tree from storage, as a view sees it: being read, then read or not read (ST-9).
 * It is the same for both trees, so it is written once, generic over the type of the tree, never over a
 * layer (D-4).
 */
import { useEffect, useState } from 'react';

/**
 * Where the reading of a tree is: still being read; read, with the tree that was read; or not read,
 * because storage failed, with the reason storage gave, or `undefined` when it gave none.
 */
export type TheReadingOfATree<Tree> =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read'; readonly tree: Tree }
    | { readonly stage: 'not read'; readonly reasonStorageGave: string | undefined };

/**
 * Reads a tree when the component that calls it is first drawn, and gives where the reading is.
 *
 * @param readTheTree The operation of storage that reads the tree. A new operation reads the tree
 *     again, and the reading of the earlier one is then no longer wanted: its tree is not shown.
 * @returns Where the reading is: `being read` until storage answers, then `read`, with the tree, or
 *     `not read`, with the message of the Error storage failed with. Storage is asked to fail with
 *     an Error, but a promise can fail with anything: from anything else, no reason is taken.
 */
export function useTheReadingOfATree<Tree>(readTheTree: () => Promise<Tree>): TheReadingOfATree<Tree> {
    const [readingOfTheTree, setReadingOfTheTree] = useState<TheReadingOfATree<Tree>>({ stage: 'being read' });
    useEffect(() => {
        // Once the operation changes, or the component is gone, this reading is no longer wanted:
        // a tree it gives late must not replace the tree of the reading that came after it
        let theReadingIsStillWanted = true;
        const showIfTheReadingIsStillWanted = (whereTheReadingEnded: TheReadingOfATree<Tree>): void => {
            if (theReadingIsStillWanted) {
                setReadingOfTheTree(whereTheReadingEnded);
            }
        };
        readTheTree().then(
            (tree) => showIfTheReadingIsStillWanted({ stage: 'read', tree }),
            (failure: unknown) => showIfTheReadingIsStillWanted({ stage: 'not read', reasonStorageGave: failure instanceof Error ? failure.message : undefined }),
        );
        return () => {
            theReadingIsStillWanted = false;
        };
    }, [readTheTree]);
    return readingOfTheTree;
}
