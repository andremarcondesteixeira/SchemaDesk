// The page's entry point. README.md explains how the code is organized.
import { start } from './start';
import { APP_ID } from './views/app';

const page = document.getElementById(APP_ID);
if (!page) {
    throw new Error(`prototype.html is missing the #${APP_ID} element`);
}
start(page);
