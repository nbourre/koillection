import { Controller } from '@hotwired/stimulus';
import Translator from 'bazinga-translator';

/**
 * Lets the user pick one of the image fields (image or sign data) of a form as
 * the main image. The chosen image is injected into the main image file input
 * of the same form and a "change" event is dispatched, so the preview and
 * cropping controllers keep working as if the file had been picked manually.
 * The server side is untouched: the image is uploaded as a regular main image.
 *
 * The image used is, in order: the file just picked in the field, then the
 * image already saved for this field.
 */
export default class extends Controller {
    static values = {
        url: String,
    };

    connect() {
        if (!this.findMainImageInput()) {
            this.element.classList.add('hidden');
        }
    }

    async select() {
        const mainInput = this.findMainImageInput();
        if (!mainInput) {
            return;
        }

        let file = this.findDatumInput()?.files?.[0] ?? null;

        if (!file && this.urlValue) {
            try {
                file = await this.download(this.urlValue);
            } catch (error) {
                this.notify('message.main_image_load_error');
                return;
            }
        }

        if (!file) {
            this.notify('message.main_image_no_image');
            return;
        }

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        mainInput.files = dataTransfer.files;
        mainInput.dispatchEvent(new Event('change', { bubbles: true }));

        mainInput.closest('.row-file')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        this.notify('message.main_image_replaced');
    }

    async download(url) {
        const response = await fetch(url, { credentials: 'same-origin' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const blob = await response.blob();
        const name = url.split('/').pop().split('?')[0] || 'image';

        return new File([blob], name, { type: blob.type });
    }

    findDatumInput() {
        return this.element.closest('.datum')?.querySelector('input[type="file"]') ?? null;
    }

    findMainImageInput() {
        const form = this.element.closest('form');
        if (!form) {
            return null;
        }

        // Regular image widget (items...) or cropped thumbnail (collections...)
        return Array.from(form.querySelectorAll('input[type="file"][data-preview-target~="input"], input[type="file"][data-croppie-target~="input"]'))
            .find((input) => !input.closest('.datum')) ?? null;
    }

    notify(message) {
        M.toast({ text: Translator.trans(message), displayLength: 5000 });
    }
}
