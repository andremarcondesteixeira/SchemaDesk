/**
 * Holds the current state. The only way to change it is to dispatch an action:
 * the store asks `update` for the next state, then tells its listeners.
 */
export interface Store<State, Action> {
    readonly state: State;
    dispatch(action: Action): void;
    /** Calls the listener after every action that changed the state. */
    subscribe(listener: (state: State, previous: State) => void): void;
}

export function createStore<State, Action>(
    initial: State,
    update: (state: State, action: Action) => State,
): Store<State, Action> {
    let state = initial;
    const listeners: ((state: State, previous: State) => void)[] = [];
    const waiting: Action[] = [];
    let busy = false;

    return {
        get state() {
            return state;
        },
        dispatch(action) {
            // An action dispatched while another is being handled (the page fires events as it is redrawn,
            // e.g. blur when the focused element goes away) waits for its turn, so listeners never overlap
            waiting.push(action);
            if (busy) {
                return;
            }
            busy = true;
            try {
                for (let next = waiting.shift(); next !== undefined; next = waiting.shift()) {
                    const previous = state;
                    state = update(previous, next);
                    if (state !== previous) {
                        listeners.forEach(listener => listener(state, previous));
                    }
                }
            } finally {
                waiting.length = 0;
                busy = false;
            }
        },
        subscribe(listener) {
            listeners.push(listener);
        },
    };
}
