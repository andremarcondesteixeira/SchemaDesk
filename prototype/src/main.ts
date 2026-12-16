// The page's entry point. README.md explains how the code is organized.
import { start } from './start-application';
import { APP_ID } from './views/application-view';

const page = document.getElementById(APP_ID);
if (!page) {
    throw new Error(`prototype.html is missing the #${APP_ID} element`);
}
start(page);
