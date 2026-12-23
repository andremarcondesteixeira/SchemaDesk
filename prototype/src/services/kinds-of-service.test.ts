// The two kinds of service must stay two different types: that is what keeps a browser-listening service
// from reading the state (see kinds-of-service.ts). And a `DrawnPage` must stay something that only the page
// rendering service gives: that is what keeps a service from being started before the page is drawn
// (see drawn-page.ts).
//
// Nothing here runs anything. `expectTypeOf` is checked by the compiler (`npm run check`): if one of these
// lines stops being true, the type check fails. The tests are here so that the unit test run names the rule too.
import { describe, expectTypeOf, it } from 'vitest';
import type { DispatchAction } from '../state/actions';
import type { ApplicationStore } from '../state/application-store';
import type { DrawnPage, PanelElements } from './drawn-page';
import type { BrowserListeningServiceStarter, PageRenderingServiceStarter, StateFollowingServiceStarter } from './kinds-of-service';

describe('the two kinds of service', () => {
    it('are two types that can not be used one for the other', () => {
        expectTypeOf<StateFollowingServiceStarter>().not.toExtend<BrowserListeningServiceStarter>();
        expectTypeOf<BrowserListeningServiceStarter>().not.toExtend<StateFollowingServiceStarter>();
    });

    it('do not let a function that wants the store be a browser-listening service', () => {
        type FunctionThatWantsTheStore = (store: ApplicationStore) => void;
        expectTypeOf<FunctionThatWantsTheStore>().not.toExtend<BrowserListeningServiceStarter>();
    });

    it('give a browser-listening service the function that dispatches, and no way to reach the state', () => {
        type WhatABrowserListeningServiceIsGiven = Parameters<BrowserListeningServiceStarter>[0];
        expectTypeOf<WhatABrowserListeningServiceIsGiven>().toEqualTypeOf<DispatchAction>();
        expectTypeOf<WhatABrowserListeningServiceIsGiven>().not.toHaveProperty('getCurrentState');
        expectTypeOf<WhatABrowserListeningServiceIsGiven>().not.toHaveProperty('subscribeToStateChanges');
    });
});

describe('the page that has been drawn', () => {
    it('is what every service is started with, except the page rendering service, which returns it', () => {
        expectTypeOf<Parameters<StateFollowingServiceStarter>[1]>().toEqualTypeOf<DrawnPage>();
        expectTypeOf<Parameters<BrowserListeningServiceStarter>[1]>().toEqualTypeOf<DrawnPage>();
        expectTypeOf<Parameters<PageRenderingServiceStarter>[1]>().toEqualTypeOf<HTMLElement>();
        expectTypeOf<ReturnType<PageRenderingServiceStarter>>().toEqualTypeOf<DrawnPage>();
    });

    it('can not be written by hand: an object with the same elements is not one', () => {
        type ObjectWithTheSameElements = { readonly applicationElement: Element; readonly panelElements: PanelElements };
        expectTypeOf<ObjectWithTheSameElements>().not.toExtend<DrawnPage>();
    });

    it('does not let the page rendering service be started among the others, with a page it has not drawn yet', () => {
        expectTypeOf<PageRenderingServiceStarter>().not.toExtend<StateFollowingServiceStarter>();
        expectTypeOf<StateFollowingServiceStarter>().not.toExtend<PageRenderingServiceStarter>();
    });
});
