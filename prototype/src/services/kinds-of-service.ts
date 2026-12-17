/**
 * The two kinds of service, each as the type of the function that starts it.
 *
 * A service is started once and then keeps doing one job (see README.md, in this folder). What tells
 * the two kinds apart is WHAT WAKES THE SERVICE UP, that is: what makes it do its job again.
 *
 *   - A STATE-FOLLOWING service is woken by a change of the state. It asks the store to be told of every
 *     change, looks at what changed, and brings the browser up to date: it draws the page, moves the
 *     keyboard focus, starts a timer, measures.
 *     They are in src/services/state-following/.
 *
 *   - A BROWSER-LISTENING service is woken by the browser: an event, or an observer of the page. It knows
 *     nothing about the state. It only reports what happened in the browser, by dispatching an action.
 *     They are in src/services/browser-listening/.
 *
 * No service is both. A job that has to be done both when the state changes and when the browser says
 * something is done by two services, one of each kind (see panel-width-measurement.ts for an example).
 *
 * HOW THE COMPILER KEEPS THE TWO KINDS APART
 *
 * The kinds differ in WHAT THE SERVICE IS GIVEN when it is started:
 *
 *                               is given                    so it can
 *     state-following service   the store                   read the state, follow its changes, dispatch
 *     browser-listening service the function `dispatch`     dispatch, and nothing else
 *
 * The store is created in `startApplication` and is not kept anywhere else. So a service that was not
 * given the store has NO WAY to read the state or to follow it: there is nothing it could write that
 * would compile. A browser-listening service that reads the state is not a mistake that a review has to
 * catch; it is a program that can't be written.
 *
 * Every service says its kind where it is defined, by giving its start function one of the two types below:
 *
 *     export const startKeyboardFocusService: StateFollowingServiceStarter = store => { ... };
 *
 * and src/start-application.ts keeps the start functions in two lists, one per type. The two types are
 * not interchangeable (the store is not a function, and `dispatch` is not a store), so a service can't
 * be put in the list of the other kind. kinds-of-service.test.ts checks that this stays true.
 *
 * What the compiler can't check is the other direction: that a state-following service does not listen
 * to the browser. Anything can call `addEventListener`. The linter checks that one (`npm run check` runs
 * both): in src/services/state-following/, .oxlintrc.json refuses `addEventListener` and the observers.
 * It also refuses, in each of the two folders, an import from the other.
 */
import type { DispatchAction } from '../state/actions';
import type { ApplicationStore } from '../state/application-store';

/**
 * The type of a function that starts a state-following service.
 *
 * @param store              the application's store: the service subscribes to it, and may read the
 *                           current state and dispatch actions.
 * @param applicationElement the element that the application is drawn into. A service that has no use
 *                           for it leaves the parameter out.
 */
export type StateFollowingServiceStarter = (store: ApplicationStore, applicationElement: Element) => void;

/**
 * The type of a function that starts a browser-listening service.
 *
 * @param dispatchAction     the store's `dispatch`: the service's only tie to the rest of the application.
 *                           With it the service says what happened in the browser, and can do nothing else.
 * @param applicationElement the element that the application is drawn into. A service that has no use
 *                           for it leaves the parameter out.
 */
export type BrowserListeningServiceStarter = (dispatchAction: DispatchAction, applicationElement: Element) => void;
