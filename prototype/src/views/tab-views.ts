import { h, on, type Child } from '../dom/build-elements';
import { contentId } from '../state/page-element-ids';
import type { TabMove } from '../state/update-application-state';
import { plainKey } from '../dom/keyboard-events';

const MOVES: Record<string, TabMove> = { ArrowLeft: 'previous', ArrowRight: 'next', Home: 'first', End: 'last' };

export interface TabOptions {
    id: string;
    selected: boolean;
    /** The accessible name, when it's more than the tab's text */
    label?: string;
    onSelect: () => void;
    /** The arrow keys, Home and End select another tab of the row */
    onMove: (move: TabMove) => void;
    /** Given for tabs that can be closed: Delete does it, and Backspace, which Mac keyboards label "delete" */
    onClose?: () => void;
}

/**
 * A tab, following the ARIA tabs pattern, shared by the layer tabs and the entry tabs.
 * Only the selected tab of a row is reachable with the Tab key; the arrow keys reach the others.
 */
export function tab({ id, selected, label, onSelect, onMove, onClose }: TabOptions, ...children: Child[]): HTMLElement {
    const element = h('button', {
        type: 'button',
        role: 'tab',
        id,
        'aria-label': label,
        'aria-controls': contentId(id),
        'aria-selected': String(selected),
        'aria-keyshortcuts': onClose && 'Delete Backspace',
        tabindex: selected ? '0' : '-1',
    }, ...children);

    return on(element, {
        click: onSelect,
        keydown: event => {
            const key = plainKey(event);
            const move = key === undefined ? undefined : MOVES[key];
            if (move) {
                event.preventDefault();
                onMove(move);
            } else if ((key === 'Delete' || key === 'Backspace') && onClose) {
                event.preventDefault();
                // Not while the key is held: the focus moves to the next tab, which would close too
                if (!event.repeat) {
                    onClose();
                }
            }
        },
    });
}

/** A row of tabs; each tab is wrapped in a list item. The label says what the tabs are, for assistive technology. */
export function tabList(label: string, items: HTMLElement[]): HTMLElement {
    return h('div', { class: 'tab-panel--header' }, h('ul', { role: 'tablist', 'aria-label': label }, items));
}

/**
 * The panel a tab shows. Every tab's panel is in the page; only the selected tab's is displayed.
 * A panel with nothing in it to focus is made a Tab stop itself, so that the Tab key doesn't skip it.
 */
export function tabContent(
    { tabId, selected, focusable = false }: { tabId: string; selected: boolean; focusable?: boolean },
    ...children: Child[]
): HTMLElement {
    return h('div', {
        class: selected ? 'tab-panel--content tab-panel--content_active' : 'tab-panel--content',
        id: contentId(tabId),
        role: 'tabpanel',
        'aria-labelledby': tabId,
        tabindex: focusable && '0',
    }, ...children);
}
