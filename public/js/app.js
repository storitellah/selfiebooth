import { GROUPS, LOOKS, getLook, applyLook } from './filters.js';
import {
  BACKDROPS,
  DOWNLOAD_DPI,
  PRINT_DPI,
  FONTS,
  CAPTION_FONTS,
  FORMAT_LIST,
  getFormat,
  getBackdrop,
  cardLayout,
  stampGeometry,
  parseStampValues,
  coverCrop,
  renderCard,
  renderSheet,
  canvasToJpeg,
  formatStamp,
  paperFromMm,
} from './layout.js';
import { getPrinterStatus, listPrinters, configurePrinter, printViaServer, printViaBrowser, checkPrinter } from './printing.js';
import { bluetoothSupported, connectBluetooth, bluetoothPrinter, printBluetooth } from './bluetooth.js';
import { listCameras, openCamera, describeCamera, captureStill, isProCamera } from './camera.js';
import { SUPPORT } from './config.js';
import { STICKER_GROUPS, MAX_STICKERS, drawStickers, stickerIcon, getSticker, layoutStickers, hitSticker, nextPlacement } from './stickers.js';
import { FRAMES, FRAME_GROUPS, drawFrame } from './frames.js';
import { TEMPLATES, TEMPLATE_GROUPS, getTemplate } from './templates.js';
import { sampleShots } from './samples.js';
import { buildZip } from './zip.js';
import { isMobile, releaseCanvas, canShareFiles, MAX_CAPTURE_EDGE } from './device.js';
import { $, el, icon, toast, ask, saveFile, shareFile, stamp as fileStamp, decodeBlob, openDialog, closeDialog } from './ui.js';
import * as booth from './booth.js';
import { watchBooth } from './sketch.js';

// ---------------------------------------------------------------------------
// Per-device settings (camera, printer, countdown). The style lives in booth.js.

const DEVICE_KEY = 'selfiestudio-device';
const device = { autoPrint: true, copies: 1, mirror: true, cameraId: null, eyeline: 'auto', countdown: 3, tab: 'templates', btWidth: 384, cameraOk: false };
try {
  Object.assign(device, JSON.parse(localStorage.getItem(DEVICE_KEY) || '{}'));
} catch {
  /* storage unavailable */
}
if (!['templates', 'layout', 'look', 'frame', 'stickers', 'setup', 'card'].includes(device.tab)) device.tab = 'templates';
const saveDevice = () => {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
  } catch {
    /* ignore */
  }
};

const S = () => booth.style;
const X = () => booth.text;

const state = {
  stream: null,
  video: document.createElement('video'),
  shots: [], // drawables for the card being edited
  session: null, // the film-roll entry those shots belong to
  busy: false,
  printer: { server: false, connected: false, ready: false },
  out: null, // rendered card + sheet for sharing / printing
  takenAt: null,
  lookGroup: 'colour',
  templateGroup: 'all',
  templateQuery: '',
  view: 'studio', // the booth is the whole page
  selected: -1, // index of the sticker being edited on the preview
};
// iOS Safari only delivers frames from a muted, inline video that is part of
// the page, so keep it attached (but invisible) rather than off-DOM.
for (const attr of ['muted', 'playsinline', 'autoplay']) state.video.setAttribute(attr, '');
state.video.muted = true;
state.video.playsInline = true;
state.video.className = 'camera-feed';
document.body.append(state.video);

const slotAspect = () => cardLayout(S().format, 100).aspect;

// ---------------------------------------------------------------------------
// Camera

async function startCamera() {
  const msg = $('cameraMsg');
  msg.hidden = false;
  $('retryCamera').hidden = true;
  $('shutter').disabled = true;
  msg.querySelector('.camera-msg-title').textContent = 'Starting the camera…';
  msg.querySelector('.camera-msg-body').textContent = 'Allow camera access when your browser asks.';
  stopCamera();
  try {
    try {
      state.stream = await openCamera(device.cameraId);
    } catch (err) {
      // A remembered camera may have been unplugged: fall back to the default.
      if (!device.cameraId || err.name === 'NotAllowedError') throw err;
      device.cameraId = null;
      saveDevice();
      state.stream = await openCamera(null);
    }
    state.video.srcObject = state.stream;
    await state.video.play();
    previewSized = false;
    msg.hidden = true;
    $('shutter').disabled = false;
    if (!device.cameraOk) {
      device.cameraOk = true;
      saveDevice();
    }
    await refreshCameraList();
    updateThumbs();
  } catch (err) {
    const insecure = err.name === 'InsecureContext' || !window.isSecureContext;
    msg.querySelector('.camera-msg-title').textContent = insecure ? 'The camera needs a secure page' : 'No camera available';
    msg.querySelector('.camera-msg-body').textContent = insecure
      ? 'Open the booth at http://localhost on this computer, or over https. You can still make cards from photos.'
      : err.name === 'NotAllowedError'
        ? 'Camera access was blocked. Allow it in the address bar and try again, or use photos from this device.'
        : err.name === 'NotReadableError'
          ? 'Another app is using this camera. Close it, then try again.'
          : 'Connect or enable a camera and try again, or use photos from this device.';
    $('retryCamera').textContent = 'Try again';
    $('retryCamera').hidden = false;
  }
}

/** Start right away if the camera was allowed before; otherwise wait for a tap,
 *  so the permission prompt doesn't greet first-time visitors. */
async function maybeStartCamera() {
  let granted = device.cameraOk;
  try {
    const p = await navigator.permissions.query({ name: 'camera' });
    if (p.state === 'granted') granted = true;
    if (p.state === 'denied') granted = true; // startCamera explains how to unblock it
  } catch {
    /* Safari and Firefox may not know the camera permission */
  }
  if (granted || !navigator.mediaDevices?.getUserMedia) return startCamera();
  const msg = $('cameraMsg');
  msg.querySelector('.camera-msg-title').textContent = 'Start the camera';
  msg.querySelector('.camera-msg-body').textContent = 'The picture stays in this browser. Nothing is uploaded.';
  $('retryCamera').textContent = 'Start the camera';
  $('retryCamera').hidden = false;
  msg.hidden = false;
}

function stopCamera() {
  state.stream?.getTracks().forEach((t) => t.stop());
  state.stream = null;
  state.video.srcObject = null;
}

const activeCameraLabel = () => state.stream?.getVideoTracks()[0]?.label || '';

async function refreshCameraList() {
  const select = $('cameraSelect');
  const cams = await listCameras().catch(() => []);
  const activeId = state.stream?.getVideoTracks()[0]?.getSettings().deviceId;
  select.innerHTML = '';
  for (const cam of cams) select.append(new Option(`${cam.pro ? '★ ' : ''}${cam.label}`, cam.id, false, cam.id === activeId));
  if (!cams.length) select.append(new Option('No cameras found', ''));
  const info = await describeCamera(state.stream).catch(() => null);
  $('cameraInfo').textContent = info ? `Live ${info.video}${info.photo ? ` · photos up to ${info.photo}` : ''}` : '';
  updateEyeline();
}

// Eye-contact guide
function eyelineMode() {
  if (device.eyeline !== 'auto') return device.eyeline;
  return isProCamera(activeCameraLabel()) ? 'lens' : 'top';
}
function updateEyeline(active = state.busy) {
  const mode = eyelineMode();
  const onStudio = state.view === 'studio';
  $('eyeline').classList.toggle('show', onStudio && mode === 'top' && active);
  $('eyeline').classList.toggle('idle', onStudio && mode === 'top' && !active);
  $('lensCue').hidden = !(mode === 'lens' && active);
}

// ---------------------------------------------------------------------------
// Live preview with the chosen look, frame and stickers

const preview = $('preview');
const pctx = preview.getContext('2d', { willReadFrequently: true });
let previewSized = false;
let previewMax = isMobile ? 720 : 960;
let slowFrames = 0;
function sizePreview() {
  previewSized = true;
  const w = Math.min(previewMax, Math.round(preview.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5)) || 720);
  preview.width = w;
  preview.height = Math.round(w / slotAspect());
}

function setViewfinderShape() {
  const a = slotAspect();
  $('booth').style.setProperty('--aspect', String(a));
  preview.style.aspectRatio = String(a);
  $('viewfinder').style.aspectRatio = String(a);
  previewSized = false;
}

function drawVideo(ctx, w, h) {
  const v = state.video;
  const c = coverCrop(v.videoWidth, v.videoHeight, w / h);
  ctx.save();
  if (device.mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, c.sx, c.sy, c.sw, c.sh, 0, 0, w, h);
  ctx.restore();
}

/** A stand-in photo for when there's no camera, so styling still shows. */
let standIn = null;
function drawStandIn(ctx, w, h) {
  if (!standIn || standIn.width !== w || standIn.height !== h) standIn = sampleShots(1, 4, w, h)[0];
  ctx.drawImage(standIn, 0, 0, w, h);
}

function frameOpts() {
  const bd = getBackdrop(S().backdrop);
  return { paper: bd.paper, ink: bd.ink, date: state.takenAt || new Date() };
}

function renderLoop() {
  const live = state.video.readyState >= 2;
  if (state.view === 'studio' && (live || !state.stream)) {
    if (!previewSized) sizePreview();
    const t0 = performance.now();
    const w = preview.width;
    const h = preview.height;
    if (live) drawVideo(pctx, w, h);
    else drawStandIn(pctx, w, h);
    applyLook(pctx, w, h, getLook(S().look), { seed: 9 });
    const area = visibleArea(w, h);
    if (S().frame) drawFrame(pctx, S().frame, area, frameOpts());
    if (S().stickers.length) {
      const placed = layoutStickers(S().stickers, area);
      drawStickers(pctx, placed);
      const sel = placed[state.selected];
      if (sel && !state.busy) {
        pctx.save();
        pctx.strokeStyle = '#ffffff';
        pctx.lineWidth = Math.max(1.5, w / 400);
        pctx.setLineDash([w / 90, w / 140]);
        pctx.shadowColor = 'rgba(0,0,0,0.5)';
        pctx.shadowBlur = 4;
        pctx.beginPath();
        pctx.arc(sel.x, sel.y, sel.size * 0.62, 0, Math.PI * 2);
        pctx.stroke();
        pctx.restore();
      }
    }
    if (performance.now() - t0 > 34 && ++slowFrames > 20 && previewMax > 360) {
      previewMax = Math.round(previewMax * 0.8);
      previewSized = false;
      slowFrames = 0;
    }
  }
  requestAnimationFrame(renderLoop);
}
window.addEventListener('resize', () => (previewSized = false));
window.addEventListener('orientationchange', () => (previewSized = false));

const hasStampBand = () => Boolean(X().stampText.trim() || parseStampValues(X().stampValues).length);

/** The part of a w×h photo that stays visible (the stamp window in stamp mode). */
function visibleArea(w, h) {
  if (!S().postage) return { x: 0, y: 0, w, h };
  const { aspect } = stampGeometry(S().stampShape, w, h, hasStampBand());
  const c = coverCrop(w, h, aspect);
  return { x: c.sx, y: c.sy, w: c.sw, h: c.sh };
}

function syncStampGuide() {
  const guide = $('stampGuide');
  guide.hidden = !S().postage;
  if (S().postage) {
    const slot = cardLayout(S().format, 100).frames[0];
    const { aspect } = stampGeometry(S().stampShape, slot.w, slot.h, hasStampBand());
    guide.style.setProperty('--w', `${Math.min(100, (aspect / slotAspect()) * 100)}%`);
  }
}

// ---------------------------------------------------------------------------
// Dragging stickers on the live preview

const pointers = new Map();
let gesture = null;

function previewPoint(e) {
  const r = preview.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * preview.width, y: ((e.clientY - r.top) / r.height) * preview.height };
}

function selectSticker(i) {
  state.selected = i;
  $('stickerTools').hidden = i < 0;
}

let stickerCommit = null;
function stickersChanged({ persist = false } = {}) {
  refreshCard();
  clearTimeout(stickerCommit);
  if (persist) booth.updateStyle({ stickers: [...S().stickers] });
  else stickerCommit = setTimeout(() => booth.updateStyle({ stickers: [...S().stickers] }), 400);
}

function editSticker(i, fn) {
  const list = S().stickers;
  if (!list[i]) return;
  fn(list[i]);
  const p = list[i];
  p.x = Math.min(1, Math.max(0, p.x));
  p.y = Math.min(1, Math.max(0, p.y));
  p.s = Math.min(0.9, Math.max(0.06, p.s));
}

function removeSticker(i) {
  const list = S().stickers;
  if (!list[i]) return;
  list.splice(i, 1);
  selectSticker(-1);
  stickersChanged({ persist: true });
}

function setupStickerDragging() {
  preview.tabIndex = 0;
  preview.addEventListener('pointerdown', (e) => {
    if (state.busy || !S().stickers.length) return;
    const pt = previewPoint(e);
    const area = visibleArea(preview.width, preview.height);
    pointers.set(e.pointerId, pt);
    if (pointers.size === 1) {
      const i = hitSticker(S().stickers, area, pt.x, pt.y);
      selectSticker(i);
      if (i < 0) return;
      // Bring it to the front.
      const list = S().stickers;
      list.push(list.splice(i, 1)[0]);
      selectSticker(list.length - 1);
      const p = list[list.length - 1];
      gesture = { type: 'drag', dx: p.x - (pt.x - area.x) / area.w, dy: p.y - (pt.y - area.y) / area.h, area };
      preview.setPointerCapture(e.pointerId);
      e.preventDefault();
    } else if (pointers.size === 2 && state.selected >= 0) {
      const [a, b] = [...pointers.values()];
      const p = S().stickers[state.selected];
      gesture = { type: 'pinch', dist: Math.hypot(b.x - a.x, b.y - a.y) || 1, angle: Math.atan2(b.y - a.y, b.x - a.x), s: p.s, r: p.r };
      preview.setPointerCapture(e.pointerId);
    }
  });
  preview.addEventListener('pointermove', (e) => {
    const pt = previewPoint(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, pt);
    if (!gesture) {
      if (!state.busy && S().stickers.length) {
        const over = hitSticker(S().stickers, visibleArea(preview.width, preview.height), pt.x, pt.y) >= 0;
        preview.style.cursor = over ? 'grab' : '';
      }
      return;
    }
    if (gesture.type === 'drag') {
      const { area } = gesture;
      editSticker(state.selected, (p) => {
        p.x = (pt.x - area.x) / area.w + gesture.dx;
        p.y = (pt.y - area.y) / area.h + gesture.dy;
      });
      preview.style.cursor = 'grabbing';
    } else if (gesture.type === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      editSticker(state.selected, (p) => {
        p.s = gesture.s * (dist / gesture.dist);
        p.r = gesture.r + (angle - gesture.angle);
      });
    }
    stickersChanged();
  });
  const end = (e) => {
    pointers.delete(e.pointerId);
    if (gesture && pointers.size === 0) {
      gesture = null;
      preview.style.cursor = '';
      stickersChanged({ persist: true });
    } else if (gesture?.type === 'pinch' && pointers.size === 1) gesture = null;
  };
  preview.addEventListener('pointerup', end);
  preview.addEventListener('pointercancel', end);
  preview.addEventListener(
    'wheel',
    (e) => {
      if (state.busy || !S().stickers.length) return;
      const pt = previewPoint(e);
      let i = hitSticker(S().stickers, visibleArea(preview.width, preview.height), pt.x, pt.y);
      if (i < 0) i = state.selected;
      if (i < 0) return;
      e.preventDefault();
      selectSticker(i);
      editSticker(i, (p) => {
        if (e.shiftKey || e.altKey) p.r += e.deltaY * 0.004;
        else p.s *= Math.exp(-e.deltaY * 0.0015);
      });
      stickersChanged();
    },
    { passive: false },
  );
  preview.addEventListener('dblclick', (e) => {
    const pt = previewPoint(e);
    const i = hitSticker(S().stickers, visibleArea(preview.width, preview.height), pt.x, pt.y);
    if (i >= 0) removeSticker(i);
  });
  preview.addEventListener('keydown', (e) => {
    const i = state.selected;
    if (i < 0) return;
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      editSticker(i, (p) => {
        p.x += moves[e.key][0];
        p.y += moves[e.key][1];
      });
      stickersChanged();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeSticker(i);
    } else if (e.key === 'Escape') selectSticker(-1);
  });
  for (const b of $('stickerTools').querySelectorAll('[data-st]')) {
    b.onclick = () => {
      const i = state.selected;
      if (b.dataset.st === 'remove') return removeSticker(i);
      editSticker(i, (p) => {
        if (b.dataset.st === 'larger') p.s *= 1.15;
        if (b.dataset.st === 'smaller') p.s /= 1.15;
        if (b.dataset.st === 'rotate') p.r += Math.PI / 12;
      });
      stickersChanged({ persist: true });
    };
  }
}

// ---------------------------------------------------------------------------
// Rendering the card

function cardOptions(overrides = {}) {
  const s = S();
  const t = X();
  return {
    format: s.format,
    look: getLook(s.look),
    backdrop: s.backdrop,
    caption: t.caption,
    captionFont: s.captionFont,
    tilt: s.tilt,
    postage: s.postage,
    stampShape: s.stampShape,
    stampText: t.stampText,
    stampValues: parseStampValues(t.stampValues),
    stickers: s.stickers,
    frame: s.frame,
    date: state.takenAt || new Date(),
    stamp: formatStamp(state.takenAt || new Date()),
    ...overrides,
  };
}

const cardKind = (F) => (F.size.w > F.size.h ? 'wide' : F.perSheet === 2 ? 'strip' : 'card');

let previewQueued = false;
function refreshCard() {
  state.out = null;
  if (previewQueued) return;
  previewQueued = true;
  requestAnimationFrame(() => {
    previewQueued = false;
    const F = getFormat(S().format);
    const card = renderCard(state.shots, cardOptions({ dpi: F.size.w > 2 ? 90 : 150 }));
    const out = $('stripPreview');
    out.width = card.width;
    out.height = card.height;
    out.getContext('2d').drawImage(card, 0, 0);
    releaseCanvas(card);
    $('stripHolder').dataset.kind = cardKind(F);
    syncCardActions();
    scheduleThumbUpdate();
  });
}

function syncCardActions() {
  const ready = state.shots.some(Boolean) && !state.busy;
  for (const b of $('cardActions').querySelectorAll('button')) b.disabled = !ready;
  $('clearShots').disabled = !ready;
}

let fontsReady = null;
function loadFonts() {
  if (!fontsReady) {
    const fams = new Set([`italic 600 40px ${FONTS.caption}`, `500 20px ${FONTS.stamp}`, ...Object.values(CAPTION_FONTS).map((f) => `${f.weight} 40px ${f.family}`)]);
    fontsReady = Promise.all([...fams].map((f) => document.fonts?.load(f).catch(() => {}))).catch(() => {});
  }
  return fontsReady;
}

/** Full-resolution card + 4×6 sheet, rendered once per change. */
async function buildOutputs() {
  if (state.out) return state.out;
  await loadFonts();
  const key = Symbol('out');
  state.outKey = key;
  const card = renderCard(state.shots, cardOptions({ dpi: DOWNLOAD_DPI, placeholder: false }));
  const sheet = renderSheet(card, { format: S().format, backdrop: S().backdrop, dpi: PRINT_DPI });
  const [cardJpg, sheetJpg] = await Promise.all([canvasToJpeg(card, { dpi: DOWNLOAD_DPI, quality: 0.95 }), canvasToJpeg(sheet, { dpi: PRINT_DPI, quality: 0.95 })]);
  releaseCanvas(card);
  releaseCanvas(sheet);
  if (state.outKey !== key) return buildOutputs(); // restyled meanwhile
  state.out = { cardJpg, sheetJpg, at: state.takenAt || new Date() };
  return state.out;
}

const fileName = (kind) => `selfie-studio-${kind}-${fileStamp(state.out?.at || new Date())}.jpg`;
const cardFile = (o) => new File([o.cardJpg], fileName(getFormat(S().format).perSheet === 2 ? 'strip' : 'card'), { type: 'image/jpeg' });
const sheetFile = (o) => new File([o.sheetJpg], fileName('4x6'), { type: 'image/jpeg' });

// Small preview of the card for the film roll.
async function thumbJpeg(shots = state.shots) {
  const F = getFormat(S().format);
  const card = renderCard(shots, cardOptions({ dpi: Math.round(300 / F.size.h), placeholder: true }));
  const jpg = await canvasToJpeg(card, { quality: 0.82 });
  releaseCanvas(card);
  return jpg;
}

// Keep the roll thumbnail of the open card in step with style changes.
let thumbTimer;
function scheduleThumbUpdate() {
  clearTimeout(thumbTimer);
  if (!state.session || state.busy) return;
  const session = state.session;
  thumbTimer = setTimeout(async () => {
    if (state.session !== session) return;
    session.thumb = await thumbJpeg();
    session.format = S().format;
    await booth.updateSession(session);
  }, 1800);
}

// ---------------------------------------------------------------------------
// Shooting

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function buildDots() {
  const n = booth.shotCount();
  const dots = $('shotDots');
  dots.innerHTML = '';
  for (let i = 0; i < n; i++) dots.append(el('span'));
  setDots(state.shots.filter(Boolean).length);
  const how = isMobile ? 'Tap the shutter' : 'Press <kbd>space</kbd>';
  $('shootHint').innerHTML = `${how} · ${n === 1 ? 'one photo' : `${n} photos, ${device.countdown} s apart`} · tap a photo on the card to retake it`;
  $('shutter').setAttribute('aria-label', n === 1 ? 'Take a photo' : 'Take photos');
}
function setDots(n) {
  [...$('shotDots').children].forEach((d, i) => d.classList.toggle('done', i < n));
}

async function countdown(label) {
  const elc = $('countdown');
  const near = $('eyelineCount');
  for (let s = device.countdown; s >= 1; s--) {
    elc.innerHTML = '';
    elc.append(el('div', {}, String(s), el('small', { text: label })));
    near.textContent = String(s);
    for (const n of [elc, near]) {
      n.classList.remove('tick');
      void n.offsetWidth;
      n.classList.add('tick');
    }
    await wait(1000);
  }
  elc.textContent = '';
  near.textContent = '';
}

function fireFlash() {
  const flash = $('flash');
  flash.classList.remove('fire');
  void flash.offsetWidth;
  flash.classList.add('fire');
}

async function runSession() {
  if (state.busy || !state.stream || state.view !== 'studio') return;
  state.busy = true;
  selectSticker(-1);
  $('shutter').disabled = true;
  state.shots = [];
  state.session = null;
  state.takenAt = new Date();
  const n = booth.shotCount();
  setDots(0);
  updateEyeline(true);
  refreshCard();
  loadFonts();
  try {
    for (let i = 0; i < n; i++) {
      await countdown(i === 0 ? 'Get ready' : `Pose ${i + 1} of ${n}`);
      fireFlash();
      state.shots.push(await captureStill(state.video, { mirror: device.mirror }));
      setDots(i + 1);
      refreshCard();
      await wait(450);
    }
    await saveToRoll();
    await showResult();
  } finally {
    state.busy = false;
    updateEyeline(false);
    $('shutter').disabled = !state.stream;
    syncCardActions();
  }
}

async function shotsToBlobs(shots) {
  return Promise.all(shots.filter(Boolean).map((c) => (c instanceof Blob ? c : canvasToJpeg(c, { quality: 0.92 }))));
}

async function saveToRoll() {
  try {
    const blobs = await shotsToBlobs(state.shots);
    state.session = await booth.addSession({ shots: blobs, takenAt: state.takenAt, thumb: await thumbJpeg() });
  } catch (err) {
    toast(`Couldn't save to the film roll: ${err.message}`);
  }
}

/** Click a photo on the card preview to retake just that one. */
async function retakeAt(event) {
  if (state.busy || !state.shots.some(Boolean)) return;
  if (!state.stream) {
    toast('Turn the camera on to retake a photo.');
    return;
  }
  const canvas = $('stripPreview');
  const r = canvas.getBoundingClientRect();
  const L = cardLayout(S().format, 100);
  const x = ((event.clientX - r.left) / r.width) * L.W;
  const y = ((event.clientY - r.top) / r.height) * L.H;
  const i = L.frames.findIndex((f) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
  if (i < 0) return;
  state.busy = true;
  selectSticker(-1);
  $('shutter').disabled = true;
  syncCardActions();
  updateEyeline(true);
  try {
    await countdown(`Retake photo ${i + 1}`);
    fireFlash();
    state.shots[i] = await captureStill(state.video, { mirror: device.mirror });
    refreshCard();
    if (state.session) {
      state.session.shots = await shotsToBlobs(state.shots);
      state.session.thumb = await thumbJpeg();
      await booth.updateSession(state.session);
    }
    toast(`Photo ${i + 1} retaken.`);
  } finally {
    state.busy = false;
    updateEyeline(false);
    $('shutter').disabled = !state.stream;
    syncCardActions();
  }
}

function clearShots() {
  state.shots = [];
  state.session = null;
  state.takenAt = null;
  setDots(0);
  refreshCard();
  renderRoll();
}

// Photos from the device instead of the camera.
async function importPhotos(files) {
  const list = [...files].filter((f) => f.type.startsWith('image/'));
  if (!list.length) return;
  const n = booth.shotCount();
  toast(`Adding ${list.length} photo${list.length > 1 ? 's' : ''}…`);
  const canvases = [];
  for (const f of list) {
    try {
      const img = await decodeBlob(`import:${f.name}:${f.size}:${f.lastModified}`, f);
      const k = Math.min(1, MAX_CAPTURE_EDGE / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      canvases.push(c);
    } catch {
      /* skip unreadable files */
    }
  }
  let made = 0;
  for (let i = 0; i < canvases.length; i += n) {
    state.shots = canvases.slice(i, i + n);
    state.takenAt = new Date();
    await saveToRoll();
    made++;
  }
  setDots(state.shots.length);
  refreshCard();
  toast(made > 1 ? `Added ${made} cards to the film roll.` : 'Card added to the film roll.');
}

// ---------------------------------------------------------------------------
// Result, sharing and saving

function setStatus(text, kind = '') {
  for (const id of ['printStatus', 'resultStatus']) {
    const e = $(id);
    e.textContent = text;
    e.className = `print-status ${kind}`;
  }
}

let resultUrl = null;
async function showResult() {
  $('shareMenu').hidden = true;
  setStatus('Developing…');
  const out = await buildOutputs();
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = URL.createObjectURL(out.cardJpg);
  $('resultImg').src = resultUrl;
  $('result').dataset.kind = $('stripHolder').dataset.kind;
  openDialog($('result'));
  state.pendingPrint = false;
  if (!device.autoPrint) return setStatus('Ready to share, save or print.');
  if (state.printer.connected && state.printer.ready) return printCard();
  if (bluetoothPrinter()?.connected) return printCard();
  if (state.printer.server) {
    state.pendingPrint = true;
    setStatus(
      state.printer.connected
        ? `The printer isn't ready (${(state.printer.reasons || []).join(', ') || state.printer.state}). Your card will print as soon as it is.`
        : 'Looking for a Wi-Fi or Bluetooth printer… your card prints as soon as one is found.',
    );
    return watchForPrinter();
  }
  // Website without the desktop app: open the print dialog by itself on
  // computers (Chrome started with --kiosk-printing prints silently).
  if (!isMobile) return printCard({ auto: true });
  setStatus('Ready to share, save or print.');
}

const SHARE_TEXT = 'Made with Selfie Studio by Storitellah';

async function shareCard() {
  if (!state.shots.some(Boolean)) return;
  const out = await buildOutputs();
  const file = cardFile(out);
  if (canShareFiles(file)) {
    try {
      await navigator.share({ files: [file], title: 'Selfie Studio', text: SHARE_TEXT });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  if (!$('result').open) await showResult();
  $('shareMenu').hidden = false;
}

async function cardAsPng() {
  const out = await buildOutputs();
  const img = await createImageBitmap(out.cardJpg);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  img.close?.();
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  releaseCanvas(c);
  return blob;
}

async function copyCard() {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('copy not supported');
  // Safari wants the promise handed over synchronously inside the click.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': cardAsPng() })]);
}

async function shareVia(kind) {
  const out = await buildOutputs();
  if (kind === 'save') return saveFile(cardFile(out));
  if (kind === 'sheet') return saveFile(sheetFile(out));
  if (kind === 'copy') {
    try {
      await copyCard();
      toast('Card copied. Paste it anywhere.');
    } catch {
      toast("This browser can't copy images. Use “Save to this device” instead.");
    }
    return;
  }
  if (kind === 'whatsapp') {
    // WhatsApp links can't carry a photo, so copy it first, then open the chat picker.
    let copied = false;
    try {
      await copyCard();
      copied = true;
    } catch {
      saveFile(cardFile(out));
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`, '_blank', 'noopener');
    toast(copied ? 'Card copied. Pick a chat and paste it in (⌘V / Ctrl+V).' : 'Card saved. Attach it in your WhatsApp chat.');
  }
}

async function cardAction(action) {
  if (action === 'share') return shareCard();
  if (action === 'save') return saveFile(cardFile(await buildOutputs()));
  if (action === 'print') return printCard();
}

// ---------------------------------------------------------------------------
// Printing: desktop app (Wi-Fi / Bluetooth / USB) → Bluetooth from the browser → print dialog

let printerWatch = null;
function watchForPrinter() {
  clearInterval(printerWatch);
  printerWatch = setInterval(() => {
    if (!state.pendingPrint) clearInterval(printerWatch);
    else if (!state.busy) refreshPrinter();
  }, 4000);
}

function printerPaper() {
  const p = state.printer.paper;
  return p?.wmm ? paperFromMm(p.wmm, p.hmm) : undefined;
}

/** The sheet sized for the connected printer (e.g. 100×148 mm on a Canon SELPHY). */
async function sheetForPrinter() {
  const out = await buildOutputs();
  const paper = printerPaper();
  const is4x6 = !paper || (Math.abs(paper.w - 4) < 0.04 && Math.abs(paper.h - 6) < 0.04);
  if (is4x6) return out.sheetJpg;
  const key = `${paper.w}x${paper.h}`;
  if (out.printKey === key) return out.printJpg;
  const card = await createImageBitmap(out.cardJpg);
  const sheet = renderSheet(card, { format: S().format, backdrop: S().backdrop, dpi: PRINT_DPI, paper });
  card.close?.();
  const jpg = await canvasToJpeg(sheet, { dpi: PRINT_DPI, quality: 0.95 });
  releaseCanvas(sheet);
  Object.assign(out, { printKey: key, printJpg: jpg });
  return jpg;
}

async function printCard({ auto = false } = {}) {
  if (!state.shots.some(Boolean) || state.printing) return;
  state.printing = true;
  const buttons = document.querySelectorAll('[data-action="print"]');
  buttons.forEach((b) => (b.disabled = true));
  try {
    const out = await buildOutputs();
    const F = getFormat(S().format);
    const bt = bluetoothPrinter();
    if (state.printer.connected) {
      setStatus(`Sending to ${state.printer.name || 'the printer'}…`);
      setChip('busy', 'Printing…');
      await printViaServer(await sheetForPrinter(), device.copies);
      const what = F.perSheet === 2 ? ` (${device.copies * 2} strips, cut down the middle)` : '';
      setStatus(`Printing ${device.copies} sheet${device.copies > 1 ? 's' : ''} on ${describePaper(state.printer.paper)} paper${what} on ${state.printer.name || 'your printer'}.`, 'ok');
    } else if (bt?.connected) {
      setStatus(`Sending to ${bt.name} over Bluetooth…`);
      const img = await createImageBitmap(out.cardJpg);
      for (let c = 0; c < device.copies; c++) await printBluetooth(img);
      img.close?.();
      setStatus(`Printed on ${bt.name}.`, 'ok');
    } else if (isMobile && canShareFiles(sheetFile(out))) {
      setStatus('Choose Print, then 4×6 photo paper.');
      await shareFile(sheetFile(out));
      setStatus('Sent to the share sheet.');
    } else {
      setStatus(auto ? 'Printing… choose your printer and 4×6 photo paper, borderless, 100% scale.' : 'Opening the print dialog: choose 4×6 photo paper, borderless, 100% scale.');
      await printViaBrowser(out.sheetJpg);
      setStatus('Sent to the print dialog.');
    }
  } catch (err) {
    setStatus(`Couldn't print: ${err.message}`, 'err');
  } finally {
    state.printing = false;
    syncCardActions();
    buttons.forEach((b) => (b.disabled = false));
    refreshPrinter();
  }
}

function setChip(kind, text) {
  const chip = $('printerChip');
  chip.dataset.state = kind;
  chip.querySelector('.chip-label').textContent = text;
  chip.title = text;
}

const TRANSPORT = { wifi: 'Wi-Fi', bluetooth: 'Bluetooth', usb: 'USB', network: 'network' };
let printerChecked = false;

async function refreshPrinter() {
  const p = await getPrinterStatus();
  const wasReady = state.printer.connected && state.printer.ready;
  state.printer = p;
  const via = TRANSPORT[p.transport] ? ` · ${TRANSPORT[p.transport]}` : '';
  const bt = bluetoothPrinter();
  if (p.connected && p.ready) setChip('ready', `${p.name || 'Printer'}${via}`);
  else if (bt?.connected) setChip('ready', `${bt.name} · Bluetooth`);
  else if (!p.server) setChip('idle', 'Printer');
  else if (p.connected) setChip('error', `${p.name || 'Printer'} · ${p.reasons?.[0] || p.state}`);
  else setChip('idle', p.uri ? 'Printer offline' : 'Finding printer…');

  if (p.connected && p.ready && state.pendingPrint && device.autoPrint && state.shots.some(Boolean) && !state.printing) {
    state.pendingPrint = false;
    toast(`Found ${p.name || 'a printer'}${via}. Printing your card.`);
    printCard();
  } else if (p.connected && p.ready && !wasReady && p.name && printerChecked && state.view === 'studio') {
    toast(`Printer connected: ${p.name}${via}`);
  }
  printerChecked = true;
  return p;
}

function describePaper(p) {
  if (!p?.wmm) return '4×6 in';
  if (Math.abs(p.wmm - 101.6) < 1 && Math.abs(p.hmm - 152.4) < 1) return '4×6 in';
  return `${p.wmm}×${p.hmm} mm`;
}

/** A recognisable test sheet: colour bars, numbers and the date. */
async function testSheet() {
  const shots = ['#e5533c', '#f2b632', '#3aa676', '#3d7bd9'].map((colour, i) => {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 860;
    const g = c.getContext('2d');
    g.fillStyle = colour;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(0, c.height * 0.62, c.width, c.height * 0.38);
    g.fillStyle = '#111';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 300px Inter, Arial, sans-serif';
    g.fillText(String(i + 1), c.width / 2, c.height * 0.32);
    g.font = '600 100px Inter, Arial, sans-serif';
    g.fillText(i === 0 ? 'Test print ✓' : ['Colour', 'Edges', 'Cut ↕'][i - 1], c.width / 2, c.height * 0.81);
    return c;
  });
  await loadFonts();
  const strip = renderCard(shots, { format: 'classic', look: getLook('natural'), backdrop: 'white', caption: 'Selfie Studio test', captionFont: 'modern', stamp: formatStamp(new Date()), dpi: 300, placeholder: false });
  shots.forEach(releaseCanvas);
  const sheet = renderSheet(strip, { backdrop: 'white', dpi: PRINT_DPI, paper: printerPaper() });
  releaseCanvas(strip);
  const jpg = await canvasToJpeg(sheet, { dpi: PRINT_DPI, quality: 0.92 });
  releaseCanvas(sheet);
  return jpg;
}

async function runTestPrint() {
  const btn = $('testPrint');
  btn.disabled = true;
  $('printerDetail').textContent = 'Checking the printer…';
  try {
    const bt = bluetoothPrinter();
    const p = await refreshPrinter();
    if (!p.connected && bt?.connected) {
      const img = await createImageBitmap(await testSheet());
      await printBluetooth(img);
      img.close?.();
      $('printerDetail').textContent = `✓ Test print sent to ${bt.name}.`;
      return;
    }
    if (!p.connected) throw new Error(p.message || 'No printer connected');
    if (!p.ready) throw new Error(`${p.name} isn't ready: ${p.reasons?.join(', ') || p.state}`);
    $('printerDetail').textContent = `Sending a test print to ${p.name}…`;
    const res = await printViaServer(await testSheet(), 1, { test: true });
    $('printerDetail').textContent = `✓ Test print sent to ${p.name}${res.jobId ? ` (job ${res.jobId})` : ''}. It should come out in about a minute.`;
  } catch (err) {
    $('printerDetail').textContent = `✗ Test print failed: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

async function checkTypedPrinter() {
  const uri = $('printerUri').value.trim();
  if (!uri) return;
  $('printerDetail').textContent = `Checking ${uri}…`;
  const r = await checkPrinter(uri).catch((err) => ({ ok: false, message: err.message }));
  $('printerDetail').textContent = r.ok
    ? `✓ Found ${r.model || r.name || 'a printer'}: ${r.ready ? 'ready' : r.reasons?.join(', ') || r.state}${r.paper ? ` · paper ${describePaper(r.paper)}` : ''}. Press “Use this printer”.`
    : `✗ Couldn't reach ${uri}: ${r.message}`;
}

function syncBluetoothUi() {
  const bt = bluetoothPrinter();
  $('btSection').hidden = !bluetoothSupported();
  $('btWidth').value = String(device.btWidth);
  $('btStatus').textContent = bt?.connected ? `✓ Connected to ${bt.name}. Cards print here automatically.` : '';
  $('btConnect').lastChild.textContent = bt?.connected ? 'Connect a different printer' : 'Connect Bluetooth printer';
}

async function connectBt() {
  try {
    $('btStatus').textContent = 'Choose your printer in the list…';
    const p = await connectBluetooth({ width: device.btWidth });
    toast(`Bluetooth printer connected: ${p.name}`);
  } catch (err) {
    $('btStatus').textContent = err.name === 'NotFoundError' ? '' : `✗ ${err.message}`;
  }
  syncBluetoothUi();
  refreshPrinter();
}

async function openPrinterDialog() {
  const dlg = $('printerDialog');
  const p = await refreshPrinter();
  const bt = bluetoothPrinter();
  const via = TRANSPORT[p.transport] ? ` over ${TRANSPORT[p.transport]}` : '';
  $('printerDetail').textContent = p.connected
    ? `Connected${via}: ${p.model || p.name} (${p.ready ? 'ready' : p.reasons?.join(', ') || p.state}) · paper ${describePaper(p.paper)}${p.source === 'auto' ? ' · found automatically' : ''}`
    : bt?.connected
      ? `Connected over Bluetooth: ${bt.name}.`
      : p.server
        ? p.message || 'Looking for printers…'
        : 'No printer connected yet. Connect a Bluetooth printer below, or install the desktop app for Wi-Fi printers. Print always works through your browser’s print dialog.';
  $('testPrint').disabled = !((p.connected && p.ready) || bt?.connected);
  $('getApp').hidden = !!p.server;
  $('netSection').hidden = !p.server;
  $('printerUri').value = p.source === 'manual' ? p.uri : '';
  $('borderless').checked = p.borderless !== false;
  syncBluetoothUi();
  openDialog(dlg);
  if (p.server) scan(false);
}

async function scan(refresh) {
  const list = $('printerList');
  list.innerHTML = '<li class="muted">Searching the network…</li>';
  try {
    const printers = await listPrinters(refresh);
    list.innerHTML = '';
    if (!printers.length) list.innerHTML = '<li class="muted">No printers answered. Make sure the printer is on and on the same Wi-Fi.</li>';
    for (const pr of printers) {
      const b = el('button', { type: 'button', 'aria-pressed': String(pr.uri === state.printer.uri), onclick: () => ($('printerUri').value = pr.uri) }, el('span', { text: pr.name }), el('small', { text: pr.uri }));
      list.append(el('li', {}, b));
    }
  } catch (err) {
    list.innerHTML = '';
    list.append(el('li', { class: 'muted', text: err.message }));
  }
}

async function savePrinter(uri) {
  try {
    await configurePrinter({ uri, borderless: $('borderless').checked });
    await openPrinterDialog();
  } catch (err) {
    $('printerDetail').textContent = err.message;
  }
}

// ---------------------------------------------------------------------------
// Template previews (studio panel and home page)

const thumbUrls = new Map(); // `${id}:${height}` → object URL
const thumbQueue = [];
let thumbBusy = false;

function templatePreview(t, img, height = 260) {
  const key = `${t.id}:${height}`;
  if (thumbUrls.has(key)) {
    img.src = thumbUrls.get(key);
    img.closest('.is-loading')?.classList.remove('is-loading');
    return;
  }
  thumbQueue.push([t, img, height]);
  if (!thumbBusy) drainThumbs();
}

async function drainThumbs() {
  thumbBusy = true;
  await loadFonts();
  while (thumbQueue.length) {
    const [t, img, height] = thumbQueue.shift();
    const key = `${t.id}:${height}`;
    if (!thumbUrls.has(key)) {
      const F = getFormat(t.style.format);
      const dpi = Math.round(height / F.size.h);
      const style = booth.styleFromTemplate(t.id);
      const when = new Date(2026, 5, 6, 16, 20);
      const px = Math.max(360, Math.round(dpi * 2.2));
      const card = renderCard(sampleShots(F.shots, TEMPLATES.indexOf(t) % 6, px, Math.round(px * 0.75)), {
        ...style,
        look: getLook(style.look),
        caption: t.ideas[0] || '',
        stampText: style.postage ? 'Selfie' : '',
        stampValues: style.postage ? ['25'] : [],
        stamp: formatStamp(when),
        date: when,
        dpi,
      });
      const blob = await canvasToJpeg(card, { quality: 0.86 });
      releaseCanvas(card);
      thumbUrls.set(key, URL.createObjectURL(blob));
    }
    img.src = thumbUrls.get(key);
    img.closest('.is-loading')?.classList.remove('is-loading');
    await new Promise((r) => requestAnimationFrame(r));
  }
  thumbBusy = false;
}

function templateMatches(t) {
  if (state.templateGroup !== 'all' && t.group !== state.templateGroup) return false;
  const q = state.templateQuery.trim().toLowerCase();
  if (!q) return true;
  const group = TEMPLATE_GROUPS.find((g) => g.id === t.group)?.label || '';
  return [t.name, group, getFormat(t.style.format).name, getLook(t.style.look).name, ...t.ideas].join(' ').toLowerCase().includes(q);
}

function buildTemplateGroups() {
  const groups = $('templateGroups');
  const select = $('templateGroupSelect');
  groups.innerHTML = '';
  select.innerHTML = '';
  for (const g of TEMPLATE_GROUPS) {
    const n = g.id === 'all' ? TEMPLATES.length : TEMPLATES.filter((t) => t.group === g.id).length;
    select.append(new Option(`${g.id === 'all' ? 'All templates' : g.label} (${n})`, g.id, false, state.templateGroup === g.id));
    groups.append(
      el(
        'button',
        {
          type: 'button',
          role: 'tab',
          'aria-selected': String(state.templateGroup === g.id),
          onclick: () => {
            state.templateGroup = g.id;
            buildTemplateGroups();
            buildTemplateGrid();
          },
        },
        g.label,
        el('small', { text: String(n) }),
      ),
    );
  }
}

let templateIo = null;
function buildTemplateGrid() {
  const grid = $('templateGrid');
  grid.innerHTML = '';
  templateIo?.disconnect();
  templateIo =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (!e.isIntersecting) continue;
              templateIo.unobserve(e.target);
              templatePreview(getTemplate(e.target.dataset.template), e.target.querySelector('img'));
            }
          },
          { rootMargin: '200px' },
        )
      : null;
  const list = TEMPLATES.filter(templateMatches);
  const active = booth.matchesTemplate() ? booth.template : null;
  if (!list.length) grid.append(el('p', { class: 'empty', text: 'No templates match. Try another word.' }));
  for (const t of list) {
    const F = getFormat(t.style.format);
    const card = el(
      'button',
      { type: 'button', class: 'template-card is-loading', role: 'option', 'aria-selected': String(t.id === active), dataset: { template: t.id, kind: cardKind(F) }, onclick: () => pickTemplate(t.id) },
      el('span', { class: 'template-thumb' }, el('img', { alt: '' })),
      el('span', { class: 'template-name', text: t.name }),
      el('span', { class: 'template-meta', text: `${F.name} · ${getLook(t.style.look).name}` }),
    );
    grid.append(card);
    if (templateIo) templateIo.observe(card);
    else templatePreview(t, card.querySelector('img'));
  }
}

function pickTemplate(id) {
  selectSticker(-1);
  booth.applyTemplate(id);
  toast(`${getTemplate(id).name} applied. Add a caption under Layout if you like.`, 3000);
}

function syncTemplateSelection() {
  const active = booth.matchesTemplate() ? booth.template : null;
  for (const c of document.querySelectorAll('#templateGrid .template-card')) c.setAttribute('aria-selected', String(c.dataset.template === active));
}

// ---------------------------------------------------------------------------
// Panel: layout (format, paper, caption, finish)

function buildFormatPicker() {
  const wrap = $('formatPicker');
  wrap.innerHTML = '';
  for (const F of FORMAT_LIST) {
    const c = document.createElement('canvas');
    const L = cardLayout(F, 9);
    const k = 2;
    c.width = L.W * k;
    c.height = L.H * k;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#2a2a2e';
    for (const f of L.frames) g.fillRect(f.x * k, f.y * k, f.w * k, f.h * k);
    wrap.append(
      el(
        'button',
        { type: 'button', class: 'format-btn', role: 'radio', dataset: { format: F.id }, title: `${F.name} · ${F.note}`, onclick: () => booth.updateStyle({ format: F.id }) },
        el('span', { class: 'format-icon' }, c),
        el('span', { class: 'format-name', text: F.name }),
        el('span', { class: 'format-note', text: F.note }),
      ),
    );
  }
}

function buildSwatches() {
  const container = $('backdrops');
  container.innerHTML = '';
  for (const bd of Object.values(BACKDROPS)) {
    container.append(el('button', { type: 'button', class: 'swatch', role: 'radio', 'aria-checked': String(bd.id === S().backdrop), title: bd.label, 'aria-label': bd.label, onclick: () => booth.updateStyle({ backdrop: bd.id }) }, el('i', { style: `background:${bd.paper}` })));
  }
}

function buildFontPicker() {
  const container = $('captionFonts');
  container.innerHTML = '';
  for (const [id, f] of Object.entries(CAPTION_FONTS)) {
    container.append(
      el(
        'button',
        { type: 'button', role: 'radio', 'aria-checked': String(id === S().captionFont), title: f.label, onclick: () => booth.updateStyle({ captionFont: id }) },
        el('span', { class: 'font-sample', style: `font-family:${f.family};font-weight:${f.weight.replace('italic ', '')};font-style:${f.weight.includes('italic') ? 'italic' : 'normal'}`, text: f.upper ? 'AB' : 'Ab' }),
        el('span', { class: 'font-name', text: f.label }),
      ),
    );
  }
}

const GENERIC_IDEAS = ['Best day ever', 'Us', 'Good times', 'Est. 2026'];
function buildCaptionIdeas() {
  const t = getTemplate(booth.template);
  const ideas = (t?.ideas?.length ? t.ideas : GENERIC_IDEAS).slice(0, 4);
  const wrap = $('captionIdeas');
  wrap.innerHTML = '';
  for (const idea of ideas) {
    wrap.append(
      el('button', {
        type: 'button',
        class: 'idea',
        text: idea,
        onclick: () => {
          $('caption').value = idea;
          booth.updateText({ caption: idea });
        },
      }),
    );
  }
}

function syncLayoutPanel() {
  const s = S();
  for (const b of document.querySelectorAll('[data-format]')) b.setAttribute('aria-checked', String(b.dataset.format === s.format));
  buildSwatches();
  buildFontPicker();
  $('tilt').checked = s.tilt;
  $('postage').checked = s.postage;
  $('stampOptions').hidden = !s.postage;
  for (const b of document.querySelectorAll('#stampOptions [data-shape]')) b.setAttribute('aria-checked', String(b.dataset.shape === s.stampShape));
}

function syncTextFields() {
  for (const id of ['caption', 'stampText', 'stampValues']) if (document.activeElement !== $(id)) $(id).value = X()[id];
  buildCaptionIdeas();
}

// ---------------------------------------------------------------------------
// Panel: frames

function buildFramePicker() {
  const wrap = $('framePicker');
  wrap.innerHTML = '';
  const a = slotAspect();
  const w = 200;
  const h = Math.round(w / a);
  const base = sampleShots(1, 0, w, h)[0];
  const bd = getBackdrop(S().backdrop);
  const make = (id, name) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    if (id) drawFrame(g, id, { x: 0, y: 0, w, h }, { paper: bd.paper, ink: bd.ink, date: new Date(2026, 5, 6) });
    return el('button', { type: 'button', class: 'frame-btn', role: 'radio', title: name, 'aria-checked': String((S().frame || null) === (id || null)), dataset: { frame: id || '' }, onclick: () => booth.updateStyle({ frame: id || null }) }, c, el('span', { text: name }));
  };
  wrap.append(el('div', { class: 'rail-group' }, el('h3', { class: 'field-label', text: 'Plain' }), el('div', { class: 'frame-grid' }, make(null, 'None'))));
  for (const g of FRAME_GROUPS) {
    wrap.append(el('div', { class: 'rail-group' }, el('h3', { class: 'field-label', text: g.label }), el('div', { class: 'frame-grid' }, ...FRAMES.filter((f) => f.group === g.id).map((f) => make(f.id, f.name)))));
  }
}

function syncFrames() {
  for (const b of document.querySelectorAll('[data-frame]')) b.setAttribute('aria-checked', String((b.dataset.frame || null) === (S().frame || null)));
}

// ---------------------------------------------------------------------------
// Panel: looks

const thumbs = new Map();
function buildLookPicker() {
  const tabs = $('lookTabs');
  tabs.innerHTML = '';
  for (const g of GROUPS) {
    tabs.append(
      el('button', {
        type: 'button',
        role: 'tab',
        text: g.id === 'snapseed' ? 'Snapseed' : g.label,
        title: g.label,
        'aria-selected': String(g.id === state.lookGroup),
        onclick: () => {
          state.lookGroup = g.id;
          buildLookPicker();
        },
      }),
    );
  }
  const list = $('looks');
  list.innerHTML = '';
  thumbs.clear();
  const a = slotAspect();
  for (const look of LOOKS.filter((l) => l.group === state.lookGroup)) {
    const c = document.createElement('canvas');
    c.width = 168;
    c.height = Math.round(168 / a);
    const b = el('button', { type: 'button', class: 'look', role: 'option', 'aria-selected': String(look.id === S().look), dataset: { look: look.id }, onclick: () => booth.updateStyle({ look: look.id }) }, c, el('span', { text: look.name }));
    list.append(b);
    thumbs.set(look.id, c);
  }
  updateThumbs();
}

function updateThumbs() {
  const live = state.video.readyState >= 2;
  const first = thumbs.values().next().value;
  if (!first) return;
  const sample = live ? null : sampleShots(1, 2, first.width * 2, first.height * 2)[0];
  for (const [id, c] of thumbs) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (live) drawVideo(ctx, c.width, c.height);
    else ctx.drawImage(sample, 0, 0, c.width, c.height);
    applyLook(ctx, c.width, c.height, getLook(id), { seed: 3 });
  }
}
setInterval(() => state.view === 'studio' && device.tab === 'look' && state.video.readyState >= 2 && updateThumbs(), 1500);

function syncLooks() {
  const group = getLook(S().look).group;
  if (group !== state.lookGroup && !$('looks').querySelector(`[data-look="${S().look}"]`)) {
    state.lookGroup = group;
    buildLookPicker();
  }
  for (const b of $('looks').children) b.setAttribute('aria-selected', String(b.dataset.look === S().look));
}

// ---------------------------------------------------------------------------
// Panel: stickers (tap to add; drag on the preview)

function buildStickerShelves() {
  const wrap = $('stickerShelves');
  wrap.innerHTML = '';
  const px = Math.round(72 * Math.min(3, window.devicePixelRatio || 1));
  for (const g of STICKER_GROUPS) {
    const grid = el('div', { class: 'sticker-grid', role: 'group', 'aria-label': g.label });
    for (const id of g.ids) {
      const s = getSticker(id);
      const b = el('button', {
        type: 'button',
        class: 'sticker-btn',
        title: `Add ${s.name}`,
        'aria-label': `Add ${s.name}`,
        dataset: { sticker: s.id },
        onclick: () => addSticker(s.id),
      });
      b.append(stickerIcon(s.id, px));
      grid.append(b);
    }
    wrap.append(el('div', { class: 'rail-group' }, el('h3', { class: 'field-label', text: g.label }), grid));
  }
  syncStickers();
}

function addSticker(id) {
  const list = S().stickers;
  if (list.length >= MAX_STICKERS) return toast(`Up to ${MAX_STICKERS} stickers. Remove one first.`);
  list.push(nextPlacement(list, id, slotAspect()));
  selectSticker(list.length - 1);
  stickersChanged({ persist: true });
}

function syncStickers() {
  const counts = {};
  for (const p of S().stickers) counts[p.id] = (counts[p.id] || 0) + 1;
  for (const b of document.querySelectorAll('[data-sticker]')) {
    b.setAttribute('aria-pressed', String(!!counts[b.dataset.sticker]));
    b.dataset.count = counts[b.dataset.sticker] > 1 ? counts[b.dataset.sticker] : '';
  }
  const n = S().stickers.length;
  $('stickerCount').textContent = n ? `${n} on the photo` : 'No stickers yet';
  $('stickerClear').disabled = !n;
  if (state.selected >= n) selectSticker(-1);
}

// ---------------------------------------------------------------------------
// Film roll

let rollUrls = [];
async function renderRoll() {
  const list = $('rollList');
  const sessions = await booth.sessions();
  rollUrls.forEach((u) => URL.revokeObjectURL(u));
  rollUrls = [];
  list.innerHTML = '';
  $('rollCount').textContent = sessions.length ? String(sessions.length) : '';
  $('rollZip').hidden = $('rollClear').hidden = !sessions.length;
  if (!sessions.length) {
    list.append(el('p', { class: 'roll-empty', text: 'Cards you make appear here. They stay on this device.' }));
    return;
  }
  for (const s of sessions) {
    const url = s.thumb ? URL.createObjectURL(s.thumb) : '';
    if (url) rollUrls.push(url);
    const when = new Date(s.takenAt).toLocaleString();
    const item = el(
      'div',
      { class: 'roll-item', role: 'option', 'aria-selected': String(state.session?.id === s.id) },
      el('button', { type: 'button', class: 'roll-open', title: when, 'aria-label': `Open card from ${when}`, onclick: () => openSession(s) }, url ? el('img', { src: url, alt: '' }) : el('span', { text: '…' })),
      el('button', { type: 'button', class: 'roll-del', title: 'Delete this card', 'aria-label': 'Delete this card', onclick: () => deleteSession(s) }, icon('close')),
    );
    list.append(item);
  }
}

async function openSession(s) {
  if (state.busy) return;
  const shots = await Promise.all(s.shots.map((b, i) => decodeBlob(`${s.id}:${i}`, b)));
  state.shots = shots;
  state.session = s;
  state.takenAt = new Date(s.takenAt);
  setDots(shots.length);
  refreshCard();
  renderRoll();
}

async function deleteSession(s) {
  if (!(await ask({ title: 'Delete this card?', body: 'Its photos are removed from this device.', ok: 'Delete', danger: true }))) return;
  await booth.removeSession(s.id);
  if (state.session?.id === s.id) clearShots();
}

async function clearRoll() {
  const n = (await booth.sessions()).length;
  if (!(await ask({ title: 'Clear the film roll?', body: `All ${n} card${n === 1 ? '' : 's'} and their photos are removed from this device. Download them first if you want to keep them.`, ok: 'Clear roll', danger: true }))) return;
  await booth.clearRoll();
  clearShots();
  toast('Film roll cleared.');
}

/** Every card on the roll, rendered at full size in the current style, in one ZIP. */
async function downloadAll() {
  const sessions = await booth.sessions();
  if (!sessions.length) return toast('No cards yet.');
  toast(`Preparing ${sessions.length} card${sessions.length > 1 ? 's' : ''}…`, 60000);
  await loadFonts();
  const files = [];
  for (const [n, sess] of sessions.entries()) {
    const shots = await Promise.all(sess.shots.map((b, i) => decodeBlob(`${sess.id}:${i}`, b)));
    const when = new Date(sess.takenAt);
    const card = renderCard(shots, cardOptions({ stamp: formatStamp(when), date: when, dpi: DOWNLOAD_DPI, placeholder: false }));
    const jpg = await canvasToJpeg(card, { dpi: DOWNLOAD_DPI, quality: 0.93 });
    releaseCanvas(card);
    files.push({ name: `selfie-studio-${String(sessions.length - n).padStart(3, '0')}.jpg`, data: new Uint8Array(await jpg.arrayBuffer()), date: when });
  }
  const zip = buildZip(files.reverse());
  await saveFile(new File([zip], `selfie-studio-cards-${fileStamp(new Date())}.zip`, { type: 'application/zip' }));
  toast(`Downloaded ${files.length} card${files.length > 1 ? 's' : ''}.`);
}

// ---------------------------------------------------------------------------
// Reacting to style changes

let lastFormat = null;
let lastBackdrop = null;
function onStyle() {
  const s = S();
  let framesBuilt = false;
  if (s.format !== lastFormat) {
    lastFormat = s.format;
    setViewfinderShape();
    buildLookPicker();
    buildFramePicker();
    framesBuilt = true;
    buildDots();
  }
  if (s.backdrop !== lastBackdrop) {
    lastBackdrop = s.backdrop;
    if (!framesBuilt) buildFramePicker();
  }
  syncTemplateSelection();
  syncLayoutPanel();
  syncLooks();
  syncFrames();
  syncStickers();
  syncStampGuide();
  buildCaptionIdeas();
  refreshCard();
}

// ---------------------------------------------------------------------------
// Support links

function buildSupport() {
  $('supportMessage').textContent = SUPPORT.message;
  const wrap = $('supportLinks');
  const link = (label, href) => wrap.append(el('a', { class: 'support-link', href, target: '_blank', rel: 'noopener', text: label }));
  if (SUPPORT.patreon) link('Patreon', SUPPORT.patreon);
  if (SUPPORT.kofi) link('Ko-fi', SUPPORT.kofi);
  const mp = SUPPORT.mpesa || {};
  if (mp.url) link('M-Pesa', mp.url);
  else if (mp.number) {
    const label = `M-Pesa · ${mp.number}`;
    const b = el('button', { type: 'button', class: 'support-link', text: label, title: 'Send Money to this number · tap to copy' });
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(mp.number);
        b.textContent = 'Number copied ✓';
      } catch {
        b.textContent = mp.number;
      }
      setTimeout(() => (b.textContent = label), 1800);
    };
    wrap.append(b);
  }
  wrap.hidden = !wrap.children.length;
}

window.addEventListener('error', (e) => toast(`Something went wrong: ${e.message || 'unknown error'}`));
window.addEventListener('unhandledrejection', (e) => toast(`Something went wrong: ${e.reason?.message || e.reason || 'unknown error'}`));

// ---------------------------------------------------------------------------
// Dock tabs, and the FAQ / privacy / support dialogs (opened from #faq etc.)

const phoneLayout = window.matchMedia('(max-width: 760px), (max-height: 500px) and (orientation: landscape)');

function selectTab(name) {
  if (name === 'card' && !phoneLayout.matches) name = 'templates';
  device.tab = name;
  saveDevice();
  document.querySelector('.studio').dataset.tab = name;
  for (const t of document.querySelectorAll('.dock-tabs [data-tab]')) t.setAttribute('aria-selected', String(t.dataset.tab === name));
  for (const p of document.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== name;
  if (name === 'look') updateThumbs();
  if (name === 'card') refreshCard();
}

function setupDockTabs() {
  for (const t of document.querySelectorAll('.dock-tabs [data-tab]')) t.onclick = () => selectTab(t.dataset.tab);
  phoneLayout.addEventListener?.('change', () => selectTab(device.tab));
  selectTab(device.tab);
}

const DOCS = { faq: 'faqDialog', privacy: 'privacyDialog', support: 'supportDialog' };

function openDoc(name, { faq } = {}) {
  const id = DOCS[name];
  if (!id) return;
  for (const other of Object.values(DOCS)) if (other !== id && $(other).open) closeDialog($(other));
  const dlg = $(id);
  if (!dlg.open) openDialog(dlg);
  if (faq) {
    const item = $(`faq-${faq}`);
    if (item) {
      item.open = true;
      item.scrollIntoView({ block: 'start' });
    }
  }
}

function setupDocs() {
  for (const a of document.querySelectorAll('[data-doc]')) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openDoc(a.dataset.doc, { faq: a.dataset.faq });
    });
  }
  for (const a of document.querySelectorAll('[data-support], #supportToggle')) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openDoc('support');
    });
  }
  // faq.html and privacy.html redirect here with a hash.
  const fromHash = () => {
    const name = location.hash.slice(1);
    if (DOCS[name]) {
      openDoc(name);
      history.replaceState(null, '', location.pathname + location.search);
    }
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
}

// ---------------------------------------------------------------------------
// Wire up

async function init() {
  buildSupport();
  lastFormat = S().format;
  lastBackdrop = S().backdrop;

  buildTemplateGroups();
  buildTemplateGrid();
  buildFormatPicker();
  buildFramePicker();
  buildStickerShelves();
  setupDockTabs();
  setupStickerDragging();
  syncLayoutPanel();
  syncTextFields();
  setViewfinderShape();
  state.lookGroup = getLook(S().look).group;
  buildLookPicker();
  buildDots();
  syncStampGuide();
  refreshCard();
  renderRoll();
  watchBooth($('boothSketch'), $('booth'), { sign: $('boothSign'), viewfinder: $('viewfinder'), base: $('boothBase') });

  booth.on('style', onStyle);
  booth.on('text', () => {
    syncStampGuide();
    refreshCard();
  });
  booth.on('sessions', renderRoll);

  setupDocs();
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeDialog(b.closest('dialog'));
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('cancel', (e) => {
      if (dlg.id === 'askDialog') return;
      e.preventDefault();
      closeDialog(dlg);
    });
  }

  // Templates
  $('templateGroupSelect').onchange = () => {
    state.templateGroup = $('templateGroupSelect').value;
    buildTemplateGroups();
    buildTemplateGrid();
  };
  $('templateSearch').addEventListener('input', () => {
    state.templateQuery = $('templateSearch').value;
    if (state.templateQuery && state.templateGroup !== 'all') {
      state.templateGroup = 'all';
      buildTemplateGroups();
    }
    buildTemplateGrid();
  });

  // Layout panel
  for (const id of ['caption', 'stampText', 'stampValues']) $(id).addEventListener('input', () => booth.updateText({ [id]: $(id).value }));
  $('tilt').onchange = () => booth.updateStyle({ tilt: $('tilt').checked });
  $('postage').onchange = () => booth.updateStyle({ postage: $('postage').checked });
  for (const b of document.querySelectorAll('#stampOptions [data-shape]')) b.onclick = () => booth.updateStyle({ stampShape: b.dataset.shape });
  $('stickerClear').onclick = () => {
    selectSticker(-1);
    booth.updateStyle({ stickers: [] });
  };

  // Setup panel (per device)
  const bindDevice = (id, key, after) => {
    const input = $(id);
    if (input.type === 'checkbox') input.checked = device[key];
    else input.value = String(device[key]);
    input.onchange = () => {
      device[key] = input.type === 'checkbox' ? input.checked : input.tagName === 'SELECT' && /^\d+$/.test(input.value) ? Number(input.value) : input.value;
      saveDevice();
      after?.();
    };
  };
  bindDevice('autoPrint', 'autoPrint');
  bindDevice('mirror', 'mirror');
  bindDevice('copies', 'copies');
  bindDevice('countdownSecs', 'countdown', buildDots);
  bindDevice('eyelineMode', 'eyeline', updateEyeline);
  bindDevice('btWidth', 'btWidth', () => {
    const bt = bluetoothPrinter();
    if (bt) bt.width = device.btWidth;
  });
  $('cameraSelect').onchange = () => {
    device.cameraId = $('cameraSelect').value || null;
    // Pro cameras face the guests, so mirroring is usually unwanted.
    if (($('cameraSelect').selectedOptions[0]?.textContent || '').startsWith('★')) {
      device.mirror = false;
      $('mirror').checked = false;
    }
    saveDevice();
    startCamera();
  };
  navigator.mediaDevices?.addEventListener?.('devicechange', () => state.stream && refreshCameraList());

  // Shooting
  $('shutter').onclick = runSession;
  $('retryCamera').onclick = startCamera;
  $('clearShots').onclick = clearShots;
  for (const b of document.querySelectorAll('[data-import]')) b.onclick = () => $('importInput').click();
  $('importInput').onchange = () => {
    importPhotos($('importInput').files);
    $('importInput').value = '';
  };
  $('stripPreview').addEventListener('click', retakeAt);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat && state.view === 'studio' && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement?.tagName)) {
      e.preventDefault();
      runSession();
    }
  });

  // Card actions (side column and result dialog)
  for (const b of document.querySelectorAll('[data-action]')) b.onclick = () => cardAction(b.dataset.action);
  for (const b of document.querySelectorAll('[data-share]')) b.onclick = () => shareVia(b.dataset.share);
  $('resultAgain').onclick = () => {
    closeDialog($('result'));
    runSession();
  };
  $('rollZip').onclick = downloadAll;
  $('rollClear').onclick = clearRoll;

  // Printer
  $('printerChip').onclick = openPrinterDialog;
  $('openPrinter').onclick = openPrinterDialog;
  $('scanPrinters').onclick = () => scan(true);
  $('savePrinter').onclick = () => savePrinter($('printerUri').value.trim());
  $('useAuto').onclick = () => savePrinter(null);
  $('closePrinter').onclick = () => closeDialog($('printerDialog'));
  $('testPrint').onclick = runTestPrint;
  $('checkPrinterBtn').onclick = checkTypedPrinter;
  $('btConnect').onclick = connectBt;
  for (const b of document.querySelectorAll('[data-copy]')) {
    b.onclick = async () => {
      const text = $(b.dataset.copy).textContent;
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = 'Copied ✓';
      } catch {
        getSelection().selectAllChildren($(b.dataset.copy));
        b.textContent = 'Press ⌘C';
      }
      setTimeout(() => (b.textContent = 'Copy'), 2000);
    };
  }

  // Phones and tablets stop the camera when the app is backgrounded; bring it back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || state.busy || state.view !== 'studio') return;
    const track = state.stream?.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') startCamera();
    else state.video.play().catch(() => {});
  });

  refreshPrinter();
  setInterval(() => !state.busy && refreshPrinter(), 15000);
  document.fonts?.ready.then(refreshCard);
  maybeStartCamera();
  requestAnimationFrame(renderLoop);
  const first = (await booth.sessions())[0];
  if (first) openSession(first);
}

init().catch((err) => toast(`Selfie Studio couldn't start: ${err.message}`));
