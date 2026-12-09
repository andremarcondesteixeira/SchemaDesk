import { createElement, createIcon } from '../dom.js';

/**
 * The tree row where the user types a new entry's name.
 *
 * - Enter calls onSubmit(name). It returns an error message to show, or null when the name was accepted.
 * - Escape calls onCancel({ restoreFocus: true }).
 * - Clicking elsewhere calls onCancel({ restoreFocus: false }); switching to another window doesn't.
 */
export function createNameInput({ kind, messageId, onSubmit, onCancel }) {
    const input = createElement('input', {
        type: 'text',
        class: 'folder-tree--input',
        autocomplete: 'off',
        spellcheck: 'false',
        'aria-label': `New ${kind.label.toLowerCase()} name`,
        'aria-describedby': messageId,
    });
    // Rendered empty up front so screen readers announce the error when it's filled in
    const message = createElement('div', { id: messageId, class: 'folder-tree--error', 'aria-live': 'polite' });

    input.addEventListener('keydown', event => {
        // Typing in the input must not trigger the tree's keyboard navigation
        event.stopPropagation();
        // isComposing: Enter that confirms an IME composition isn't a submit
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            const error = onSubmit(input.value.trim());
            if (error) {
                message.textContent = error;
                input.setAttribute('aria-invalid', 'true');
            }
        } else if (event.key === 'Escape') {
            event.preventDefault();
            onCancel({ restoreFocus: true });
        }
    });
    input.addEventListener('input', () => {
        message.textContent = '';
        input.removeAttribute('aria-invalid');
    });
    input.addEventListener('blur', () => {
        if (document.hasFocus()) {
            onCancel({ restoreFocus: false });
        }
    });

    const row = createElement('li', { role: 'none' },
        createElement('div', { class: 'folder-tree--row' }, createIcon(kind.icon), input),
        message);
    return { row, input };
}
