/**
 * The reading of a tree from storage. It is generic over the type of the tree, so these tests read
 * trees that are plain words, which tell one reading from another.
 */
import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useTheReadingOfATree } from './the-reading-of-a-tree';

/** A reading whose answer the test gives when it wants, with `answer`. */
function aReadingAnsweredByTheTest(): { readonly readTheTree: () => Promise<string>; readonly answer: (tree: string) => Promise<void> } {
    let answerTheReading: (tree: string) => void = () => {};
    const theAnswer = new Promise<string>((resolve) => {
        answerTheReading = resolve;
    });
    return {
        readTheTree: () => theAnswer,
        answer: async (tree) => {
            await act(async () => answerTheReading(tree));
        },
    };
}

test('when the storage operation changes, the tree of the earlier reading, answered late, does not replace the later one', async () => {
    const earlierReading = aReadingAnsweredByTheTest();
    const laterReading = aReadingAnsweredByTheTest();
    const { result, rerender } = renderHook(({ readTheTree }) => useTheReadingOfATree(readTheTree), { initialProps: { readTheTree: earlierReading.readTheTree } });

    rerender({ readTheTree: laterReading.readTheTree });
    await laterReading.answer('the tree of the later reading');
    await earlierReading.answer('the tree of the earlier reading');

    expect(result.current).toEqual({ stage: 'read', tree: 'the tree of the later reading' });
});
