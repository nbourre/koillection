// Coins plugin: in the image viewer, drag from the edge of a coin to rotate it on itself.
// The centre of the image keeps the viewer's own behaviour (swipe to the next image).

const IMAGE = '.lg-outer img.lg-image';
const RING_START = 0.55; // share of the radius where the rotation ring starts
const RING_END = 1.1;
const HOVER_CLASS = 'coins-rotatable';
const DRAG_CLASS = 'coins-rotating';

let drag = null;
let swallowClick = false;

function rotationOf(img) {
    return parseFloat(img.dataset.coinsRotation || '0');
}

function setRotation(img, degrees) {
    const normalized = ((degrees % 360) + 360) % 360;
    img.dataset.coinsRotation = String(normalized);
    img.style.rotate = `${normalized}deg`;
}

function polar(img, event) {
    const rect = img.getBoundingClientRect();
    const radius = Math.min(img.offsetWidth, img.offsetHeight) / 2;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);

    return {
        distance: radius > 0 ? Math.hypot(dx, dy) / radius : 0,
        angle: Math.atan2(dy, dx) * 180 / Math.PI,
    };
}

function ringImage(event) {
    const img = event.target instanceof Element ? event.target.closest(IMAGE) : null;
    if (!img) {
        return null;
    }

    const { distance } = polar(img, event);

    return distance >= RING_START && distance <= RING_END ? img : null;
}

document.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
        return;
    }

    const img = ringImage(event);
    if (!img) {
        return;
    }

    drag = { img, pointerId: event.pointerId, startAngle: polar(img, event).angle, startRotation: rotationOf(img), moved: false };
    img.setPointerCapture(event.pointerId);
    img.classList.add(DRAG_CLASS);
    event.preventDefault();
    event.stopPropagation();
}, true);

// The viewer listens to mouse and touch events to swipe between images: keep them away while rotating.
for (const type of ['mousedown', 'touchstart']) {
    document.addEventListener(type, (event) => {
        if (drag) {
            event.stopPropagation();
            if (event.cancelable) {
                event.preventDefault();
            }
        }
    }, { capture: true, passive: false });
}

document.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.pointerId) {
        const delta = polar(drag.img, event).angle - drag.startAngle;
        setRotation(drag.img, drag.startRotation + delta);
        drag.moved = true;
        event.preventDefault();
        event.stopPropagation();

        return;
    }

    if (event.pointerType === 'mouse' && event.target instanceof Element) {
        const img = event.target.closest(IMAGE);
        if (img) {
            img.classList.toggle(HOVER_CLASS, ringImage(event) === img);
        }
    }
}, true);

function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) {
        return;
    }

    drag.img.classList.remove(DRAG_CLASS);
    swallowClick = drag.moved;
    drag = null;
    event.stopPropagation();
}

document.addEventListener('pointerup', endDrag, true);
document.addEventListener('pointercancel', endDrag, true);

// A rotation ending outside the coin must not close the viewer.
document.addEventListener('click', (event) => {
    if (swallowClick) {
        swallowClick = false;
        event.stopPropagation();
        event.preventDefault();
    }
}, true);

// Double-click on a coin puts it back straight.
document.addEventListener('dblclick', (event) => {
    const img = event.target instanceof Element ? event.target.closest(IMAGE) : null;
    if (img) {
        setRotation(img, 0);
        event.stopPropagation();
    }
}, true);
