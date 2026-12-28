/**
 * The error reading the Schema tree (ST-9, A-22): what the `Err` of a reading of the Schema tree
 * holds, when the tree could not be read. The Data tree has its own (D-1).
 */
import type { Option } from '../option';
import type { ReasonATreeCouldNotBeRead } from '../reason-a-tree-could-not-be-read';

/**
 * The error reading the Schema tree: the reason it could not be read, if the repository gives one,
 * in words the user can read (ST-9).
 */
export type ErrorReadingTheSchemaTree = {
    /**
     * Says which tree could not be read, so that an error reading the Data tree is never accepted
     * where one reading the Schema tree is expected (D-1, D-15).
     */
    readonly whichTree: 'the Schema tree';
    /** Why the tree could not be read, in words the user can read, if the repository says why. */
    readonly reasonItCouldNotBeRead: Option<ReasonATreeCouldNotBeRead>;
};
