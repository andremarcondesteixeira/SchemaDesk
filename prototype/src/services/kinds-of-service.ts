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
 *     nothing about the state. It only dispatches the action that what happened in the browser calls for.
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
 * Every service says its kind where it is defined, by giving its start function one of the types below:
 *
 *     export const startKeyboardFocusService: StateFollowingServiceStarter = store => { ... };
 *
 * and src/start-application.ts keeps the start functions in two lists, one per type. The two types are
 * not interchangeable (the store is not a function, and `dispatch` is not a store), so a service can't
 * be put in the list of the other kind. kinds-of-service.test.ts checks that this stays true.
 *
 * HOW THE COMPILER KEEPS THE PAGE RENDERING SERVICE FIRST
 *
 * The services work on elements that are only in the page once it has been drawn. So every service is
 * started with a `DrawnPage` (see drawn-page.ts), and the only way to have one is to start the page
 * rendering service, which returns it. That service has a type of its own, `PageRenderingServiceStarter`:
 * it is the one service that starts from the bare element of prototype.html.
 *
 * Starting a service before the page is drawn is therefore not a wrong order that someone has to
 * notice: there is nothing to start it with.
 *
 * What the compiler can't check is the other direction: that a state-following service does not listen
 * to the browser. Anything can call `addEventListener`. The linter checks that one (`npm run check` runs
 * both): in src/services/state-following/, .oxlintrc.json refuses `addEventListener` and the observers.
 * It also refuses, in each of the two folders, an import from the other.
 */
import type { DispatchAction } from '../state/actions';
import type { ApplicationStore } from '../state/application-store';
import type { DrawnPage } from './drawn-page';

/**
 * The type of the function that starts the page rendering service. That service is a state-following
 * service, and the first one: it is the only service that is started before the page has been drawn,
 * since drawing it is its job.
 *
 * @param store              the application's store.
 * @param applicationElement the element that the application is drawn into. It holds the two panels, still
 *                           empty: they were drawn to be measured, before the store was created.
 * @returns the page it has drawn, which every other service is started with.
 */
export type PageRenderingServiceStarter = (store: ApplicationStore, applicationElement: HTMLElement) => DrawnPage;

/**
 * The type of a function that starts a state-following service (any of them but the page rendering service).
 *
 * @param store     the application's store: the service subscribes to it, and may read the current state
 *                  and dispatch actions.
 * @param drawnPage the page, which has been drawn. A service that has no use for it leaves the parameter out.
 */
export type StateFollowingServiceStarter = (store: ApplicationStore, drawnPage: DrawnPage) => void;

/**
 * The type of a function that starts a browser-listening service.
 *
 * @param dispatchAction the store's `dispatch`: the service's only tie to the rest of the application.
 *                       With it the service dispatches an action, and can do nothing else.
 * @param drawnPage      the page, which has been drawn. A service that has no use for it leaves the
 *                       parameter out.
 */
export type BrowserListeningServiceStarter = (dispatchAction: DispatchAction, drawnPage: DrawnPage) => void;
