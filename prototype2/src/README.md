# src

The application. Each test sits next to the file it tests:
`<file>.test.tsx` for a unit test, `<file>.integration.test.tsx` for an
integration test. The acceptance tests are in [`../tests/`](../tests/README.md), and the
stylesheets in [`../styles/`](../styles/README.md).

| Path | What it holds |
| --- | --- |
| [`core/`](core/README.md) | The domain, in pure TypeScript: the trees of the two application layers, their rules, the shell of each tree that the core offers the GUI, and the repositories of the trees it needs, which the GUI never knows (A-1, A-3). |
| [`storage/`](storage/README.md) | The in-memory storage, the repository of both trees that the core declares (A-2). |
| [`gui/`](gui/README.md) | The React components: what the user sees and does. |
| `main.tsx` | The entry point that `index.html` loads, and the only place that knows every layer (A-4). It creates the in-memory storage, gives it to the core as the repository of both trees, connects the global error handler to the window's `error` and `unhandledrejection` (A-23), and draws the application, with the shell of each tree that the core gives back and the handler, into the element whose id is `application`, and throws an error that names that element when the page has none. |
| `main.integration.test.tsx` | Its test: the application is drawn into the page's element, and a page without one is refused; once it is drawn, an error and a rejection that nothing catches, which reach the window, each show the banner. |
| `typescript-strict-options.test.ts` | Not a test of the application: two `@ts-expect-error` lines that the type check turns into errors if `noUncheckedIndexedAccess` or `exactOptionalPropertyTypes` is ever turned off. |
