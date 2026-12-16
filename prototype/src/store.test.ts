import { describe, expect, it, vi } from 'vitest';
import { createStore } from './store';

const add = (state: number, action: number) => state + action;

describe('the store', () => {
    it('starts with the given state', () => {
        expect(createStore(5, add).state).toBe(5);
    });

    it('asks update for the next state on every action', () => {
        const store = createStore(5, add);
        store.dispatch(2);
        store.dispatch(3);
        expect(store.state).toBe(10);
    });

    it('tells its listeners the new state and the one before', () => {
        const store = createStore(5, add);
        const listener = vi.fn();
        store.subscribe(listener);
        store.dispatch(2);
        expect(listener).toHaveBeenCalledExactlyOnceWith(7, 5);
    });

    it('stays quiet when an action changes nothing', () => {
        const store = createStore(5, add);
        const listener = vi.fn();
        store.subscribe(listener);
        store.dispatch(0);
        expect(listener).not.toHaveBeenCalled();
    });

    it('handles an action dispatched by a listener after the current one is done with', () => {
        const store = createStore(0, add);
        const seen: string[] = [];
        store.subscribe(state => {
            if (state === 1) {
                store.dispatch(10); // as the page does when redrawing fires an event
                seen.push('first listener done with 1');
            }
        });
        store.subscribe(state => seen.push(`second listener saw ${state}`));

        store.dispatch(1);
        expect(seen).toEqual(['first listener done with 1', 'second listener saw 1', 'second listener saw 11']);
        expect(store.state).toBe(11);
    });

    it('keeps working after an update that threw', () => {
        const store = createStore(0, (state: number, action: number) => {
            if (action < 0) {
                throw new Error('negative');
            }
            return state + action;
        });
        expect(() => store.dispatch(-1)).toThrow('negative');
        store.dispatch(4);
        expect(store.state).toBe(4);
    });
});
