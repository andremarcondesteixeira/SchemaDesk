/**
 * The view of a tree read through the core, the same for both trees (ST-9, D-4): it reads the tree
 * when it is first drawn, and says where the reading is, in the words of the tree it is given.
 * Each layer's view gives only its own words and its own operation, so that how a reading is shown
 * is written once (principle 15). It is never written for a layer: it knows the words it is given,
 * and no layer.
 *
 * The file reads from the whole to its parts: the view, then the words it is given, then the
 * reading it shows, and last where a reading can be.
 */
import { useEffect, useState, type ReactElement } from 'react';

/**
 * A tree, read through the core when the view is first drawn. Until the tree is read, it says that
 * the tree is loading; if it cannot be read, it says so, and why when a reason is given. A tree
 * holds no tree item yet, so a tree that was read says that it has nothing yet (G-35).
 *
 * @param props.readTheTree The operation of the core that reads the tree.
 * @param props.wordsOfTheTree What the view says about its tree.
 */
export function TreeView(props: { readonly readTheTree: () => Promise<unknown>; readonly wordsOfTheTree: TheWordsOfATree }): ReactElement {
    const readingOfTheTree = useTheReadingOfATree(props.readTheTree, props.wordsOfTheTree.nameOfTheTreeInTheLog);
    switch (readingOfTheTree.stage) {
        case 'being read':
            return <p className="tree-message">{props.wordsOfTheTree.whileItIsBeingRead}</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">{props.wordsOfTheTree.onceItIsReadAndEmpty}</p>;
        case 'not read':
            return (
                <p className="tree-message">
                    {readingOfTheTree.reasonItCouldNotBeRead === undefined
                        ? props.wordsOfTheTree.whenItCouldNotBeRead
                        : `${props.wordsOfTheTree.whenItCouldNotBeRead} ${readingOfTheTree.reasonItCouldNotBeRead}`}
                </p>
            );
    }
}

/**
 * What the view of a tree says about its tree, all in one record, given by the view of each layer.
 * The words the user reads are those of ST-9 and G-35.
 */
export type TheWordsOfATree = {
    /** The tree, as the log names it when the reading fails, such as "The Schema tree". */
    readonly nameOfTheTreeInTheLog: string;
    /** What the view says while the tree is being read, such as "Loading the schema items…". */
    readonly whileItIsBeingRead: string;
    /** What the view says once the tree is read, and has nothing in it, such as "No schema items yet.". */
    readonly onceItIsReadAndEmpty: string;
    /**
     * What the view says when the tree could not be read, such as "The schema items could not be
     * read.". The reason, when one is given, follows it, after a space.
     */
    readonly whenItCouldNotBeRead: string;
};

/**
 * Reads a tree when the component that calls it is first drawn, and gives where the reading is.
 * A tree holds no tree item yet, so what the reading gives is not kept.
 *
 * @param readTheTree The operation of the core that reads the tree. Another operation reads the
 *     tree again: the tree is being read until the new operation answers, and the reading of the
 *     earlier one is no longer wanted, so what it gives is not shown.
 * @param nameOfTheTreeInTheLog The tree, as the log names it when the reading fails. It is taken
 *     from the words of the tree, rather than the whole record, so that a record made anew with the
 *     same words does not read the tree again.
 * @returns Where the reading is. When the reading fails, the whole failure is logged on the
 *     console, for the developer, and the reason given to the view is the message of the Error the
 *     operation failed with: the operation is asked to fail with an Error, but a promise can fail
 *     with anything, and from anything else no reason is taken.
 */
function useTheReadingOfATree(readTheTree: () => Promise<unknown>, nameOfTheTreeInTheLog: TheWordsOfATree['nameOfTheTreeInTheLog']): TheReadingOfATree {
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

/**
 * Where the reading of a tree is: still being read; read; or not read, with the reason it could not
 * be read, or `undefined` when no reason was given.
 */
type TheReadingOfATree =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read' }
    | { readonly stage: 'not read'; readonly reasonItCouldNotBeRead: string | undefined };
