import { Controller } from '@hotwired/stimulus';
import Translator from 'bazinga-translator';

/**
 * Lets the user fill an image file input from the clipboard, either with
 * Ctrl/Cmd+V or with a "paste" button (handy on mobile, where picking a file
 * is cumbersome). The pasted image is injected into the existing file input
 * and a "change" event is dispatched, so preview/cropping controllers keep
 * working as if the file had been picked manually.
 *
 * When a page holds several image fields, a keyboard paste goes to the field
 * the user last hovered, focused or clicked, or to the first one on the page.
 */
let activeController = null;

export default class extends Controller {
    static targets = ['input', 'button'];

    connect() {
        if (!this.canReadClipboard()) {
            this.buttonTargets.forEach((button) => button.classList.add('hidden'));
        }
    }

    disconnect() {
        if (activeController === this) {
            activeController = null;
        }
    }

    activate() {
        activeController = this;
    }

    onPaste(event) {
        if (!this.isPasteTarget() || !event.clipboardData) {
            return;
        }

        // Do not hijack a regular text paste in a form field
        if (this.isEditable(event.target) && event.clipboardData.types.includes('text/plain')) {
            return;
        }

        const file = Array.from(event.clipboardData.files).find((file) => this.accepts(file.type));
        if (!file) {
            return;
        }

        event.preventDefault();
        this.inject(file);
    }

    async paste() {
        this.activate();

        let items;
        try {
            items = await navigator.clipboard.read();
        } catch (error) {
            this.notify('message.clipboard_read_error');
            return;
        }

        for (const item of items) {
            const type = item.types.find((type) => this.accepts(type));
            if (type) {
                this.inject(await item.getType(type));
                return;
            }
        }

        this.notify('message.clipboard_no_image');
    }

    inject(blob) {
        const extension = blob.type.split('/')[1] || 'png';
        const file = new File([blob], blob.name || `clipboard-${Date.now()}.${extension}`, { type: blob.type });

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        this.inputTarget.files = dataTransfer.files;
        this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }));
    }

    accepts(type) {
        const accepted = (this.inputTarget.accept || 'image/*').split(',').map((value) => value.trim());

        return accepted.some((value) => value === type || (value.endsWith('/*') && type.startsWith(value.slice(0, -1))));
    }

    isPasteTarget() {
        if (activeController && activeController.element.isConnected) {
            return activeController === this;
        }

        return document.querySelector('[data-controller~="paste-image"]') === this.element;
    }

    isEditable(element) {
        return element instanceof HTMLElement
            && (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));
    }

    canReadClipboard() {
        return window.isSecureContext && typeof navigator.clipboard?.read === 'function';
    }

    notify(message) {
        M.toast({ text: Translator.trans(message), displayLength: 5000 });
    }
}
