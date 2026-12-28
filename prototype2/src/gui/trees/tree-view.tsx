/**
 * The view of a tree read through the core, the same for both trees (ST-9, D-4): it reads the tree
 * when it is first drawn, and says where the reading is, in the words of the tree it is given.
 * Each layer's view gives only its own words and its own function of the shell, so that how a
 * reading is shown is written once (principle 15). It is never written for a layer: it knows the
 * words it is given, and no layer.
 *
 * The reading of the core always resolves (A-22): to `Ok` with the tree, or to `Err` with the error
 * reading it. So the view matches on the two, and catches nothing.
 *
 * The file reads from the whole to its parts: the view, then what it knows of an error reading a
 * tree, then the words it is given, then the reading it shows, and last where a reading can be.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { none, some, type Option } from '../../core/option';
import type { ReasonATreeCouldNotBeRead } from '../../core/reason-a-tree-could-not-be-read';
import type { Result } from '../../core/result';

/**
 * A tree, read through the core when the view is first drawn. Until the tree is read, it says that
 * the tree is loading; if it cannot be read, it says so, and why when the reading gives a reason. A
 * tree holds no tree item yet, so a tree that was read says that it has nothing yet (G-35).
 *
 * @param props.readTheTree The function of the shell that reads the tree.
 * @param props.wordsOfTheTree What the view says about its tree.
 */
export function TreeView(props: { readonly readTheTree: () => Promise<Result<unknown, ErrorReadingATree>>; readonly wordsOfTheTree: TheWordsOfATree }): ReactElement {
    const readingOfTheTree = useTheReadingOfATree(props.readTheTree, props.wordsOfTheTree.nameOfTheTreeInTheLog);
    switch (readingOfTheTree.stage) {
        case 'being read':
            return <p className="tree-message">{props.wordsOfTheTree.whileItIsBeingRead.textShownToTheUser}</p>;
        case 'read':
            // The tree can hold no tree item yet, so a tree that was read is an empty one
            return <p className="tree-message">{props.wordsOfTheTree.onceItIsReadAndEmpty.textShownToTheUser}</p>;
        case 'not read': {
            const { textShownToTheUser } = props.wordsOfTheTree.whenItCouldNotBeRead;
            return (
                <p className="tree-message">
                    {readingOfTheTree.reasonItCouldNotBeRead.match({
                        some: (reason) => `${textShownToTheUser} ${reason.inWordsTheUserCanRead}`,
                        none: () => textShownToTheUser,
                    })}
                </p>
            );
        }
    }
}

/**
 * What the view of a tree knows of the error reading it: only the reason it could not be read,
 * which it shows. The error reading each tree is one, so that the view is written for no layer
 * (D-4).
 */
type ErrorReadingATree = { readonly reasonItCouldNotBeRead: Option<ReasonATreeCouldNotBeRead> };

/**
 * What the view of a tree says about its tree, all in one record, given by the view of each layer.
 * The words the user reads are those of ST-9 and G-35.
 */
export type TheWordsOfATree = {
    /** The tree, as the log names it when the reading fails, such as "The Schema tree". */
    readonly nameOfTheTreeInTheLog: TheNameOfATreeInTheLog;
    /** What the view says while the tree is being read, such as "Loading the schema items…". */
    readonly whileItIsBeingRead: ATextShownToTheUser;
    /** What the view says once the tree is read, and has nothing in it, such as "No schema items yet.". */
    readonly onceItIsReadAndEmpty: ATextShownToTheUser;
    /**
     * What the view says when the tree could not be read, such as "The schema items could not be
     * read.". The reason, when the reading gives one, follows it, after a space.
     */
    readonly whenItCouldNotBeRead: ATextShownToTheUser;
};

/** The name of a tree in the log, for the developer: never shown to the user. */
type TheNameOfATreeInTheLog = { readonly nameInTheLog: string };

/** A text that the view shows the user, as it is to be read on the screen. */
type ATextShownToTheUser = { readonly textShownToTheUser: string };

/**
 * Reads a tree when the component that calls it is first drawn, and gives where the reading is.
 * A tree holds no tree item yet, so what the reading gives is not kept.
 *
 * @param readTheTree The function of the shell that reads the tree. Another function reads the
 *     tree again: the tree is being read until the new function answers, and the reading of the
 *     earlier one is no longer wanted, so what it gives is not shown.
 * @param nameOfTheTreeInTheLog The tree, as the log names it when the reading fails. The reading
 *     depends on its text, not on the record that holds it, so that a record made anew with the
 *     same name does not read the tree again.
 * @returns Where the reading is. When the reading gives an error, the whole error is logged on the
 *     console, for the developer, with the tree it is about.
 */
function useTheReadingOfATree(readTheTree: () => Promise<Result<unknown, ErrorReadingATree>>, nameOfTheTreeInTheLog: TheNameOfATreeInTheLog): TheReadingOfATree {
    const { nameInTheLog } = nameOfTheTreeInTheLog;
    // How the latest reading ended, with the function it was made with, if one has ended: the
    // reading of any other function, a new one, has not ended yet, so it is being read
    const [endOfTheReading, setEndOfTheReading] = useState<Option<{ readonly ofTheFunction: typeof readTheTree; readonly whereItEnded: TheReadingOfATree }>>(none);
    useEffect(() => {
        // Once the function changes, or the view is gone, this reading is no longer wanted: what
        // it gives late must not replace what the reading that came after it gave
        let theReadingIsStillWanted = true;
        // The promise never rejects (A-22); one that did would be a bug, which is left to the
        // handler of unexpected errors, and not taken for a tree that could not be read
        readTheTree().then((resultOfTheReading) => {
            const whereTheReadingEnded = resultOfTheReading.match<TheReadingOfATree>({
                ok: () => ({ stage: 'read' }),
                err: (errorReadingTheTree) => {
                    // The whole error is kept for the developer, since the user is shown only its
                    // reason
                    console.error(`${nameInTheLog} could not be read:`, errorReadingTheTree);
                    return { stage: 'not read', reasonItCouldNotBeRead: errorReadingTheTree.reasonItCouldNotBeRead };
                },
            });
            if (theReadingIsStillWanted) {
                setEndOfTheReading(some({ ofTheFunction: readTheTree, whereItEnded: whereTheReadingEnded }));
            }
        });
        return () => {
            theReadingIsStillWanted = false;
        };
    }, [readTheTree, nameInTheLog]);
    return endOfTheReading
        .andThen((end) => (end.ofTheFunction === readTheTree ? some(end.whereItEnded) : none<TheReadingOfATree>()))
        .unwrapOr({ stage: 'being read' });
}

/**
 * Where the reading of a tree is: still being read; read; or not read, with the reason it could not
 * be read, if the reading gives one, which the user is shown.
 */
type TheReadingOfATree =
    | { readonly stage: 'being read' }
    | { readonly stage: 'read' }
    | { readonly stage: 'not read'; readonly reasonItCouldNotBeRead: Option<ReasonATreeCouldNotBeRead> };
