/**
 * The entry point: the one script that prototype.html loads.
 *
 * It finds the element that the application is drawn into and starts the application in it.
 * Everything else is explained in the README.md of the prototype folder (one folder up: src/ has
 * none of its own, that README describes its files), and at the top of start-application.ts.
 */
import { startApplication } from './start-application';
import { APPLICATION_ELEMENT_ID } from './state/page-element-ids';

const applicationElement = document.getElementById(APPLICATION_ELEMENT_ID);
if (!applicationElement) {
    throw new Error(`prototype.html is missing the element with id "${APPLICATION_ELEMENT_ID}".`);
}
startApplication(applicationElement);
