import { createElement, createIcon, createUnsavedIndicator, requireElement } from './dom';
import { FOLDER_TREE_KINDS } from './folder-tree/kinds';
import { describeItem, type TreeItem } from './folder-tree/model';
import { setUpTabs, type Tabs } from './tabs';

/** The main panel: one tab per open entry. */
export class EntryTabs {
    readonly #tablist: HTMLElement;
    readonly #panel: HTMLElement;
    readonly #tabs: Tabs;

    /** onSelect: called with the entry's id whenever a tab is selected, however that happened. */
    constructor(panel: HTMLElement, { onSelect = () => {} }: { onSelect?: (itemId: string) => void } = {}) {
        this.#panel = panel;
        const header = requireElement('.tab-panel--header', panel);
        this.#tablist = requireElement('[role="tablist"]', header);
        this.#tabs = setUpTabs(header, { onSelect: tab => onSelect(tab.dataset.itemId ?? '') });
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

        const tab = createElement('a', {
            href: 'javascript:void(0)',
            role: 'tab',
            id: tabId,
            'aria-controls': contentId,
            'aria-selected': 'false',
            tabindex: '-1',
            'aria-label': describeItem(item),
            'data-item-id': item.id,
        },
            createIcon(kind.icon),
            createElement('span', { class: 'tab-panel--tab-name' }, item.name),
            ...(item.unsaved ? [createUnsavedIndicator()] : []));
        this.#tablist.append(createElement('li', { role: 'presentation' }, tab));

        // Placeholder until the editors exist
        this.#panel.append(createElement('div', {
            class: 'tab-panel--content',
            id: contentId,
            role: 'tabpanel',
            'aria-labelledby': tabId,
        }, createElement('p', { class: 'tab-panel--placeholder' }, `${kind.label} "${item.name}"`)));
        return tab;
    }
}
