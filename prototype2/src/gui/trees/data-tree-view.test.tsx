/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { THE_EMPTY_DATA_TREE, type DataTree } from '../../core/data-layer/data-tree';
import { DataTreeView } from './data-tree-view';

test('once the Data tree is read from storage, an empty one says that it has nothing yet', async () => {
    render(<DataTreeView dataTreeStorage={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);

    expect(await screen.findByText('No data items yet.')).toBeDefined();
});

test('while the Data tree is being read, it says that it is loading', () => {
    render(<DataTreeView dataTreeStorage={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});

test('when storage cannot read the Data tree, it says so, with the reason storage gives', async () => {
    render(<DataTreeView dataTreeStorage={{ readTheDataTree: () => Promise.reject(new Error('The disk is full.')) }} />);

    expect(await screen.findByText('The data items could not be read. The disk is full.')).toBeDefined();
});

test('when storage cannot read the Data tree and gives no reason, it says so alone', async () => {
    // A storage written in JavaScript may fail with anything, not only with an Error that says why
    render(<DataTreeView dataTreeStorage={{ readTheDataTree: () => Promise.reject('no Error') }} />);

    expect(await screen.findByText('The data items could not be read.')).toBeDefined();
});

test('given another storage, a failure of the earlier one, answered late, does not replace the Data tree of the later one', async () => {
    let failTheEarlierReading: (failure: Error) => void = () => {};
    const earlierStorage = { readTheDataTree: () => new Promise<DataTree>((_resolve, reject) => {
        failTheEarlierReading = reject;
    }) };
    const { rerender } = render(<DataTreeView dataTreeStorage={earlierStorage} />);

    rerender(<DataTreeView dataTreeStorage={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();
    await act(async () => failTheEarlierReading(new Error('The earlier storage is gone.')));

    expect(screen.getByText('No data items yet.')).toBeDefined();
});

test('when storage cannot read the Data tree, the whole failure is logged for the developer, with the tree it is about, whatever storage failed with', async () => {
    const logOfErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failureThatIsAnError = new Error('The disk is full.', { cause: 'the quota of the origin' });
    const failureThatIsNoError = { code: 507 };

    render(<DataTreeView dataTreeStorage={{ readTheDataTree: () => Promise.reject(failureThatIsAnError) }} />);
    render(<DataTreeView dataTreeStorage={{ readTheDataTree: () => Promise.reject(failureThatIsNoError) }} />);
    await screen.findAllByText(/^The data items could not be read\./);

    expect(logOfErrors).toHaveBeenCalledWith('The Data tree could not be read from storage:', failureThatIsAnError);
    expect(logOfErrors).toHaveBeenCalledWith('The Data tree could not be read from storage:', failureThatIsNoError);
    logOfErrors.mockRestore();
});

test('given another storage, after the earlier one answered, the Data tree is said to be loading until the new one answers', async () => {
    const { rerender } = render(<DataTreeView dataTreeStorage={{ readTheDataTree: async () => THE_EMPTY_DATA_TREE }} />);
    expect(await screen.findByText('No data items yet.')).toBeDefined();

    rerender(<DataTreeView dataTreeStorage={{ readTheDataTree: () => new Promise(() => {}) }} />);

    expect(screen.getByText('Loading the data items…')).toBeDefined();
});
