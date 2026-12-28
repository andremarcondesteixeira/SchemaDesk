/**
 * The reading of a tree, through the core, as a view sees it: being read, then read or not read
 * (ST-9). It is the same for both trees, so it has one place, and is never written for a layer (D-4).
 */
import { useEffect, useState } from 'react';

/**
 * Where the reading of a tree is: still being read; read; or not read, with the reason it could not
 * be read, or `undefined` when no reason was given.
 */
export type TheReadingOfATree =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read' }
    | { readonly stage: 'not read'; readonly reasonItCouldNotBeRead: string | undefined };

/**
 * Reads a tree when the component that calls it is first drawn, and gives where the reading is.
 * A tree holds no tree item yet, so what the reading gives is not kept.
 *
 * @param readTheTree The operation of the core that reads the tree. Another operation reads the
 *     tree again: the tree is being read until the new operation answers, and the reading of the
 *     earlier one is no longer wanted, so what it gives is not shown.
 * @param nameOfTheTreeInTheLog The tree, as the log names it when the reading fails, such as
 *     "The Schema tree".
 * @returns Where the reading is. When the reading fails, the whole failure is logged on the
 *     console, for the developer, and the reason given to the view is the message of the Error the
 *     operation failed with: the operation is asked to fail with an Error, but a promise can fail
 *     with anything, and from anything else no reason is taken.
 */
export function useTheReadingOfATree(readTheTree: () => Promise<unknown>, nameOfTheTreeInTheLog: string): TheReadingOfATree {
    // How the latest reading ended, with the operation it was made with: the reading of any other
    // operation, a new one, has not ended yet, so it is being read
    const [endOfTheReading, setEndOfTheReading] = useState<{ readonly ofTheOperation: () => Promise<unknown>; readonly whereItEnded: TheReadingOfATree } | undefined>(undefined);
    useEffect(() => {
        // Once the operation changes, or the view is gone, this reading is no longer wanted: what
        // it gives late must not replace what the reading that came after it gave
        let theReadingIsStillWanted = true;
        const showIfTheReadingIsStillWanted = (whereTheReadingEnded: TheReadingOfATree): void => {
            if (theReadingIsStillWanted) {
                setEndOfTheReading({ ofTheOperation: readTheTree, whereItEnded: whereTheReadingEnded });
            }
        };
        readTheTree().then(
            () => showIfTheReadingIsStillWanted({ stage: 'read' }),
            (failure: unknown) => {
                // The whole failure, its cause included, is kept for the developer, since the user
                // is shown only its message
                console.error(`${nameOfTheTreeInTheLog} could not be read:`, failure);
                showIfTheReadingIsStillWanted({ stage: 'not read', reasonItCouldNotBeRead: failure instanceof Error ? failure.message : undefined });
            },
        );
        return () => {
            theReadingIsStillWanted = false;
        };
    }, [readTheTree, nameOfTheTreeInTheLog]);
    return endOfTheReading?.ofTheOperation === readTheTree ? endOfTheReading.whereItEnded : { stage: 'being read' };
}
