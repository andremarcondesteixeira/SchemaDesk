/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE, type DataTree } from '../../core/data-layer/data-tree';
import { DataTreeView } from './data-tree-view';

test('once the Data tree is read, an empty one says that it has nothing yet', async () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);

    expect(await screen.findByText('No data items yet.')).toBeDefined();
});

test('while the Data tree is being read, it says that it is loading', () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});

test('when the Data tree cannot be read, it says so, with the reason given', async () => {
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => Promise.reject(new Error('The disk is full.')) }} />);

    expect(await screen.findByText('The data items could not be read. The disk is full.')).toBeDefined();
});

test('when the Data tree cannot be read and no reason is given, it says so alone', async () => {
    // A reading may fail with anything, not only with an Error that says why
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => Promise.reject('no Error') }} />);

    expect(await screen.findByText('The data items could not be read.')).toBeDefined();
});

test('given other operations, a failure of the earlier ones, answered late, does not replace the Data tree the later ones read', async () => {
    let failTheEarlierReading: (failure: Error) => void = () => {};
    const earlierOperations = { readTheDataTree: () => new Promise<DataTree>((_resolve, reject) => {
        failTheEarlierReading = reject;
    }) };
    const { rerender } = render(<DataTreeView dataTreeOperations={earlierOperations} />);

    rerender(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();
    await act(async () => failTheEarlierReading(new Error('The earlier reading is no longer wanted.')));

    expect(screen.getByText('No data items yet.')).toBeDefined();
});

test('when the Data tree cannot be read, the whole failure is logged for the developer, with the tree it is about, whatever the reading failed with', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failureThatIsAnError = new Error('The disk is full.', { cause: 'the quota of the origin' });
    const failureThatIsNoError = { code: 507 };

    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => Promise.reject(failureThatIsAnError) }} />);
    render(<DataTreeView dataTreeOperations={{ readTheDataTree: () => Promise.reject(failureThatIsNoError) }} />);
    await screen.findAllByText(/^The data items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Data tree could not be read:', failureThatIsAnError);
    expect(logOfErrors).toHaveBeenCalledWith('The Data tree could not be read:', failureThatIsNoError);
    logOfErrors.mockRestore();
});

test('given other operations, after the earlier ones answered, the Data tree is said to be loading until the new ones answer', async () => {
    const { rerender } = render(<DataTreeView dataTreeOperations={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();

    rerender(<DataTreeView dataTreeOperations={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});
