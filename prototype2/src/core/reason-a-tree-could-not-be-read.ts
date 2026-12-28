/**
 * The reason a tree could not be read (ST-9): what the error reading a tree holds when the
 * repository says why, in words the user can read. It has a type of its own, not a bare text, so
 * that no other text (a path, a trace for the developer) is taken for words the user can read. It
 * holds nothing of a layer, so the error reading each tree holds the same, as with `Result` and
 * `Option` (D-4).
 */

/** Why a tree could not be read, in words the user can read, as the repository gave them. */
export type ReasonATreeCouldNotBeRead = { readonly inWordsTheUserCanRead: string };
