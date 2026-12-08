import { Controller } from '@hotwired/stimulus';
import Translator from 'bazinga-translator';

/**
 * Small in-browser image editor for image file inputs: rotate (quarter turns
 * and fine angle), flip, crop (free or square), brightness, contrast,
 * saturation, sharpness and automatic levels.
 *
 * The edited image is injected back into the file input and a "change" event
 * is dispatched, so preview/cropping controllers keep working as if the file
 * had been picked manually. The server side is untouched: the image goes
 * through the regular upload.
 *
 * The image edited is, in order: the file just picked in the input, then the
 * image already saved for this field (url value).
 */
const PREVIEW_MAX_SIZE = 1000;
const HANDLE_SIZE = 14;
// Material icons (the bundled icon font only holds a subset of Font Awesome)
const ICONS = {
    rotateLeft: 'M7.11 8.53L5.7 7.11C4.8 8.27 4.24 9.61 4.07 11h2.02c.14-.87.49-1.72 1.02-2.47zM6.09 13H4.07c.17 1.39.72 2.73 1.62 3.89l1.41-1.42c-.52-.75-.87-1.59-1.01-2.47zm1.01 5.32c1.16.9 2.51 1.44 3.9 1.61V17.9c-.87-.15-1.71-.49-2.46-1.03L7.1 18.32zM13 4.07V1L8.45 5.55 13 10V6.09c2.84.48 5 2.94 5 5.91s-2.16 5.43-5 5.91v2.02c3.95-.49 7-3.85 7-7.93s-3.05-7.44-7-7.93z',
    rotateRight: 'M15.55 5.55L11 1v3.07C7.06 4.56 4 7.92 4 12s3.05 7.44 7 7.93v-2.02c-2.84-.48-5-2.94-5-5.91s2.16-5.43 5-5.91V10l4.55-4.45zM19.93 11c-.17-1.39-.72-2.73-1.62-3.89l-1.42 1.42c.54.75.88 1.6 1.02 2.47h2.02zM13 17.9v2.02c1.39-.17 2.74-.71 3.9-1.61l-1.44-1.44c-.75.54-1.59.89-2.46 1.03zm3.89-2.42l1.42 1.41c.9-1.16 1.45-2.5 1.62-3.89h-2.02c-.14.87-.48 1.72-1.02 2.48z',
    flip: 'M15 21h2v-2h-2v2zm4-12h2V7h-2v2zM3 5v14c0 1.1.9 2 2 2h4v-2H5V5h4V3H5c-1.1 0-2 .9-2 2zm16-2v2h2c0-1.1-.9-2-2-2zm-8 20h2V1h-2v22zm8-6h2v-2h-2v2zM15 5h2V3h-2v2zm4 8h2v-2h-2v2zm0 8c1.1 0 2-.9 2-2h-2v2z',
    crop: 'M17 15h2V7c0-1.1-.9-2-2-2H9v2h8v8zM7 17V1H5v4H1v2h4v10c0 1.1.9 2 2 2h10v4h2v-4h4v-2H7z',
    square: 'M18 4H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H6V6h12v12z',
    auto: 'M7.5 5.6L10 7 8.6 4.5 10 2 7.5 3.4 5 2l1.4 2.5L5 7zm12 9.8L17 14l1.4 2.5L17 19l2.5-1.4L22 19l-1.4-2.5L22 14zM22 2l-2.5 1.4L17 2l1.4 2.5L17 7l2.5-1.4L22 7l-1.4-2.5zm-7.63 5.29c-.39-.39-1.02-.39-1.41 0L1.29 18.96c-.39.39-.39 1.02 0 1.41l2.34 2.34c.39.39 1.02.39 1.41 0L16.7 11.05c.39-.39.39-1.02 0-1.41l-2.33-2.35zm-1.03 5.49l-2.12-2.12 2.44-2.44 2.12 2.12-2.44 2.44z',
    angle: 'M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z',
    brightness: 'M20 15.31L23.31 12 20 8.69V4h-4.69L12 .69 8.69 4H4v4.69L.69 12 4 15.31V20h4.69L12 23.31 15.31 20H20v-4.69zM12 18V6c3.31 0 6 2.69 6 6s-2.69 6-6 6z',
    contrast: 'M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm1-17.93c3.94.49 7 3.85 7 7.93s-3.05 7.44-7 7.93V4.07z',
    saturation: 'M12 2c-5.33 4.55-8 8.48-8 11.8 0 4.98 3.8 8.2 8 8.2s8-3.22 8-8.2c0-3.32-2.67-7.25-8-11.8z',
    sharpness: 'M12 3L2 21h20L12 3zm1 5.92L18.6 19H13V8.92zm-2 0V19H5.4L11 8.92z',
};
const SLIDERS = {
    angle: { min: -45, max: 45, step: 0.5 },
    brightness: { min: -100, max: 100, step: 1 },
    contrast: { min: -100, max: 100, step: 1 },
    saturation: { min: -100, max: 100, step: 1 },
    sharpness: { min: 0, max: 100, step: 1 },
};

export default class extends Controller {
    static targets = ['input', 'button'];

    static values = {
        url: String,
    };

    connect() {
        this.onKeydown = this.onKeydown.bind(this);
    }

    disconnect() {
        this.close();
    }

    async open() {
        let file = this.inputTarget.files?.[0] ?? null;

        if (!file && this.urlValue) {
            try {
                file = await this.download(this.urlValue);
            } catch (error) {
                this.notify('message.image_editor_load_error');
                return;
            }
        }

        if (!file) {
            this.notify('message.image_editor_no_image');
            return;
        }

        try {
            this.source = await this.decode(file);
        } catch (error) {
            this.notify('message.image_editor_load_error');
            return;
        }

        this.file = file;
        this.resetState();
        this.levels = this.computeLevels();
        this.buildUi();
        this.renderPreview();
    }

    // ----- State -----

    resetState() {
        this.state = {
            quarterTurns: 0,
            flipH: false,
            flipV: false,
            angle: 0,
            brightness: 0,
            contrast: 0,
            saturation: 0,
            sharpness: 0,
            autoLevels: false,
            crop: null, // {x, y, w, h} normalized in the rotated frame
            cropMode: false,
            square: false,
        };
    }

    // Size of the frame holding the whole rotated image: the fine angle enlarges
    // it so that nothing is cut, the empty corners can then be cropped out
    frameSize() {
        const { width, height } = this.source;
        const w = this.state.quarterTurns % 2 === 0 ? width : height;
        const h = this.state.quarterTurns % 2 === 0 ? height : width;
        const theta = this.state.angle * Math.PI / 180;
        const cos = Math.abs(Math.cos(theta));
        const sin = Math.abs(Math.sin(theta));

        return { w: w * cos + h * sin, h: w * sin + h * cos };
    }

    // ----- Rendering -----

    /**
     * Draws the transformed image (quarter turns, flips, fine angle) in a
     * frame of the given scale. The frame is enlarged by the fine angle, so
     * the corners stay empty (white for JPEG, transparent otherwise). If a
     * crop is given, only that part is drawn.
     */
    drawGeometry(scale, crop = null, opaque = false) {
        const frame = this.frameSize();
        const fw = frame.w * scale;
        const fh = frame.h * scale;
        const area = crop ?? { x: 0, y: 0, w: 1, h: 1 };

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(area.w * fw));
        canvas.height = Math.max(1, Math.round(area.h * fh));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (opaque) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        const theta = this.state.angle * Math.PI / 180;

        ctx.imageSmoothingQuality = 'high';
        ctx.translate(fw / 2 - area.x * fw, fh / 2 - area.y * fh);
        ctx.rotate(theta + this.state.quarterTurns * Math.PI / 2);
        ctx.scale((this.state.flipH ? -1 : 1) * scale, (this.state.flipV ? -1 : 1) * scale);
        ctx.drawImage(this.source, -this.source.width / 2, -this.source.height / 2);

        return canvas;
    }

    // Pixel adjustments: levels, brightness, contrast (LUT), saturation, then sharpness
    adjust(canvas) {
        const { brightness, contrast, saturation, sharpness, autoLevels } = this.state;
        if (!brightness && !contrast && !saturation && !sharpness && !autoLevels) {
            return canvas;
        }

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = image.data;

        const lut = new Uint8ClampedArray(256);
        const low = autoLevels ? this.levels.low : 0;
        const high = autoLevels ? this.levels.high : 255;
        const c = contrast * 2.55;
        const contrastFactor = (259 * (c + 255)) / (255 * (259 - c));
        for (let i = 0; i < 256; i++) {
            let v = (i - low) * 255 / Math.max(1, high - low);
            v *= 1 + brightness / 100;
            v = contrastFactor * (v - 128) + 128;
            lut[i] = v;
        }

        const saturationFactor = 1 + saturation / 100;
        for (let i = 0; i < data.length; i += 4) {
            let r = lut[data[i]];
            let g = lut[data[i + 1]];
            let b = lut[data[i + 2]];
            if (saturation) {
                const gray = 0.299 * r + 0.587 * g + 0.114 * b;
                r = gray + (r - gray) * saturationFactor;
                g = gray + (g - gray) * saturationFactor;
                b = gray + (b - gray) * saturationFactor;
            }
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
        }

        if (sharpness) {
            this.sharpen(image, sharpness / 100);
        }

        ctx.putImageData(image, 0, 0);

        return canvas;
    }

    // 3x3 sharpening kernel: center 1 + 4k, cross -k
    sharpen(image, k) {
        const { width, height, data } = image;
        const source = new Uint8ClampedArray(data);
        const row = width * 4;

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const i = y * row + x * 4;
                for (let ch = 0; ch < 3; ch++) {
                    const j = i + ch;
                    data[j] = source[j] * (1 + 4 * k) - k * (source[j - 4] + source[j + 4] + source[j - row] + source[j + row]);
                }
            }
        }
    }

    // Auto levels: ignore the darkest and brightest 0.5% of pixels, computed once on a small copy
    computeLevels() {
        const scale = Math.min(1, 400 / Math.max(this.source.width, this.source.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(this.source.width * scale));
        canvas.height = Math.max(1, Math.round(this.source.height * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(this.source, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

        const histogram = new Array(256).fill(0);
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 0) {
                continue;
            }
            histogram[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++;
            count++;
        }

        const threshold = count * 0.005;
        let low = 0;
        let high = 255;
        for (let sum = 0; low < 255 && (sum += histogram[low]) <= threshold; low++);
        for (let sum = 0; high > 0 && (sum += histogram[high]) <= threshold; high--);

        return high > low ? { low, high } : { low: 0, high: 255 };
    }

    renderPreview() {
        const frame = this.frameSize();
        this.previewScale = Math.min(1, PREVIEW_MAX_SIZE / Math.max(frame.w, frame.h));
        this.previewImage = this.adjust(this.drawGeometry(this.previewScale));
        this.drawPreview();
    }

    // Draws the cached preview, then the crop rectangle and the rotation grid on top
    drawPreview() {
        const canvas = this.ui.canvas;
        canvas.width = this.previewImage.width;
        canvas.height = this.previewImage.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(this.previewImage, 0, 0);

        const w = canvas.width;
        const h = canvas.height;

        if (this.showGrid) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 1; i < 6; i++) {
                ctx.moveTo(Math.round(w * i / 6) + 0.5, 0);
                ctx.lineTo(Math.round(w * i / 6) + 0.5, h);
                ctx.moveTo(0, Math.round(h * i / 6) + 0.5);
                ctx.lineTo(w, Math.round(h * i / 6) + 0.5);
            }
            ctx.stroke();
        }

        const crop = this.state.crop;
        if (crop) {
            const x = crop.x * w;
            const y = crop.y * h;
            const cw = crop.w * w;
            const ch = crop.h * h;

            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            ctx.rect(x, y, cw, ch);
            ctx.fill('evenodd');

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, cw, ch);

            if (this.state.cropMode) {
                const handle = HANDLE_SIZE * this.pixelRatio();
                ctx.fillStyle = '#ffffff';
                for (const [hx, hy] of [[x, y], [x + cw, y], [x, y + ch], [x + cw, y + ch]]) {
                    ctx.fillRect(hx - handle / 2, hy - handle / 2, handle, handle);
                }
            }
        }
    }

    // Canvas pixels per CSS pixel (the preview is scaled down to fit the screen)
    pixelRatio() {
        const rect = this.ui.canvas.getBoundingClientRect();

        return rect.width ? this.ui.canvas.width / rect.width : 1;
    }

    // ----- Actions -----

    rotate(quarterTurns) {
        this.state.quarterTurns = (this.state.quarterTurns + quarterTurns + 4) % 4;
        this.state.crop = null;
        this.renderPreview();
    }

    flip(axis) {
        this.state[axis] = !this.state[axis];
        this.state.crop = null;
        this.renderPreview();
    }

    toggleCrop() {
        this.state.cropMode = !this.state.cropMode;
        this.ui.cropButton.classList.toggle('active', this.state.cropMode);
        this.ui.squareButton.classList.toggle('hidden', !this.state.cropMode);
        this.ui.canvas.classList.toggle('cropping', this.state.cropMode);
        this.drawPreview();
    }

    toggleSquare() {
        this.state.square = !this.state.square;
        this.ui.squareButton.classList.toggle('active', this.state.square);

        if (this.state.square) {
            const frame = this.frameSize();
            const crop = this.state.crop ?? { x: 0, y: 0, w: 1, h: 1 };
            // Largest centered square inside the current crop
            const side = Math.min(crop.w * frame.w, crop.h * frame.h);
            this.state.crop = {
                x: crop.x + (crop.w - side / frame.w) / 2,
                y: crop.y + (crop.h - side / frame.h) / 2,
                w: side / frame.w,
                h: side / frame.h,
            };
            this.drawPreview();
        }
    }

    // The frame grows with the fine angle: keep the crop at the same place and size in pixels
    keepCrop(before) {
        const crop = this.state.crop;
        if (!crop) {
            return;
        }

        const after = this.frameSize();
        const w = Math.min(1, crop.w * before.w / after.w);
        const h = Math.min(1, crop.h * before.h / after.h);
        const x = 0.5 + (crop.x - 0.5) * before.w / after.w;
        const y = 0.5 + (crop.y - 0.5) * before.h / after.h;
        this.state.crop = {
            x: Math.min(1 - w, Math.max(0, x)),
            y: Math.min(1 - h, Math.max(0, y)),
            w,
            h,
        };
    }

    toggleAutoLevels() {
        this.state.autoLevels = !this.state.autoLevels;
        this.ui.autoButton.classList.toggle('active', this.state.autoLevels);
        this.renderPreview();
    }

    reset() {
        this.resetState();
        for (const [name, input] of Object.entries(this.ui.sliders)) {
            input.value = this.state[name];
            this.ui.outputs[name].textContent = this.formatValue(name, this.state[name]);
        }
        for (const button of [this.ui.cropButton, this.ui.squareButton, this.ui.autoButton]) {
            button.classList.remove('active');
        }
        this.ui.squareButton.classList.add('hidden');
        this.ui.canvas.classList.remove('cropping');
        this.renderPreview();
    }

    async apply() {
        this.ui.applyButton.disabled = true;

        try {
            const type = this.outputType();
            const canvas = this.adjust(this.drawGeometry(1, this.state.crop, type === 'image/jpeg'));
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
            if (!blob) {
                throw new Error('Encoding failed');
            }

            const extension = blob.type.split('/')[1] === 'jpeg' ? 'jpg' : blob.type.split('/')[1];
            const baseName = (this.file.name || 'image').replace(/\.[^.]+$/, '');
            const file = new File([blob], `${baseName}.${extension}`, { type: blob.type });

            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            this.inputTarget.files = dataTransfer.files;
            this.inputTarget.dispatchEvent(new Event('change', { bubbles: true }));

            this.close();
        } catch (error) {
            this.ui.applyButton.disabled = false;
            this.notify('message.image_editor_save_error');
        }
    }

    // Keep the original format when the browser can encode it, JPEG otherwise
    outputType() {
        const type = this.file.type;

        return ['image/png', 'image/webp', 'image/jpeg'].includes(type) ? type : 'image/jpeg';
    }

    close() {
        if (!this.ui) {
            return;
        }

        document.removeEventListener('keydown', this.onKeydown);
        this.ui.overlay.remove();
        document.body.classList.remove('image-editor-open');
        this.ui = null;
        this.source?.close?.();
        this.source = null;
        this.previewImage = null;
    }

    onKeydown(event) {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
        }
    }

    // ----- Crop interaction -----

    pointerPosition(event) {
        const rect = this.ui.canvas.getBoundingClientRect();

        return {
            x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
            y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
        };
    }

    onPointerDown(event) {
        if (!this.state.cropMode) {
            return;
        }

        event.preventDefault();
        this.ui.canvas.setPointerCapture(event.pointerId);
        const p = this.pointerPosition(event);
        const crop = this.state.crop;
        const rect = this.ui.canvas.getBoundingClientRect();
        const tolerance = { x: HANDLE_SIZE / rect.width, y: HANDLE_SIZE / rect.height };

        this.drag = { start: p, crop: crop ? { ...crop } : null, mode: 'new' };

        if (crop) {
            const corners = {
                nw: [crop.x, crop.y], ne: [crop.x + crop.w, crop.y],
                sw: [crop.x, crop.y + crop.h], se: [crop.x + crop.w, crop.y + crop.h],
            };
            for (const [name, [cx, cy]] of Object.entries(corners)) {
                if (Math.abs(p.x - cx) <= tolerance.x && Math.abs(p.y - cy) <= tolerance.y) {
                    // Resize: the opposite corner stays fixed
                    this.drag.mode = 'resize';
                    this.drag.anchor = {
                        x: name.includes('w') ? crop.x + crop.w : crop.x,
                        y: name.includes('n') ? crop.y + crop.h : crop.y,
                    };
                    return;
                }
            }
            if (p.x > crop.x && p.x < crop.x + crop.w && p.y > crop.y && p.y < crop.y + crop.h) {
                this.drag.mode = 'move';
            }
        }

        if (this.drag.mode === 'new') {
            this.drag.anchor = p;
        }
    }

    onPointerMove(event) {
        if (!this.drag) {
            return;
        }

        const p = this.pointerPosition(event);

        if (this.drag.mode === 'move') {
            const crop = this.drag.crop;
            this.state.crop = {
                ...crop,
                x: Math.min(1 - crop.w, Math.max(0, crop.x + p.x - this.drag.start.x)),
                y: Math.min(1 - crop.h, Math.max(0, crop.y + p.y - this.drag.start.y)),
            };
        } else {
            this.state.crop = this.rectFrom(this.drag.anchor, p);
        }

        this.drawPreview();
    }

    onPointerUp() {
        if (!this.drag) {
            return;
        }

        // A simple click without dragging removes the crop
        const crop = this.state.crop;
        if (crop && (crop.w * this.ui.canvas.width < 8 || crop.h * this.ui.canvas.height < 8)) {
            this.state.crop = null;
            this.drawPreview();
        }

        this.drag = null;
    }

    // Rectangle between a fixed anchor and the pointer, squared in pixels if needed
    rectFrom(anchor, p) {
        let w = p.x - anchor.x;
        let h = p.y - anchor.y;

        if (this.state.square) {
            const frame = this.frameSize();
            const maxW = (w < 0 ? anchor.x : 1 - anchor.x) * frame.w;
            const maxH = (h < 0 ? anchor.y : 1 - anchor.y) * frame.h;
            const side = Math.min(Math.max(Math.abs(w) * frame.w, Math.abs(h) * frame.h), maxW, maxH);
            w = Math.sign(w || 1) * side / frame.w;
            h = Math.sign(h || 1) * side / frame.h;
        }

        return {
            x: Math.min(anchor.x, anchor.x + w),
            y: Math.min(anchor.y, anchor.y + h),
            w: Math.abs(w),
            h: Math.abs(h),
        };
    }

    // ----- UI -----

    buildUi() {
        this.close();

        const overlay = this.createElement('div', 'image-editor-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', this.trans('label.image_editor'));

        const panel = this.createElement('div', 'image-editor');
        overlay.append(panel);

        const stage = this.createElement('div', 'image-editor-stage');
        const canvas = this.createElement('canvas', 'image-editor-canvas');
        canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
        canvas.addEventListener('pointermove', (event) => this.onPointerMove(event));
        canvas.addEventListener('pointerup', () => this.onPointerUp());
        canvas.addEventListener('pointercancel', () => this.onPointerUp());
        stage.append(canvas);

        const tools = this.createElement('div', 'image-editor-tools');
        tools.append(
            this.createButton(this.icon('rotateLeft'), 'label.image_editor_rotate_left', () => this.rotate(-1)),
            this.createButton(this.icon('rotateRight'), 'label.image_editor_rotate_right', () => this.rotate(1)),
            this.createButton(this.icon('flip'), 'label.image_editor_flip_horizontal', () => this.flip('flipH')),
            this.createButton(this.icon('flip', 90), 'label.image_editor_flip_vertical', () => this.flip('flipV')),
        );
        const cropButton = this.createButton(this.icon('crop'), 'label.image_editor_crop', () => this.toggleCrop());
        const squareButton = this.createButton(this.icon('square'), 'label.image_editor_square', () => this.toggleSquare());
        squareButton.classList.add('hidden');
        const autoButton = this.createButton(this.icon('auto'), 'label.image_editor_auto_levels', () => this.toggleAutoLevels());
        tools.append(cropButton, squareButton, autoButton);

        const sliders = this.createElement('div', 'image-editor-sliders');
        const inputs = {};
        const outputs = {};
        for (const [name, config] of Object.entries(SLIDERS)) {
            const label = this.createElement('label', 'image-editor-slider');
            const title = this.createElement('span', 'image-editor-slider-label');
            title.innerHTML = this.icon(name);
            title.append(this.trans(`label.image_editor_${name}`));

            const input = document.createElement('input');
            input.type = 'range';
            input.min = config.min;
            input.max = config.max;
            input.step = config.step;
            input.value = this.state[name];

            const output = this.createElement('span', 'image-editor-slider-value');
            output.textContent = this.formatValue(name, this.state[name]);

            input.addEventListener('input', () => {
                const before = this.frameSize();
                this.state[name] = parseFloat(input.value);
                if (name === 'angle') {
                    this.keepCrop(before);
                }
                output.textContent = this.formatValue(name, this.state[name]);
                this.showGrid = name === 'angle';
                this.scheduleRender();
            });
            input.addEventListener('change', () => {
                this.showGrid = false;
                this.scheduleRender();
            });
            // Double click puts the slider back to its neutral value
            input.addEventListener('dblclick', () => {
                input.value = 0;
                input.dispatchEvent(new Event('input'));
                input.dispatchEvent(new Event('change'));
            });

            label.append(title, input, output);
            sliders.append(label);
            inputs[name] = input;
            outputs[name] = output;
        }

        const footer = this.createElement('div', 'image-editor-footer');
        const resetButton = this.createElement('button', 'btn-flat waves-effect');
        resetButton.type = 'button';
        resetButton.textContent = this.trans('btn.image_editor_reset');
        resetButton.addEventListener('click', () => this.reset());

        const cancelButton = this.createElement('button', 'btn-flat waves-effect');
        cancelButton.type = 'button';
        cancelButton.textContent = this.trans('btn.image_editor_cancel');
        cancelButton.addEventListener('click', () => this.close());

        const applyButton = this.createElement('button', 'btn waves-effect waves-light');
        applyButton.type = 'button';
        applyButton.textContent = this.trans('btn.image_editor_apply');
        applyButton.addEventListener('click', () => this.apply());

        const spacer = this.createElement('span', 'image-editor-spacer');
        footer.append(resetButton, spacer, cancelButton, applyButton);

        const controls = this.createElement('div', 'image-editor-controls');
        controls.append(tools, sliders, footer);
        panel.append(stage, controls);

        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                this.close();
            }
        });

        document.body.append(overlay);
        document.body.classList.add('image-editor-open');
        document.addEventListener('keydown', this.onKeydown);

        this.ui = { overlay, canvas, sliders: inputs, outputs, cropButton, squareButton, autoButton, applyButton };
        applyButton.focus();
    }

    // Renders at most once per frame while a slider moves
    scheduleRender() {
        if (this.renderPending) {
            return;
        }

        this.renderPending = true;
        requestAnimationFrame(() => {
            this.renderPending = false;
            if (this.ui) {
                this.renderPreview();
            }
        });
    }

    formatValue(name, value) {
        return name === 'angle' ? `${value}°` : `${value > 0 && name !== 'sharpness' ? '+' : ''}${value}`;
    }

    icon(name, rotation = 0) {
        const transform = rotation ? ` transform="rotate(${rotation} 12 12)"` : '';

        return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor"${transform} d="${ICONS[name]}"/></svg>`;
    }

    createElement(tag, className) {
        const element = document.createElement(tag);
        element.className = className;

        return element;
    }

    createButton(icon, label, action) {
        const button = this.createElement('button', 'btn-flat waves-effect image-editor-tool');
        button.type = 'button';
        button.title = this.trans(label);
        button.setAttribute('aria-label', this.trans(label));
        button.innerHTML = icon;
        button.addEventListener('click', action);

        return button;
    }

    // ----- Helpers -----

    async decode(file) {
        if (typeof createImageBitmap === 'function') {
            // Applies the EXIF orientation, like the browser does for <img>
            return createImageBitmap(file, { imageOrientation: 'from-image' });
        }

        const url = URL.createObjectURL(file);
        try {
            const image = new Image();
            image.src = url;
            await image.decode();

            return image;
        } finally {
            URL.revokeObjectURL(url);
        }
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

    trans(key) {
        return Translator.trans(key);
    }

    notify(message) {
        M.toast({ text: this.trans(message), displayLength: 5000 });
    }
}
