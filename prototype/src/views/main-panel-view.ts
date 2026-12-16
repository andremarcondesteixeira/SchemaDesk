import { h, on } from '../dom/build-elements';
import { entryTabId, MAIN_PANEL_ID, NO_ENTRY_MESSAGE_ID } from '../state/page-element-ids';
import { KIND_LABELS } from '../domain/item-kinds';
import { openEntries, type AppState } from '../state/application-state';
import { describeItem, isUnsaved, type Entry } from '../domain/item-tree';
import type { Dispatch } from '../state/update-application-state';
import { icon, unsavedIndicator } from './icon-views';
import { tab, tabContent, tabList } from './tab-views';

/** The right panel: one tab per open entry. */
export function mainPanel(state: AppState, dispatch: Dispatch): HTMLElement {
    const entries = openEntries(state);
    const isSelected = (entry: Entry) => entry.id === state.selectedEntry;

    return h('main', { class: 'tab-panel tab-panel_main', id: MAIN_PANEL_ID }, entries.length === 0
        // Takes the focus when the last tab closes, so tabindex -1: focusable, but not a Tab stop
        ? h('p', { class: 'tab-panel--placeholder', id: NO_ENTRY_MESSAGE_ID, tabindex: '-1' }, 'No entry open.')
        : [
            tabList('Open entries', entries.map(entry => chip(entry, isSelected(entry), dispatch))),
            // Placeholders until the editors exist
            ...entries.map(entry => tabContent(
                { tabId: entryTabId(entry.id), selected: isSelected(entry), focusable: true },
                h('p', { class: 'tab-panel--placeholder' }, `${KIND_LABELS[entry.kind]} "${entry.name}"`))),
        ]);
}

/**
 * A tab and its close button. A button can't go inside a tab, so they sit side by side in a chip.
 * The close button isn't a Tab stop: from the keyboard, Delete closes the focused tab.
 */
function chip(entry: Entry, selected: boolean, dispatch: Dispatch): HTMLElement {
    const tabId = entryTabId(entry.id);
    const description = describeItem(entry);
    const close = () => dispatch({ type: 'tabClosed', id: entry.id });

    return h('li', { role: 'presentation', class: 'tab-panel--chip', id: `${tabId}-Chip` },
        tab({
            id: tabId,
            selected,
            label: description,
            onSelect: () => dispatch({ type: 'tabSelected', id: entry.id }),
            onMove: move => dispatch({ type: 'tabMoved', from: entry.id, move }),
            onClose: close,
        },
            icon(entry.kind),
            h('span', { class: 'tab-panel--tab-name' }, entry.name),
            isUnsaved(entry) && unsavedIndicator()),
        on(h('button', {
            type: 'button',
            class: 'tab-panel--close',
            tabindex: '-1',
            'aria-label': `Close ${description}`,
            title: 'Close (Delete)',
        }, icon('close')), { click: close }));
}
