/**
 * The view of the Data tree, in the panel of the Data layer. Its reading resolves to `Ok` with
 * the tree, or to `Err` with the error reading it, and never rejects (A-22).
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../../core/data-layer/data-tree';
import type { DataTreeOperations } from '../../core/data-layer/data-tree-operations';
import type { ErrorReadingTheDataTree } from '../../core/data-layer/error-reading-the-data-tree';
import { none, some } from '../../core/option';
import { err, ok } from '../../core/result';
import { DataTreeView } from './data-tree-view';

test('once the Data tree is read, an empty one says that it has nothing yet', async () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => ok(THE_EMPTY_DATA_TREE) }} />);

    expect(await screen.findByText('No data items yet.')).toBeDefined();
});

test('while the Data tree is being read, it says that it is loading', () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});

test('when the reading of the Data tree gives an error with a reason, it says that the tree could not be read, and why', async () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => err({ whichTree: 'the Data tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) }) }} />);

    expect(await screen.findByText('The data items could not be read. The disk is full.')).toBeDefined();
});

test('when the reading of the Data tree gives an error with no reason, it says so alone', async () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => err({ whichTree: 'the Data tree', reasonItCouldNotBeRead: none() }) }} />);

    expect(await screen.findByText('The data items could not be read.')).toBeDefined();
});

test('given other operations, an error of the earlier ones, answered late, does not replace the Data tree the later ones read', async () => {
    let giveTheEarlierReading: (resultOfTheReading: Awaited<ReturnType<DataTreeOperations['readTheDataTree']>>) => void = () => {};
    const earlierOperations: DataTreeOperations = { readTheDataTree: () => new Promise((resolve) => {
        giveTheEarlierReading = resolve;
    }) };
    const { rerender } = render(<DataTreeView dataTreeOperations={earlierOperations} />);

    rerender(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => ok(THE_EMPTY_DATA_TREE) }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();
    await act(async () => giveTheEarlierReading(err({ whichTree: 'the Data tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The earlier reading is no longer wanted.' }) })));

    expect(screen.getByText('No data items yet.')).toBeDefined();
});

test('when the reading of the Data tree gives an error, the error is logged for the developer, with the tree it is about', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const errorReadingTheDataTree: ErrorReadingTheDataTree = { whichTree: 'the Data tree', reasonItCouldNotBeRead: some({ inWordsTheUserCanRead: 'The disk is full.' }) };

    render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => err(errorReadingTheDataTree) }} />);
    await screen.findByText(/^The data items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Data tree could not be read:', errorReadingTheDataTree);
    logOfErrors.mockRestore();
});

test('given other operations, after the earlier ones answered, the Data tree is said to be loading until the new ones answer', async () => {
    const { rerender } = render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => ok(THE_EMPTY_DATA_TREE) }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();

    rerender(<DataTreeView dataTreeOperations={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});
