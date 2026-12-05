// Hand-drawn photo frames (transparent PNGs cut from a pen sketch) that can be
// drawn around every photo on the strip.

export const FRAMES = [
  { id: 'sketch-1', name: 'Quick square', src: 'frames/frame-1.png' },
  { id: 'sketch-2', name: 'Scribbled square', src: 'frames/frame-2.png' },
  { id: 'sketch-3', name: 'Double line', src: 'frames/frame-3.png' },
  { id: 'sketch-4', name: 'Tall sketch', src: 'frames/frame-4.png' },
  { id: 'sketch-5', name: 'Rounded scribble', src: 'frames/frame-5.png' },
];

const images = new Map();

/** Load (once) and return the frame's image, or null for "no frame". */
export function loadFrame(id) {
  const f = FRAMES.find((x) => x.id === id);
  if (!f) return Promise.resolve(null);
  if (!images.has(id)) {
    images.set(
      id,
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = f.src;
      }),
    );
  }
  return images.get(id);
}

/**
 * Draw a sketch frame just inside `area` (the visible part of a photo).
 * The drawing is stretched to the photo's shape; a small inset keeps the
 * pen strokes from being cut off at the edges.
 */
export function drawFrame(ctx, img, area) {
  if (!img) return;
  const inset = Math.min(area.w, area.h) * 0.035;
  ctx.drawImage(img, area.x + inset, area.y + inset, area.w - inset * 2, area.h - inset * 2);
}
