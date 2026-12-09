const MIN_PANEL_WIDTH = 160; // px
const KEYBOARD_STEP = 16; // px per arrow key press

/**
 * Lets the user resize the panel before the handle by dragging it or with the arrow keys.
 * The width is stored in the panel's --left-panel-width custom property.
 */
export function setUpResizeHandle(handle: HTMLElement): void {
    const leftPanel = handle.previousElementSibling;
    const rightPanel = handle.nextElementSibling;
    if (!(leftPanel instanceof HTMLElement) || !(rightPanel instanceof HTMLElement)) {
        throw new Error('The resize handle must sit between two panels');
    }

    const setLeftPanelWidth = (width: number) => {
        const totalWidth = leftPanel.offsetWidth + rightPanel.offsetWidth;
        const clampedWidth = Math.min(Math.max(width, MIN_PANEL_WIDTH), totalWidth - MIN_PANEL_WIDTH);

        leftPanel.style.setProperty('--left-panel-width', `${clampedWidth}px`);
        handle.setAttribute('aria-valuenow', String(Math.round((clampedWidth / totalWidth) * 100)));
    };

    // Mouse, pen and touch dragging
    handle.addEventListener('pointerdown', event => {
        const startX = event.clientX;
        const startWidth = leftPanel.offsetWidth;

        // Keep receiving pointer events even when the pointer leaves the handle
        handle.setPointerCapture(event.pointerId);
        document.body.classList.add('is-resizing');

        const onPointerMove = (moveEvent: PointerEvent) => setLeftPanelWidth(startWidth + moveEvent.clientX - startX);

        handle.addEventListener('pointermove', onPointerMove);
        // Fires after pointerup and pointercancel alike
        handle.addEventListener('lostpointercapture', () => {
            handle.removeEventListener('pointermove', onPointerMove);
            document.body.classList.remove('is-resizing');
        }, { once: true });
    });

    // Keyboard resizing
    handle.addEventListener('keydown', event => {
        const width = leftPanel.offsetWidth;
        const newWidth: number | undefined = {
            ArrowLeft: width - KEYBOARD_STEP,
            ArrowRight: width + KEYBOARD_STEP,
            Home: 0,
            End: Infinity,
        }[event.key];

        if (newWidth === undefined) {
            return;
        }

        event.preventDefault();
        setLeftPanelWidth(newWidth);
    });

    // Fill in the initial aria-valuenow
    setLeftPanelWidth(leftPanel.offsetWidth);
}
