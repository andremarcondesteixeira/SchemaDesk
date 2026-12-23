# `src/services/browser-listening/` — the services that the browser wakes up

A **browser-listening service** hears about something from the browser (an event, or an observer of the
page) and reports it to the application by dispatching an action. That is all it does to the
application: it never reads the state, and is never told that the state changed.

It is for what happens in the browser and that no view's event listener can report: because it is not
an event on an element that a view draws (a panel got another size), or because what it means is only
known after waiting for other events (the user left an input).

What a service is, and how this kind differs from the other one, is in
[src/services/README.md](../README.md).

**Rules of this folder**

- Every start function has the type `BrowserListeningServiceStarter` (from `../kinds-of-service.ts`): it
  is given **the function `dispatch`**, and the page that has been drawn (a `DrawnPage`, from
  `../drawn-page.ts`). It is not given the store, so it has no way to read the state or to follow it. The compiler checks this rule:
  nothing in this folder can read the state, because nothing here has been handed it. The linter adds
  that no file of this folder imports the store, the state or the selectors.
- A service of this folder may **look at the page** to work out what happened (which element has the
  focus, how wide a panel is). The page is not the state.
- **The order in which these services are started does not matter**: they are not among the store's
  listeners. That the page has been drawn before they start is not a matter of order either: they are
  started with a `DrawnPage`, which exists only once the page rendering service has drawn the page.
- A service of this folder does not look in the page for the elements it listens to, hoping that they
  are there: it takes them from the `DrawnPage`.
- A job that also has to be done when the state changes is not done here. That half is a
  [state-following service](../state-following/README.md).

| File | Its one job | Listens to | Dispatches |
| --- | --- | --- | --- |
| [`panel-width-measuring-after-size-change-service.ts`](#panel-width-measuring-after-size-change-servicets) | Measures the panels when the browser gives one another size. | a `ResizeObserver` on the two panels | `recordMeasuredPanelWidths` |
| [`name-input-leaving-service.ts`](#name-input-leaving-servicets) | Gives up the naming of a new tree item when the user leaves the name input. | "focusout" in the application; presses and releases of the mouse on the whole page | `cancelNamingNewTreeItem` |

---

## `panel-width-measuring-after-size-change-service.ts`

`startPanelWidthMeasuringAfterSizeChangeService(dispatchAction, drawnPage)` measures the two panels
whenever the browser gives one of them another size, and dispatches the result as
`recordMeasuredPanelWidths`.

It is not what gives the state its first widths: the panels are measured once before the application has
a state (see [src/services/README.md](../README.md#panel-width-measurementts)). The browser does call the
observer once when it starts observing; the widths are then the ones the state already has, and the
action changes nothing.

A panel gets another size for reasons that the state knows nothing about: the window was resized, the
size of the text changed, the user zoomed. Whatever the reason, the browser reports it to a
`ResizeObserver` on the two panels. (The window's "resize" event would miss every reason but the first.)

It is one of two services that measure the panels. The other one is state-following:
[`panel-width-measuring-after-width-request-service.ts`](../state-following/README.md#panel-width-measuring-after-width-request-servicets).
Why there are two, and what they share, is in
[src/services/README.md](../README.md#panel-width-measurementts).

The panels it observes and measures are the ones of `drawnPage.panelElements`. It has no order to
respect and no panel to look for: it can't be started before they are in the page.

---

## `name-input-leaving-service.ts`

`startNameInputLeavingService(dispatchAction, drawnPage)` gives up the naming of a new tree item
when the user leaves the name input of a tree by clicking or tabbing somewhere else: it dispatches
`cancelNamingNewTreeItem`, saying that the keyboard focus stays where the user put it. (Enter and Escape are key presses in the input, and the input's view handles
them.)

It listens for "focusout" on `drawnPage.applicationElement`, the element the application is drawn into. The name
inputs come and go inside it; "focusout" is the "blur" that also reaches the elements around the one
that lost the focus, so one listener on the element that stays hears about all of them. A name input
is recognized by its id.

**Why it waits for the end of the click.** A click is two moments: the button goes down, then up. The
browser moves the keyboard focus when it goes down, and sends "click" when it comes up, to whatever is
under the pointer then. If the naming were given up as soon as the input loses the focus, its row
would disappear between the two moments, the rows below would move up, and the click would land on
another row than the one the user pressed. So the service waits until the press is over and its click
has been delivered. The browser offers no way to ask whether a button is down, so the service listens
to every press and release on the page and keeps track.

**What it checks before giving up.** Both are read from the page, not from the state.

- The page still has the focus. Going to another window makes the input lose the focus too, and that
  is not giving up.
- The user is not back in the name input. A click on a "+" button puts the focus back into the input
  (or into the new input that replaced it), and then the naming goes on.

If the naming is over already when the action arrives (the name was accepted), the action changes
nothing: the update function decides that, not this service.

**Why this is a service, and not a listener of the input's view.** A view's listener says at once what
an event means. This takes waiting between events, remembering whether a button is down, and looking
at the page afterwards: none of which a view does, and a view never calls a service to have it done.
