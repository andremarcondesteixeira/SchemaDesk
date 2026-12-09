import { createElement, createIcon } from '../dom';
import type { KindInfo } from './kinds';

export interface NameInputOptions {
    kind: KindInfo;
    /** Id for the error message element, which the input references */
    messageId: string;
    /** Called on Enter with the trimmed name. Returns an error message to show, or null when accepted. */
    onSubmit: (name: string) => string | null;
    /** Called on Escape (restoreFocus: true) or when the user clicks elsewhere (restoreFocus: false). */
    onCancel: (options: { restoreFocus: boolean }) => void;
}

/** The tree row where the user types a new entry's name. */
export function createNameInput({ kind, messageId, onSubmit, onCancel }: NameInputOptions) {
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
        // Clicking elsewhere cancels; switching to another window doesn't
        if (document.hasFocus()) {
            onCancel({ restoreFocus: false });
        }
    });

    const row = createElement('li', { role: 'none' },
        createElement('div', { class: 'folder-tree--row' }, createIcon(kind.icon), input),
        message);
    return { row, input };
}
