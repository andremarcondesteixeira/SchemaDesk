// The two kinds of service must stay two different types: that is what keeps a browser-listening service
// from reading the state (see kinds-of-service.ts).
//
// Nothing here runs anything. `expectTypeOf` is checked by the compiler (`npm run check`): if one of these
// lines stops being true, the type check fails. The tests are here so that the unit test run names the rule too.
import { describe, expectTypeOf, it } from 'vitest';
import type { DispatchAction } from '../state/actions';
import type { ApplicationStore } from '../state/application-store';
import type { BrowserListeningServiceStarter, StateFollowingServiceStarter } from './kinds-of-service';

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
