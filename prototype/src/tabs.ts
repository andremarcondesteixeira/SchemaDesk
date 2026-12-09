/**
 * ARIA tabs: clicking a tab or using the arrow keys shows the panel it controls.
 * Only the selected tab is reachable with Tab (roving tabindex).
 */
export function setUpTabs(header: HTMLElement): void {
    const tabs = Array.from(header.querySelectorAll<HTMLElement>('[role="tab"]'));
    const tabContents = header.parentElement?.querySelectorAll('.tab-panel--content') ?? [];

    const selectTab = (tab: HTMLElement) => {
        // Deselect all tabs and hide all contents
        tabs.forEach(t => {
            t.setAttribute('aria-selected', 'false');
            t.setAttribute('tabindex', '-1');
        });
        tabContents.forEach(content => content.classList.remove('tab-panel--content_active'));

        // Select the tab and show the content it controls
        tab.setAttribute('aria-selected', 'true');
        tab.setAttribute('tabindex', '0');
        const targetContent = document.getElementById(tab.getAttribute('aria-controls') ?? '');
        if (targetContent) {
            targetContent.classList.add('tab-panel--content_active');
        }
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => selectTab(tab));

        tab.addEventListener('keydown', event => {
            const lastIndex = tabs.length - 1;
            const nextIndex: number | undefined = {
                ArrowLeft: index === 0 ? lastIndex : index - 1,
                ArrowRight: index === lastIndex ? 0 : index + 1,
                Home: 0,
                End: lastIndex,
            }[event.key];

            const nextTab = nextIndex === undefined ? undefined : tabs[nextIndex];
            if (!nextTab) {
                return;
            }

            event.preventDefault();
            nextTab.focus();
            selectTab(nextTab);
        });
    });

    // Sync tabindex with the initially selected tab
    const initialTab = tabs.find(tab => tab.getAttribute('aria-selected') === 'true') ?? tabs[0];
    if (initialTab) {
        selectTab(initialTab);
    }
}
