export interface Tabs {
    /** Selects the tab and shows the panel it controls, hiding the others. */
    select(tab: HTMLElement): void;
}

/**
 * ARIA tabs: clicking a tab or using the arrow keys shows the panel it controls.
 * Only the selected tab is reachable with Tab (roving tabindex).
 * Tabs and their panels are looked up on every use, so tabs added later work too.
 */
export function setUpTabs(
    header: HTMLElement,
    { onSelect = () => {} }: { onSelect?: (tab: HTMLElement) => void } = {},
): Tabs {
    const tabs = () => Array.from(header.querySelectorAll<HTMLElement>('[role="tab"]'));
    const tabContents = () => Array.from(header.parentElement?.querySelectorAll('.tab-panel--content') ?? []);

    const select = (tab: HTMLElement) => {
        // Deselect all tabs and hide all contents
        tabs().forEach(t => {
            t.setAttribute('aria-selected', 'false');
            t.setAttribute('tabindex', '-1');
        });
        tabContents().forEach(content => content.classList.remove('tab-panel--content_active'));

        // Select the tab and show the content it controls
        tab.setAttribute('aria-selected', 'true');
        tab.setAttribute('tabindex', '0');
        const targetContent = document.getElementById(tab.getAttribute('aria-controls') ?? '');
        if (targetContent) {
            targetContent.classList.add('tab-panel--content_active');
        }
        onSelect(tab);
    };

    // closest(): a click can land on an icon inside the tab
    const tabOf = (event: Event) => (event.target as Element).closest<HTMLElement>('[role="tab"]');

    header.addEventListener('click', event => {
        const tab = tabOf(event);
        if (tab) {
            select(tab);
        }
    });

    header.addEventListener('keydown', event => {
        const tab = tabOf(event);
        if (!tab) {
            return;
        }
        const all = tabs();
        const index = all.indexOf(tab);
        const lastIndex = all.length - 1;
        const nextIndex: number | undefined = {
            ArrowLeft: index === 0 ? lastIndex : index - 1,
            ArrowRight: index === lastIndex ? 0 : index + 1,
            Home: 0,
            End: lastIndex,
        }[event.key];

        const nextTab = nextIndex === undefined ? undefined : all[nextIndex];
        if (!nextTab) {
            return;
        }

        event.preventDefault();
        nextTab.focus();
        select(nextTab);
    });

    // Sync tabindex with the initially selected tab
    const initialTab = tabs().find(tab => tab.getAttribute('aria-selected') === 'true') ?? tabs()[0];
    if (initialTab) {
        select(initialTab);
    }

    return { select };
}
