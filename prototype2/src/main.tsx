/**
 * The script that index.html loads: it renders the application into the page's one element.
 */
import { createRoot } from 'react-dom/client';
import { Application } from './gui/application';

const applicationElement = document.getElementById('application');
if (applicationElement === null) {
    throw new Error('index.html has no element with the id "application": the application has nowhere to be drawn.');
}
createRoot(applicationElement).render(<Application />);
