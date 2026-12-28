/**
 * The script that index.html loads, and the only place that knows every layer (A-4): it creates
 * the in-memory storage, gives it to the core as the repository of both trees, and renders the
 * application into the page's one element, with the operations the core gives back.
 */
import { createRoot } from 'react-dom/client';
import { createTheDataTreeOperations } from './core/data-layer/data-tree-operations';
import { createTheSchemaTreeOperations } from './core/schema-layer/schema-tree-operations';
import { Application } from './gui/application';
import { createAnInMemoryTreeStorage } from './storage/in-memory-tree-storage';

const applicationElement = document.getElementById('application');
if (applicationElement === null) {
    throw new Error('index.html has no element with the id "application": the application has nowhere to be drawn.');
}
const inMemoryTreeStorage = createAnInMemoryTreeStorage();
createRoot(applicationElement).render(
    <Application
        schemaTreeOperations={createTheSchemaTreeOperations(inMemoryTreeStorage)}
        dataTreeOperations={createTheDataTreeOperations(inMemoryTreeStorage)}
    />,
);
