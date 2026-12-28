/**
 * The view of the Data tree, in the panel of the Data layer.
 */
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { THE_EMPTY_DATA_TREE } from '../../core/data-layer/data-tree';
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
