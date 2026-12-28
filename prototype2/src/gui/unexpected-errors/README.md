# src/gui/unexpected-errors

What happens when there is a bug, the only thing that throws or rejects
(A-23): the application does not stop. The global error handler is given each
unexpected error, writes it to the console, and shows the banner, which warns
the user (G-90) until they close it. The page's script, `main.tsx`, creates the
handler and connects it to the window (A-4).

| File | What it holds |
| --- | --- |
| `global-error-handler.ts` | The global error handler: it writes each unexpected error to the console, and keeps whether the banner is shown, for whoever subscribes to it. It has no React in it. |
| `global-error-handler.test.ts` | Its unit tests: an unexpected error is written to the console and shows the banner; closing it removes it, and the next error shows it again; who subscribes is told of each change, until they unsubscribe. |
| `unexpected-error-banner.tsx` | The banner: the warning and its close button, drawn while the handler shows it. Closing it gives the keyboard focus back to what had it before the close button (G-85). |
| `unexpected-error-banner.test.tsx` | Its unit tests: the banner is drawn once an unexpected error happens; its close button removes it, gives the focus back to what had it, and still closes it when nothing had the focus. |
