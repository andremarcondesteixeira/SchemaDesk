import { createElement, createIcon, createUnsavedIndicator, requireElement } from './dom';
import { FOLDER_TREE_KINDS } from './folder-tree/kinds';
import { describeItem, isUnsaved, type TreeItem } from './folder-tree/model';
import { setUpTabs, type Tabs } from './tabs';

export interface EntryTabsOptions {
    /** Called with the selected tab's entry id whenever the selection changes, or null when the last tab closes */
    onSelect?: (itemId: string | null) => void;
    /** Called with the entry's id after its tab closed without saving */
    onClose?: (itemId: string) => void;
}

/**
 * The main panel: one tab per open entry.
 * Each tab sits in a chip with its close button: a button can't go inside a tab, so they're siblings.
 * The close button isn't a Tab stop; from the keyboard, Delete closes the focused tab.
 */
export class EntryTabs {
    readonly #tablist: HTMLElement;
    readonly #panel: HTMLElement;
    readonly #tabs: Tabs;
    readonly #onSelect: (itemId: string | null) => void;
    readonly #onClose: (itemId: string) => void;

    constructor(panel: HTMLElement, { onSelect = () => {}, onClose = () => {} }: EntryTabsOptions = {}) {
        this.#panel = panel;
        this.#onSelect = onSelect;
        this.#onClose = onClose;
        const header = requireElement('.tab-panel--header', panel);
        this.#tablist = requireElement('[role="tablist"]', header);
        this.#tabs = setUpTabs(header, { onSelect: tab => onSelect(tab.dataset.itemId ?? null) });

        this.#tablist.addEventListener('click', event => {
            const button = (event.target as Element).closest<HTMLElement>('.tab-panel--close');
            const tab = button?.parentElement?.querySelector<HTMLElement>('[role="tab"]');
            if (tab) {
                this.#close(tab);
            }
        });
        this.#tablist.addEventListener('keydown', event => {
            const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]');
            if (tab && event.key === 'Delete') {
                event.preventDefault();
                this.#close(tab);
            }
        });
    }

    /** Shows the entry in its tab, adding the tab first if the entry isn't open yet. */
    open(item: TreeItem): void {
        const tabId = `${item.id}-Tab`;
        const tab = document.getElementById(tabId) ?? this.#addTab(item, tabId);
        this.#tabs.select(tab);
    }

    #addTab(item: TreeItem, tabId: string): HTMLElement {
        const kind = FOLDER_TREE_KINDS[item.kind];
        const contentId = `${tabId}-Content`;
        const description = describeItem(item);

        const tab = createElement('a', {
            href: 'javascript:void(0)',
            role: 'tab',
            id: tabId,
            'aria-controls': contentId,
            'aria-selected': 'false',
            'aria-keyshortcuts': 'Delete',
            tabindex: '-1',
            'aria-label': description,
            'data-item-id': item.id,
        },
            createIcon(kind.icon),
            createElement('span', { class: 'tab-panel--tab-name' }, item.name),
            ...(isUnsaved(item) ? [createUnsavedIndicator()] : []));
        const close = createElement('button', {
            type: 'button',
            class: 'tab-panel--close',
            tabindex: '-1',
            'aria-label': `Close ${description}`,
            title: 'Close (Delete)',
        }, createIcon('icon-close'));
        this.#tablist.append(createElement('li', { role: 'presentation', class: 'tab-panel--chip' }, tab, close));

        // Placeholder until the editors exist
        this.#panel.append(createElement('div', {
            class: 'tab-panel--content',
            id: contentId,
            role: 'tabpanel',
            'aria-labelledby': tabId,
        }, createElement('p', { class: 'tab-panel--placeholder' }, `${kind.label} "${item.name}"`)));
        return tab;
    }

    /**
     * Closes the tab without saving. If it was selected, its neighbor is selected instead:
     * the one to its right, or to its left if it was the last. Focus follows if it was on the closed tab.
     */
    #close(tab: HTMLElement): void {
        const tabs = Array.from(this.#tablist.querySelectorAll<HTMLElement>('[role="tab"]'));
        const index = tabs.indexOf(tab);
        const wasSelected = tab.getAttribute('aria-selected') === 'true';
        const hadFocus = tab.parentElement?.contains(document.activeElement) ?? false;

        tab.parentElement?.remove();
        document.getElementById(tab.getAttribute('aria-controls') ?? '')?.remove();

        const neighbor = tabs[index + 1] ?? tabs[index - 1];
        if (wasSelected) {
            if (neighbor) {
                this.#tabs.select(neighbor);
            } else {
                this.#onSelect(null);
            }
        }
        if (hadFocus) {
            const selected = this.#tablist.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
            selected?.focus();
        }
        this.#onClose(tab.dataset.itemId ?? '');
    }
}
