// The hand-drawn photo booth around the live camera.
//
// The booth is an SVG redrawn whenever the camera window changes size: a
// cabinet, a sign board, a valance and tied-back curtains, a print slot and a
// floor line. Every stroke is drawn twice with a little seeded wobble, so it
// reads as ink on paper but looks the same on every redraw.

const NS = 'http://www.w3.org/2000/svg';
const INK = '#1d1d22';
const CABINET = '#fffdf8';
const CURTAIN = '#d9503b';
const CURTAIN_DARK = '#b8402f';
const SIGN = '#17171b';

function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** One wobbly stroke from (x1,y1) to (x2,y2), as path data. */
function wob(r, x1, y1, x2, y2, rough = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const off = Math.min(len * 0.012, 2.4) * rough;
  const j = () => (r() - 0.5) * 2 * off;
  const t = 0.35 + r() * 0.3;
  const mx = x1 + (x2 - x1) * t + j();
  const my = y1 + (y2 - y1) * t + j();
  return `M${(x1 + j() * 0.6).toFixed(1)} ${(y1 + j() * 0.6).toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 + j() * 0.6).toFixed(1)} ${(y2 + j() * 0.6).toFixed(1)}`;
}
const line2 = (r, x1, y1, x2, y2, rough) => wob(r, x1, y1, x2, y2, rough) + wob(r, x1, y1, x2, y2, rough);
const rect2 = (r, x, y, w, h, rough) => line2(r, x, y, x + w, y, rough) + line2(r, x + w, y, x + w, y + h, rough) + line2(r, x + w, y + h, x, y + h, rough) + line2(r, x, y + h, x, y, rough);
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;

function path(d, attrs) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
  return p;
}

/** Bounds of an element relative to the booth. */
function rel(el, origin) {
  const r = el.getBoundingClientRect();
  return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, r: r.right - origin.left, b: r.bottom - origin.top };
}

/** A curtain panel tied back at one side of the window. */
function curtain(r, outer, inner, top, bottom, flip) {
  const w = Math.abs(inner - outer);
  const dir = flip ? -1 : 1;
  const tieY = top + (bottom - top) * 0.58;
  const tieX = outer + dir * w * 0.42;
  const footX = outer + dir * w * 0.78;
  const shape =
    `M${outer} ${top}L${inner} ${top}` +
    `Q${inner - dir * w * 0.1} ${top + (tieY - top) * 0.55} ${tieX} ${tieY}` +
    `Q${tieX + dir * w * 0.12} ${tieY + (bottom - tieY) * 0.5} ${footX} ${bottom}` +
    `L${outer} ${bottom}Z`;
  let folds = '';
  for (const f of [0.22, 0.46, 0.7]) {
    const xt = outer + dir * w * f;
    const xm = outer + dir * w * f * 0.42;
    const xb = outer + dir * w * f * 0.78;
    folds += `M${xt.toFixed(1)} ${top + 2}Q${(xt * 0.6 + xm * 0.4).toFixed(1)} ${(top + (tieY - top) * 0.6).toFixed(1)} ${xm.toFixed(1)} ${tieY.toFixed(1)}`;
    folds += `M${xm.toFixed(1)} ${tieY.toFixed(1)}Q${(xm * 0.5 + xb * 0.5).toFixed(1)} ${(tieY + (bottom - tieY) * 0.5).toFixed(1)} ${xb.toFixed(1)} ${bottom - 2}`;
  }
  const outline = wob(r, outer, top, inner, top) + wob(r, outer, top, outer, bottom) + wob(r, outer, bottom, footX, bottom);
  const tie = rect2(r, Math.min(tieX, outer) - 2, tieY - 5, Math.abs(tieX - outer) + 4, 10, 0.6);
  return { shape, folds, outline, tie };
}

export function drawBooth(svg, booth, { sign, viewfinder, base }) {
  const o = booth.getBoundingClientRect();
  if (!o.width || !o.height) return;
  const V = rel(viewfinder, o);
  const S = rel(sign, o);
  const B = rel(base, o);
  if (!V.w || !V.h) return;
  const r = rng(Math.round(V.w * 7 + V.h * 13) || 7);
  const compact = o.width < 560;
  const signVisible = S.h > 0;

  // Cabinet hugs the camera window, with room for curtains on wide screens.
  const side = Math.max(14, Math.min(compact ? 14 : 92, (o.width - V.w) / 2 - 6));
  const x1 = Math.max(4, V.x - side);
  const x2 = Math.min(o.width - 4, V.r + side);
  const top = signVisible ? S.y - 10 : V.y - 26;
  const bottom = B.b - 16;
  const W = x2 - x1;

  svg.setAttribute('width', o.width);
  svg.setAttribute('height', o.height);
  svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
  svg.replaceChildren();

  const thin = { fill: 'none', stroke: INK, 'stroke-width': 1.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const ink = { ...thin, 'stroke-width': 1.7 };

  // Floor and feet
  const floorY = B.b - 5;
  svg.append(path(line2(r, x1 - 60, floorY, x2 + 60, floorY, 0.8), { ...thin, opacity: 0.55 }));
  for (const fx of [x1 + 14, x2 - 30]) svg.append(path(box(fx, bottom, 16, floorY - bottom), { fill: INK }));

  // Depth: a second edge to the right and below
  const d = compact ? 4 : 7;
  svg.append(path(`M${x2} ${top + d}L${x2 + d} ${top + d}L${x2 + d} ${bottom + d}L${x1 + d} ${bottom + d}L${x1 + d} ${bottom}L${x2} ${bottom}Z`, { fill: '#e9e5dc' }));
  svg.append(path(line2(r, x2, top, x2 + d, top + d) + line2(r, x2 + d, top + d, x2 + d, bottom + d) + line2(r, x2 + d, bottom + d, x1 + d, bottom + d), thin));

  // Cabinet
  svg.append(path(box(x1, top, W, bottom - top), { fill: CABINET }));
  svg.append(path(rect2(r, x1, top, W, bottom - top), ink));

  // Cornice
  svg.append(path(box(x1 - 6, top - 9, W + 12, 9), { fill: SIGN }));
  svg.append(path(rect2(r, x1 - 6, top - 9, W + 12, 9, 0.6), thin));

  // Sign board
  if (signVisible) {
    const sx = x1 + 12;
    const sw = W - 24;
    svg.append(path(box(sx, S.y, sw, S.h), { fill: SIGN }));
    svg.append(path(rect2(r, sx, S.y, sw, S.h), ink));
    svg.append(path(rect2(r, sx + 5, S.y + 5, sw - 10, S.h - 10, 0.5), { ...thin, stroke: 'rgba(255,255,255,0.45)', 'stroke-width': 0.9 }));
  }

  // Window frame
  const fx = V.x - 9;
  const fy = V.y - 9;
  svg.append(path(box(fx, fy, V.w + 18, V.h + 18), { fill: INK }));
  svg.append(path(rect2(r, fx - 3, fy - 3, V.w + 24, V.h + 24, 0.7), thin));

  // Curtains, tied back on each side
  const ct = V.y - 22;
  const cb = V.b + 9;
  if (V.x - 9 - x1 > 30) {
    for (const [outer, inner, flip] of [
      [x1 + 6, fx - 4, false],
      [x2 - 6, fx + V.w + 22, true],
    ]) {
      const c = curtain(r, outer, inner, ct, cb, flip);
      svg.append(path(c.shape, { fill: CURTAIN }));
      svg.append(path(c.folds, { ...thin, stroke: CURTAIN_DARK, 'stroke-width': 1.3 }));
      svg.append(path(c.outline, ink));
      svg.append(path(c.tie, { ...thin, fill: '#f0c36a' }));
    }
  }

  // Valance: a scalloped pelmet across the top of the window
  const vy = V.y - 26;
  const vx1 = x1 + 4;
  const vx2 = x2 - 4;
  const n = Math.max(4, Math.round((vx2 - vx1) / (compact ? 34 : 46)));
  const step = (vx2 - vx1) / n;
  let val = `M${vx1} ${vy}L${vx2} ${vy}L${vx2} ${vy + 9}`;
  for (let i = n; i > 0; i--) {
    const a = vx1 + i * step;
    val += `Q${(a - step / 2).toFixed(1)} ${vy + 20} ${(a - step).toFixed(1)} ${vy + 9}`;
  }
  val += 'Z';
  svg.append(path(val, { fill: CURTAIN, stroke: INK, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
  svg.append(path(line2(r, vx1 - 2, vy, vx2 + 2, vy, 0.6), ink));

  // Base panel: a seam, a speaker grille on the left, the print slot on the right
  const seam = B.y + 2;
  svg.append(path(line2(r, x1, seam, x2, seam, 0.7), thin));
  if (W > 420) {
    const gx = x1 + 22;
    let grille = '';
    for (let i = 0; i < 4; i++) grille += wob(r, gx, seam + 22 + i * 7, gx + 42, seam + 22 + i * 7, 0.5);
    svg.append(path(grille, thin));
    const slotX = x2 - 92;
    const slotY = seam + 20;
    svg.append(path(box(slotX, slotY, 64, 7), { fill: INK }));
    svg.append(path(rect2(r, slotX - 4, slotY - 4, 72, 15, 0.5), thin));
    // A strip coming out of the slot
    const stripX = slotX + 22;
    svg.append(path(box(stripX, slotY + 4, 20, 40), { fill: '#fff' }));
    svg.append(path(rect2(r, stripX, slotY + 4, 20, 40, 0.5), thin));
    for (let i = 0; i < 3; i++) svg.append(path(box(stripX + 3, slotY + 9 + i * 11, 14, 9), { fill: '#3a3a40' }));
  }
}

/** Keep the drawing in step with the layout. */
export function watchBooth(svg, booth, parts) {
  let frame = 0;
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => drawBooth(svg, booth, parts));
  };
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(redraw);
    ro.observe(booth);
    ro.observe(parts.viewfinder);
  }
  window.addEventListener('resize', redraw);
  document.fonts?.ready.then(redraw);
  redraw();
  return redraw;
}
