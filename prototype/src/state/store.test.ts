// The store, tested with the simplest state there is: a number, with actions that are numbers to add to it.
import { describe, expect, it, vi } from 'vitest';
import { createStore } from './store';

const addActionToState = (state: number, action: number) => state + action;

describe('the store', () => {
    it('starts with the given state', () => {
        expect(createStore(5, addActionToState).getCurrentState()).toBe(5);
    });

    it('asks for the next state on every action', () => {
        const store = createStore(5, addActionToState);
        store.dispatch(2);
        store.dispatch(3);
        expect(store.getCurrentState()).toBe(10);
    });

    it('tells its listeners the new state and the one before', () => {
        const store = createStore(5, addActionToState);
        const listener = vi.fn();
        store.subscribeToStateChanges(listener);
        store.dispatch(2);
        expect(listener).toHaveBeenCalledExactlyOnceWith(7, 5);
    });

    it('stays quiet when an action changes nothing', () => {
        const store = createStore(5, addActionToState);
        const listener = vi.fn();
        store.subscribeToStateChanges(listener);
        store.dispatch(0);
        expect(listener).not.toHaveBeenCalled();
    });

    it('handles an action dispatched by a listener after the current one is done with', () => {
        const store = createStore(0, addActionToState);
        const whatHappened: string[] = [];
        store.subscribeToStateChanges(newState => {
            if (newState === 1) {
                store.dispatch(10); // as the page does when redrawing it fires an event
                whatHappened.push('first listener done with 1');
            }
        });
        store.subscribeToStateChanges(newState => whatHappened.push(`second listener saw ${newState}`));

        store.dispatch(1);
        // The second listener sees every state, in order: 11 does not arrive before 1
        expect(whatHappened).toEqual(['first listener done with 1', 'second listener saw 1', 'second listener saw 11']);
        expect(store.getCurrentState()).toBe(11);
    });

    it('keeps working after computing a state threw', () => {
        const store = createStore(0, (state: number, action: number) => {
            if (action < 0) {
                throw new Error('negative');
            }
            return state + action;
        });
        expect(() => store.dispatch(-1)).toThrow('negative');
        store.dispatch(4);
        expect(store.getCurrentState()).toBe(4);
    });
});
