/**
 * The script that index.html loads: it creates the in-memory storage, the only place that does (A-4),
 * and renders the application into the page's one element, with that storage.
 */
import { createRoot } from 'react-dom/client';
import { Application } from './gui/application';
import { createAnInMemoryTreeStorage } from './storage/in-memory-tree-storage';

const applicationElement = document.getElementById('application');
if (applicationElement === null) {
    throw new Error('index.html has no element with the id "application": the application has nowhere to be drawn.');
}
createRoot(applicationElement).render(<Application treeStorage={createAnInMemoryTreeStorage()} />);
