/**
 * The store: the one place that holds the current state.
 *
 * Nothing can write to the state directly. The only way to change it is to DISPATCH AN ACTION: a small object
 * that says what is asked of the state. The store hands the current state and the action to a function that
 * computes the next state, keeps the result, and then tells everyone who asked to be told.
 *
 *     dispatch(action)  ->  nextState = computeNextState(currentState, action)  ->  listeners are called
 *
 * This file knows nothing about SchemaDesk: the kind of state and the kind of action are type parameters.
 * application-store.ts creates the store that the application uses.
 */

/** A function that wants to be called every time the state has changed. */
export type StateChangeListener<State> = (newState: State, previousState: State) => void;

export interface Store<State, Action> {
    /** The state as it is right now. */
    getCurrentState(): State;
    /** Asks for something to be done to the state. This is the only way to change the state. */
    dispatch(action: Action): void;
    /**
     * Asks to be called after every action that changed the state.
     * Listeners are called in the order they subscribed. An action that leaves the state as it was calls no one.
     */
    subscribeToStateChanges(listener: StateChangeListener<State>): void;
}

/**
 * Creates a store.
 *
 * @param initialState     the state the store starts with.
 * @param computeNextState given the current state and an action, returns the next state. It must be a pure
 *                         function: it must not change the state it is given, and when the action changes
 *                         nothing it must return the very same object, so that the store can tell.
 */
export function createStore<State, Action>(
    initialState: State,
    computeNextState: (currentState: State, action: Action) => State,
): Store<State, Action> {
    let currentState = initialState;
    const stateChangeListeners: StateChangeListener<State>[] = [];

    // Actions can be dispatched while another action is still being handled. It happens when a listener
    // redraws the page and the page reacts with an event of its own: for example, removing the focused
    // element makes some browsers say that it lost the focus, and the service that listens for that
    // dispatches an action.
    //
    // Handling that second action at once would call the listeners again while they are still in the middle
    // of the first call, and they would see states out of order. So actions wait in a queue and are handled
    // one at a time, each one completely (state computed, every listener called) before the next.
    const actionsWaitingToBeHandled: Action[] = [];
    let isHandlingActions = false;

    return {
        getCurrentState() {
            return currentState;
        },

        dispatch(action) {
            actionsWaitingToBeHandled.push(action);
            if (isHandlingActions) {
                return; // the loop below is already running, further up the call stack: it will get to this action
            }
            isHandlingActions = true;
            try {
                let actionToHandle = actionsWaitingToBeHandled.shift();
                while (actionToHandle !== undefined) {
                    const previousState = currentState;
                    currentState = computeNextState(previousState, actionToHandle);
                    if (currentState !== previousState) {
                        const newState = currentState;
                        stateChangeListeners.forEach(listener => listener(newState, previousState));
                    }
                    actionToHandle = actionsWaitingToBeHandled.shift();
                }
            } finally {
                // If computing a state or a listener threw, forget the actions still waiting, so that
                // the store is usable again for the next dispatch instead of stuck "handling" forever
                actionsWaitingToBeHandled.length = 0;
                isHandlingActions = false;
            }
        },

        subscribeToStateChanges(listener) {
            stateChangeListeners.push(listener);
        },
    };
}
