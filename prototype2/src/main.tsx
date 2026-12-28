/**
 * The script that index.html loads, and the only place that knows every layer (A-4): it creates
 * the in-memory storage, gives it to the core as the repository of both trees, connects the global
 * error handler to the window, and renders the application into the page's one element, with the
 * shell of each tree that the core gives back and the handler.
 */
import { createRoot } from 'react-dom/client';
import { createTheDataTreeShell } from './core/data-layer/data-tree-shell';
import { createTheSchemaTreeShell } from './core/schema-layer/schema-tree-shell';
import { Application } from './gui/application';
import { createTheGlobalErrorHandler } from './gui/unexpected-errors/global-error-handler';
import { createAnInMemoryTreeStorage } from './storage/in-memory-tree-storage';

const applicationElement = document.getElementById('application');
if (applicationElement === null) {
    throw new Error('index.html has no element with the id "application": the application has nowhere to be drawn.');
}

// An error or a rejection that nothing catches is a bug (A-23): it reaches the window, where the
// handler takes it. An error that React's root does not catch while it draws reaches it too, since
// the root reports it to the window. The handler is connected before the first drawing, so that it
// misses none.
const globalErrorHandler = createTheGlobalErrorHandler();
window.addEventListener('error', (errorEvent) => globalErrorHandler.handleAnUnexpectedError(errorEvent.error));
window.addEventListener('unhandledrejection', (rejectionEvent) => globalErrorHandler.handleAnUnexpectedError(rejectionEvent.reason));

const inMemoryTreeStorage = createAnInMemoryTreeStorage();
createRoot(applicationElement).render(
    <Application
        schemaTreeShell={createTheSchemaTreeShell(inMemoryTreeStorage)}
        dataTreeShell={createTheDataTreeShell(inMemoryTreeStorage)}
        globalErrorHandler={globalErrorHandler}
    />,
);
