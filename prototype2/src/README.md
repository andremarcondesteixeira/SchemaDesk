# src

The application. Each test sits next to the file it tests:
`<file>.test.tsx` for a unit test, `<file>.integration.test.tsx` for an
integration test. The acceptance tests are in [`../tests/`](../tests/README.md), and the
stylesheets in [`../styles/`](../styles/README.md).

| Path | What it holds |
| --- | --- |
| [`core/`](core/README.md) | The domain, in pure TypeScript: the trees of the two application layers, and their rules (A-1). |
| [`storage/`](storage/README.md) | The storage interface, and the in-memory storage (A-2). |
| [`gui/`](gui/README.md) | The React components: what the user sees and does. |
| `main.tsx` | The entry point that `index.html` loads. It creates the in-memory storage, the only place that does (A-4), and draws the application, with that storage, into the element whose id is `application`, and throws an error that names that element when the page has none. |
| `main.integration.test.tsx` | Its test: the application is drawn into the page's element, and a page without one is refused. |
| `typescript-strict-options.test.ts` | Not a test of the application: two `@ts-expect-error` lines that the type check turns into errors if `noUncheckedIndexedAccess` or `exactOptionalPropertyTypes` is ever turned off. |
