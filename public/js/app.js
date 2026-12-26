import { GROUPS, LOOKS, getLook, applyLook } from './filters.js';
import {
  BACKDROPS,
  DOWNLOAD_DPI,
  PRINT_DPI,
  FONTS,
  CAPTION_FONTS,
  FORMAT_LIST,
  getFormat,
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
import { listCameras, openCamera, describeCamera, captureStill, isProCamera } from './camera.js';
import { SUPPORT } from './config.js';
import { STICKERS, STICKER_GROUPS, placeStickers, drawStickers, stickerIcon, getSticker } from './stickers.js';
import { FRAMES, loadFrame, drawFrame } from './frames.js';
import { TEMPLATES, TEMPLATE_GROUPS, getTemplate } from './templates.js';
import { sampleShots } from './samples.js';
import { buildZip, readZip } from './zip.js';
import { isMobile, releaseCanvas, canShareFiles, MAX_CAPTURE_EDGE } from './device.js';
import { $, el, icon, toast, ask, saveFile, shareFile, stamp as fileStamp, slug, timeAgo, decodeBlob, openDialog, closeDialog } from './ui.js';
import * as projects from './projects.js';
import { initZine, showZine } from './zine-ui.js';

// ---------------------------------------------------------------------------
// Per-device settings (camera, printer, countdown). Style lives in projects.

const DEVICE_KEY = 'selfiestudio-device';
const device = { autoPrint: true, copies: 1, mirror: true, cameraId: null, eyeline: 'auto', countdown: 3, tab: 'templates' };
try {
  const old = JSON.parse(localStorage.getItem('selfiestudio') || '{}');
  for (const k of ['autoPrint', 'copies', 'mirror', 'cameraId', 'eyeline']) if (old[k] !== undefined) device[k] = old[k];
  Object.assign(device, JSON.parse(localStorage.getItem(DEVICE_KEY) || '{}'));
} catch {
  /* storage unavailable */
}
const saveDevice = () => {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
  } catch {
    /* ignore */
  }
};

const P = () => projects.current;
const S = () => projects.current.style;
const X = () => projects.current.text;

const state = {
  stream: null,
  video: document.createElement('video'),
  shots: [], // drawables for the card being edited
  session: null, // the saved film-roll entry those shots belong to
  busy: false,
  printer: { server: false, connected: false, ready: false },
  out: null, // rendered card + sheet for sharing / printing
  takenAt: null,
  lookGroup: 'colour',
  templateGroup: 'all',
  newTemplateGroup: 'all',
  frameImg: null,
  view: 'home',
  workspace: 'studio',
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
  msg.querySelector('.camera-msg-title').textContent = 'Warming up the camera…';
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
    await refreshCameraList();
    updateThumbs();
  } catch (err) {
    const insecure = err.name === 'InsecureContext' || !window.isSecureContext;
    msg.querySelector('.camera-msg-title').textContent = insecure ? 'Camera needs a secure page' : 'No camera available';
    msg.querySelector('.camera-msg-body').textContent = insecure
      ? 'Open the studio at http://localhost on this computer, or serve it over https. You can still make cards from photos.'
      : err.name === 'NotAllowedError'
        ? 'Camera permission was blocked. Allow it in the address bar, then try again, or use photos from this device.'
        : err.name === 'NotReadableError'
          ? 'Another app is using this camera. Close it, then try again.'
          : 'Plug in or enable a camera, then try again, or use photos from this device.';
    $('retryCamera').hidden = false;
  }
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
  const onStudio = state.view === 'studio' && state.workspace === 'studio';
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
  $('vfWrap').style.setProperty('--aspect', String(a));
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

function renderLoop() {
  if (state.video.readyState >= 2 && state.view === 'studio' && state.workspace === 'studio') {
    if (!previewSized) sizePreview();
    const t0 = performance.now();
    drawVideo(pctx, preview.width, preview.height);
    applyLook(pctx, preview.width, preview.height, getLook(S().look), { seed: 9 });
    if (state.frameImg) drawFrame(pctx, state.frameImg, visibleArea(preview.width, preview.height));
    if (S().stickers.length) {
      const next = state.busy ? Math.min(state.shots.length, projects.shotCount() - 1) : 0;
      drawStickers(pctx, placeStickers(S().stickers, visibleArea(preview.width, preview.height), next));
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
    frameImage: state.frameImg,
    stamp: formatStamp(state.takenAt || new Date()),
    ...overrides,
  };
}

let previewQueued = false;
function refreshCard() {
  state.out = null;
  if (previewQueued) return;
  previewQueued = true;
  requestAnimationFrame(() => {
    previewQueued = false;
    const card = renderCard(state.shots, cardOptions({ dpi: getFormat(S().format).size.w > 2 ? 90 : 150 }));
    const out = $('stripPreview');
    out.width = card.width;
    out.height = card.height;
    out.getContext('2d').drawImage(card, 0, 0);
    releaseCanvas(card);
    $('stripHolder').dataset.kind = getFormat(S().format).size.w > getFormat(S().format).size.h ? 'wide' : getFormat(S().format).perSheet === 2 ? 'strip' : 'card';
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

function fileName(kind) {
  return `${slug(P().name)}-${kind}-${fileStamp(state.out?.at || new Date())}.jpg`;
}
const cardFile = (o) => new File([o.cardJpg], fileName(getFormat(S().format).perSheet === 2 ? 'strip' : 'card'), { type: 'image/jpeg' });
const sheetFile = (o) => new File([o.sheetJpg], fileName('4x6'), { type: 'image/jpeg' });

// Small preview of the card for the film roll and project covers.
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
    await projects.updateSession(session);
  }, 1800);
}

// ---------------------------------------------------------------------------
// Shooting

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function buildDots() {
  const n = projects.shotCount();
  const dots = $('shotDots');
  dots.innerHTML = '';
  for (let i = 0; i < n; i++) dots.append(el('span'));
  setDots(state.shots.filter(Boolean).length);
  $('shootHint').innerHTML = `press <kbd>space</kbd> · ${n === 1 ? 'one photo' : `${n} photos`}, ${device.countdown} seconds apart · tap a photo on the card to retake it`;
  $('shutter').querySelector('.shutter-label').textContent = n === 1 ? 'take a photo' : 'take photos';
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
  if (state.busy || !state.stream) return;
  if (state.workspace !== 'studio') return;
  state.busy = true;
  $('shutter').disabled = true;
  state.shots = [];
  state.session = null;
  state.takenAt = new Date();
  const n = projects.shotCount();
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
    state.session = await projects.addSession({ shots: blobs, takenAt: state.takenAt, thumb: await thumbJpeg() });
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
      await projects.updateSession(state.session);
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

// Photos from the device instead of the camera (also fills zines).
async function importPhotos(files) {
  const list = [...files].filter((f) => f.type.startsWith('image/'));
  if (!list.length) return;
  const n = projects.shotCount();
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
  $('resultProject').textContent = P().name;
  const out = await buildOutputs();
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = URL.createObjectURL(out.cardJpg);
  $('resultImg').src = resultUrl;
  $('result').dataset.kind = $('stripHolder').dataset.kind;
  openDialog($('result'));
  state.pendingPrint = false;
  if (device.autoPrint && state.printer.connected && state.printer.ready) {
    await printCard();
  } else if (device.autoPrint && state.printer.server) {
    state.pendingPrint = true;
    setStatus(
      state.printer.connected
        ? `Printer isn't ready (${(state.printer.reasons || []).join(', ') || state.printer.state}). It will print as soon as it is.`
        : 'Looking for a Wi-Fi or Bluetooth printer… your card will print as soon as one is found.',
    );
    watchForPrinter();
  } else {
    setStatus('Ready to share, save or print.');
  }
}

const SHARE_TEXT = 'Made with Selfie Studio by Storitellah ✨';

async function shareCard() {
  if (!state.shots.some(Boolean)) return;
  const out = await buildOutputs();
  const file = cardFile(out);
  if (canShareFiles(file)) {
    try {
      await navigator.share({ files: [file], title: P().name, text: SHARE_TEXT });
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
      toast("This browser can't copy images. Use “save to this device” instead.");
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
// Printing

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

async function printCard() {
  if (!state.shots.some(Boolean) || state.printing) return;
  state.printing = true;
  const buttons = document.querySelectorAll('[data-action="print"]');
  buttons.forEach((b) => (b.disabled = true));
  try {
    const out = await buildOutputs();
    const F = getFormat(S().format);
    if (state.printer.connected) {
      setStatus(`Sending to ${state.printer.name || 'printer'}…`);
      setChip('busy', 'Printing…');
      await printViaServer(await sheetForPrinter(), device.copies);
      const what = F.perSheet === 2 ? ` (${device.copies * 2} strips, cut down the middle)` : '';
      setStatus(`Printing ${device.copies} sheet${device.copies > 1 ? 's' : ''} on ${describePaper(state.printer.paper)} paper${what} on ${state.printer.name || 'your printer'}.`, 'ok');
    } else if (isMobile && canShareFiles(sheetFile(out))) {
      setStatus('Choose Print, then 4×6 photo paper.');
      await shareFile(sheetFile(out));
      setStatus('Sent to the share sheet.');
    } else {
      setStatus('Opening print dialog: choose 4×6 photo paper, borderless, 100% scale.');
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
  if (!p.server) setChip('idle', 'print');
  else if (p.connected && p.ready) setChip('ready', `${p.name || 'Printer'}${via}`);
  else if (p.connected) setChip('error', `${p.name || 'Printer'} · ${p.reasons?.[0] || p.state}`);
  else setChip('idle', p.uri ? 'printer offline' : 'finding printer…');

  if (p.connected && p.ready && state.pendingPrint && device.autoPrint && state.shots.some(Boolean) && !state.printing) {
    state.pendingPrint = false;
    toast(`Found ${p.name || 'a printer'}${via}. Printing your card!`);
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
  const shots = ['#ff6b5b', '#ffc928', '#4cc38a', '#7fd3ff'].map((colour, i) => {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 860;
    const g = c.getContext('2d');
    g.fillStyle = colour;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(0, c.height * 0.62, c.width, c.height * 0.38);
    g.fillStyle = '#1d1b19';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 300px "Shantell Sans", sans-serif';
    g.fillText(String(i + 1), c.width / 2, c.height * 0.32);
    g.font = '700 110px "Shantell Sans", sans-serif';
    g.fillText(i === 0 ? 'test print ✓' : ['colour', 'edges', 'cut ↕'][i - 1], c.width / 2, c.height * 0.81);
    return c;
  });
  await loadFonts();
  const strip = renderCard(shots, { format: 'classic', look: getLook('natural'), backdrop: 'white', caption: 'Selfie Studio test', stamp: formatStamp(new Date()), dpi: 300, placeholder: false });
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
    const p = await refreshPrinter();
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
    ? `✓ Found ${r.model || r.name || 'a printer'}: ${r.ready ? 'ready' : r.reasons?.join(', ') || r.state}${r.paper ? ` · paper ${describePaper(r.paper)}` : ''}. Press “use this printer”.`
    : `✗ Couldn't reach ${uri}: ${r.message}`;
}

async function openPrinterDialog() {
  const dlg = $('printerDialog');
  const p = await refreshPrinter();
  const via = TRANSPORT[p.transport] ? ` over ${TRANSPORT[p.transport]}` : '';
  $('printerDetail').textContent = !p.server
    ? "This is the website version. Websites can't reach printers on your home Wi-Fi, so install Selfie Studio on your computer (below) to print automatically. From this page, Print uses your device's own print dialog."
    : p.connected
      ? `Connected${via}: ${p.model || p.name} (${p.ready ? 'ready' : p.reasons?.join(', ') || p.state}) · paper ${describePaper(p.paper)}${p.source === 'auto' ? ' · found automatically' : ''}`
      : p.message || 'Not connected.';
  $('testPrint').disabled = !(p.connected && p.ready);
  $('testPrint').hidden = !p.server;
  $('getApp').hidden = !!p.server;
  for (const id of ['printerList', 'scanPrinters', 'printerUri', 'checkPrinterBtn', 'borderless', 'useAuto', 'savePrinter']) {
    const node = $(id).closest('.uri-row') || $(id).closest('label') || $(id);
    node.hidden = !p.server;
  }
  for (const h of dlg.querySelectorAll('h3:not(.get-app h3)')) h.hidden = !p.server;
  dlg.querySelector('.printer-form > .small-print').hidden = !p.server;
  $('printerUri').value = p.source === 'manual' ? p.uri : '';
  $('borderless').checked = p.borderless !== false;
  openDialog(dlg);
  if (p.server) scan(false);
}

async function scan(refresh) {
  const list = $('printerList');
  list.innerHTML = '<li class="muted">Searching the network…</li>';
  try {
    const printers = await listPrinters(refresh);
    list.innerHTML = '';
    if (!printers.length) list.innerHTML = '<li class="muted">No printers answered. Make sure the printer is on the same Wi-Fi.</li>';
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
// Panel: templates

const thumbUrls = new Map(); // template id → object URL
const thumbQueue = [];
let thumbBusy = false;

function templatePreview(t, img) {
  if (thumbUrls.has(t.id)) {
    img.src = thumbUrls.get(t.id);
    return;
  }
  thumbQueue.push([t, img]);
  if (!thumbBusy) drainThumbs();
}

async function drainThumbs() {
  thumbBusy = true;
  await loadFonts();
  while (thumbQueue.length) {
    const [t, img] = thumbQueue.shift();
    if (!thumbUrls.has(t.id)) {
      const F = getFormat(t.style.format);
      const dpi = Math.round(260 / F.size.h);
      const frameImage = t.style.frame ? await loadFrame(t.style.frame) : null;
      const card = renderCard(sampleShots(F.shots, TEMPLATES.indexOf(t) % 6, 360, 270), {
        ...t.style,
        look: getLook(t.style.look),
        frameImage,
        caption: t.ideas[0] || '',
        stampText: t.style.postage ? 'Selfie' : '',
        stampValues: t.style.postage ? ['25'] : [],
        stamp: formatStamp(new Date(2026, 5, 6, 16, 20)),
        dpi,
      });
      const blob = await canvasToJpeg(card, { quality: 0.86 });
      releaseCanvas(card);
      thumbUrls.set(t.id, URL.createObjectURL(blob));
    }
    img.src = thumbUrls.get(t.id);
    await new Promise((r) => requestAnimationFrame(r));
  }
  thumbBusy = false;
}

function buildTemplateGrid(grid, groups, groupKey, onPick, selectedId) {
  groups.innerHTML = '';
  for (const g of TEMPLATE_GROUPS) {
    groups.append(
      el('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(state[groupKey] === g.id),
        text: g.label,
        onclick: () => {
          state[groupKey] = g.id;
          buildTemplateGrid(grid, groups, groupKey, onPick, selectedId);
        },
      }),
    );
  }
  grid.innerHTML = '';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const t = getTemplate(e.target.dataset.template);
      templatePreview(t, e.target.querySelector('img'));
    }
  }, { rootMargin: '200px' }) : null;
  for (const t of TEMPLATES.filter((x) => state[groupKey] === 'all' || x.group === state[groupKey])) {
    const F = getFormat(t.style.format);
    const card = el(
      'button',
      { type: 'button', class: 'template-card', role: 'option', 'aria-selected': String(t.id === selectedId()), dataset: { template: t.id, kind: F.size.w > F.size.h ? 'wide' : F.perSheet === 2 ? 'strip' : 'card' }, onclick: () => onPick(t.id) },
      el('span', { class: 'template-thumb' }, el('img', { alt: '', loading: 'lazy' })),
      el('span', { class: 'template-name', text: t.name }),
      el('span', { class: 'template-meta', text: F.name.toLowerCase() }),
    );
    grid.append(card);
    if (io) io.observe(card);
    else templatePreview(t, card.querySelector('img'));
  }
}

function syncTemplateSelection() {
  const active = projects.matchesTemplate(P()) ? P().template : null;
  for (const c of document.querySelectorAll('#templateGrid .template-card')) c.setAttribute('aria-selected', String(c.dataset.template === active));
}

function buildTemplatesPanel() {
  $('templateCount').textContent = `${TEMPLATES.length} ready to go`;
  buildTemplateGrid($('templateGrid'), $('templateGroups'), 'templateGroup', (id) => {
    projects.applyTemplate(id);
    toast(`Template: ${getTemplate(id).name}. Captions are up to you; try an idea under style.`, 3500);
  }, () => (projects.matchesTemplate(P()) ? P().template : null));
}

// ---------------------------------------------------------------------------
// Panel: style (layout, paper, caption, frame, tilt, stamps)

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
    g.fillStyle = '#1d1b19';
    for (const f of L.frames) g.fillRect(f.x * k, f.y * k, f.w * k, f.h * k);
    wrap.append(
      el(
        'button',
        { type: 'button', class: 'format-btn', role: 'radio', dataset: { format: F.id }, title: `${F.name} · ${F.note}`, onclick: () => projects.updateStyle({ format: F.id }) },
        el('span', { class: 'format-icon' }, c),
        el('span', { class: 'format-name', text: F.name }),
        el('span', { class: 'format-note', text: F.note }),
      ),
    );
  }
}

function buildSwatches(container, current, onPick) {
  container.innerHTML = '';
  for (const bd of Object.values(BACKDROPS)) {
    const b = el('button', { type: 'button', class: 'swatch', role: 'radio', 'aria-checked': String(bd.id === current), title: bd.label, 'aria-label': bd.label, onclick: () => onPick(bd.id) }, el('i', { style: `background:${bd.paper}` }), el('span', { text: bd.label }));
    container.append(b);
  }
}

function buildFontPicker(container, current, onPick) {
  container.innerHTML = '';
  for (const [id, f] of Object.entries(CAPTION_FONTS)) {
    container.append(el('button', { type: 'button', role: 'radio', 'aria-checked': String(id === current), title: f.label, style: `font-family:${f.family};font-weight:${f.weight.replace('italic ', '')};font-style:${f.weight.includes('italic') ? 'italic' : 'normal'}`, text: f.upper ? 'AA' : 'Aa', onclick: () => onPick(id) }));
  }
}

const GENERIC_IDEAS = ['Best day ever', 'Us', 'Say cheese!', 'Good times'];
function buildCaptionIdeas() {
  const t = getTemplate(P().template);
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
          projects.updateText({ caption: idea });
        },
      }),
    );
  }
}

function buildFramePicker() {
  const wrap = $('framePicker');
  wrap.innerHTML = '';
  for (const f of [{ id: '', name: 'No frame' }, ...FRAMES]) {
    const b = el('button', { type: 'button', class: 'frame-btn', role: 'radio', title: f.name, 'aria-label': f.name, dataset: { frame: f.id }, onclick: () => projects.updateStyle({ frame: f.id || null }) });
    b.append(f.src ? el('img', { src: f.src, alt: '' }) : document.createTextNode('none'));
    wrap.append(b);
  }
}

async function syncFrame() {
  const id = S().frame;
  state.frameImg = await loadFrame(id);
  for (const b of document.querySelectorAll('[data-frame]')) b.setAttribute('aria-checked', String((b.dataset.frame || null) === (id || null)));
  refreshCard();
}

function syncStylePanel() {
  const s = S();
  for (const b of document.querySelectorAll('[data-format]')) b.setAttribute('aria-checked', String(b.dataset.format === s.format));
  buildSwatches($('backdrops'), s.backdrop, (id) => projects.updateStyle({ backdrop: id }));
  buildFontPicker($('captionFonts'), s.captionFont, (id) => projects.updateStyle({ captionFont: id }));
  $('tilt').checked = s.tilt;
  $('postage').checked = s.postage;
  $('stampOptions').hidden = !s.postage;
  for (const b of document.querySelectorAll('#stampOptions [data-shape]')) b.setAttribute('aria-checked', String(b.dataset.shape === s.stampShape));
  document.documentElement.dataset.backdrop = s.backdrop;
}

function syncTextFields() {
  for (const id of ['caption', 'stampText', 'stampValues']) if (document.activeElement !== $(id)) $(id).value = X()[id];
  buildCaptionIdeas();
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
        text: g.label,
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
    const b = el('button', { type: 'button', class: 'look', role: 'option', 'aria-selected': String(look.id === S().look), dataset: { look: look.id }, onclick: () => projects.updateStyle({ look: look.id }) }, c, el('span', { text: look.name }));
    list.append(b);
    thumbs.set(look.id, c);
  }
  updateThumbs();
}

function updateThumbs() {
  const live = state.video.readyState >= 2;
  const sample = live ? null : sampleShots(1, 2, 336, Math.round(336 / slotAspect()))[0];
  for (const [id, c] of thumbs) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (live) drawVideo(ctx, c.width, c.height);
    else ctx.drawImage(sample, 0, 0, c.width, c.height);
    applyLook(ctx, c.width, c.height, getLook(id), { seed: 3 });
  }
}
setInterval(() => state.view === 'studio' && device.tab === 'look' && updateThumbs(), 1500);

function syncLooks() {
  for (const b of $('looks').children) b.setAttribute('aria-selected', String(b.dataset.look === S().look));
}

// ---------------------------------------------------------------------------
// Panel: stickers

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
        title: s.name,
        'aria-label': s.name,
        dataset: { sticker: s.id },
        onclick: () => {
          const on = S().stickers.includes(s.id);
          b.classList.remove('pop');
          void b.offsetWidth;
          if (!on) b.classList.add('pop');
          projects.updateStyle({ stickers: on ? S().stickers.filter((x) => x !== s.id) : [...S().stickers, s.id] });
        },
      });
      b.append(stickerIcon(s.id, px));
      grid.append(b);
    }
    wrap.append(el('p', { class: 'field-label', text: g.label.toLowerCase() }), grid);
  }
  syncStickers();
}

function syncStickers() {
  for (const b of document.querySelectorAll('[data-sticker]')) b.setAttribute('aria-pressed', String(S().stickers.includes(b.dataset.sticker)));
}

// ---------------------------------------------------------------------------
// Film roll

let rollUrls = [];
async function renderRoll() {
  const list = $('rollList');
  const sessions = await projects.sessions();
  rollUrls.forEach((u) => URL.revokeObjectURL(u));
  rollUrls = [];
  list.innerHTML = '';
  $('rollCount').textContent = sessions.length ? `${sessions.length} card${sessions.length > 1 ? 's' : ''}` : '';
  $('rollZip').hidden = !sessions.length;
  if (!sessions.length) {
    list.append(el('p', { class: 'roll-empty', text: 'Cards you make in this project collect here.' }));
    return;
  }
  for (const s of sessions) {
    const url = s.thumb ? URL.createObjectURL(s.thumb) : '';
    if (url) rollUrls.push(url);
    const item = el(
      'div',
      { class: 'roll-item', role: 'option', 'aria-selected': String(state.session?.id === s.id) },
      el('button', { type: 'button', class: 'roll-open', title: new Date(s.takenAt).toLocaleString(), 'aria-label': `Open card from ${new Date(s.takenAt).toLocaleString()}`, onclick: () => openSession(s) }, url ? el('img', { src: url, alt: '' }) : el('span', { text: '…' })),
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
  if (!(await ask({ title: 'Delete this card?', body: 'Its photos are removed from this project and its zine.', ok: 'delete', danger: true }))) return;
  await projects.removeSession(s.id);
  if (state.session?.id === s.id) clearShots();
}

/** Every card in a project, rendered at full size, in one ZIP. */
async function downloadAll(project = P()) {
  const sessions = await projects.sessions(project.id);
  if (!sessions.length) return toast('No cards in this project yet.');
  toast(`Preparing ${sessions.length} card${sessions.length > 1 ? 's' : ''}…`, 60000);
  await loadFonts();
  const s = project.style;
  const frameImage = s.frame ? await loadFrame(s.frame) : null;
  const files = [];
  for (const [n, sess] of sessions.entries()) {
    const shots = await Promise.all(sess.shots.map((b, i) => decodeBlob(`${sess.id}:${i}`, b)));
    const card = renderCard(shots, {
      ...s,
      look: getLook(s.look),
      caption: project.text.caption,
      stampText: project.text.stampText,
      stampValues: parseStampValues(project.text.stampValues),
      frameImage,
      stamp: formatStamp(new Date(sess.takenAt)),
      dpi: DOWNLOAD_DPI,
      placeholder: false,
    });
    const jpg = await canvasToJpeg(card, { dpi: DOWNLOAD_DPI, quality: 0.93 });
    releaseCanvas(card);
    files.push({ name: `${slug(project.name)}-${String(sessions.length - n).padStart(3, '0')}.jpg`, data: new Uint8Array(await jpg.arrayBuffer()), date: new Date(sess.takenAt) });
  }
  const zip = buildZip(files.reverse());
  await saveFile(new File([zip], `${slug(project.name)}-cards.zip`, { type: 'application/zip' }));
  toast(`Downloaded ${files.length} card${files.length > 1 ? 's' : ''}.`);
}

// ---------------------------------------------------------------------------
// Projects: tabs, library, new project, backup

function renderTabs() {
  const nav = $('projectTabs');
  nav.innerHTML = '';
  const open = projects.openTabs();
  for (const p of open) {
    const active = p.id === P().id;
    const tab = el(
      'div',
      { class: 'ptab', 'aria-current': active ? 'page' : null },
      el('button', {
        type: 'button',
        class: 'ptab-name',
        text: p.name,
        title: active ? `${p.name} · double-click to rename` : p.name,
        onclick: () => projects.switchTo(p.id),
        ondblclick: () => renameProject(p),
      }),
      open.length > 1 ? el('button', { type: 'button', class: 'ptab-close', 'aria-label': `Close ${p.name}`, title: 'Close tab (the project stays saved)', onclick: () => projects.closeTab(p.id) }, icon('close')) : null,
    );
    nav.append(tab);
  }
  nav.append(el('button', { type: 'button', class: 'ptab-add', 'aria-label': 'New project', title: 'New project', text: '+', onclick: openNewProject }));
  nav.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

async function renameProject(p) {
  const name = await ask({ title: 'Rename project', input: p.name, ok: 'rename' });
  if (name) await projects.rename(p.id, name);
}

let libraryUrls = [];
async function renderLibrary() {
  const grid = $('projectGrid');
  const all = await projects.listAll();
  libraryUrls.forEach((u) => URL.revokeObjectURL(u));
  libraryUrls = [];
  grid.innerHTML = '';
  const openIds = new Set(projects.openTabs().map((p) => p.id));
  for (const p of all) {
    const url = p.cover ? URL.createObjectURL(p.cover) : null;
    if (url) libraryUrls.push(url);
    const tpl = getTemplate(p.template);
    const cover = el('span', { class: 'project-cover' });
    if (url) cover.append(el('img', { src: url, alt: '' }));
    else if (tpl) {
      const img = el('img', { alt: '' });
      templatePreview(tpl, img);
      cover.append(img);
    } else cover.append(el('span', { class: 'project-empty', text: 'no cards yet' }));
    const actions = el(
      'div',
      { class: 'project-actions' },
      el('button', { type: 'button', class: 'btn btn-small', text: openIds.has(p.id) ? (p.id === P().id ? 'current' : 'switch') : 'open', disabled: p.id === P().id, onclick: () => openProject(p.id) }),
      el('button', { type: 'button', class: 'mini', title: 'Rename', text: 'rename', onclick: () => renameProject(p) }),
      el('button', { type: 'button', class: 'mini', title: 'Duplicate', text: 'duplicate', onclick: async () => { await projects.duplicate(p.id); toast('Project duplicated.'); } }),
      el('button', { type: 'button', class: 'mini', title: 'Download every card as a ZIP', text: 'cards ZIP', onclick: () => downloadAll(p.id === P().id ? P() : { ...p, text: { caption: '', stampText: '', stampValues: '', ...p.text } }) }),
      el('button', { type: 'button', class: 'mini', title: 'Back up this project to a file', text: 'back up', onclick: () => backupProject(p.id) }),
      el('button', { type: 'button', class: 'mini danger', title: 'Delete', text: 'delete', onclick: () => deleteProject(p) }),
    );
    grid.append(
      el(
        'article',
        { class: `project-card${p.id === P().id ? ' current' : ''}` },
        cover,
        el('div', { class: 'project-info' }, el('h3', { text: p.name }), el('p', { class: 'muted', text: `${p.count || 0} card${p.count === 1 ? '' : 's'} · ${p.zine ? 'zine · ' : ''}edited ${timeAgo(p.updatedAt)}` })),
        actions,
      ),
    );
  }
}

async function openLibrary() {
  await projects.flush();
  await renderLibrary();
  openDialog($('library'));
}

async function openProject(id) {
  await projects.switchTo(id);
  closeDialog($('library'));
}

async function deleteProject(p) {
  if (!(await ask({ title: `Delete “${p.name}”?`, body: `Its ${p.count || 0} card${p.count === 1 ? '' : 's'} and zine are removed from this browser. Back it up first if you want to keep a copy.`, ok: 'delete project', danger: true }))) return;
  await projects.remove(p.id);
  toast('Project deleted.');
}

async function backupProject(id) {
  toast('Packing the project…', 30000);
  const { project, files } = await projects.exportProject(id);
  const zip = buildZip(files);
  await saveFile(new File([zip], `${slug(project.name)}.selfiestudio.zip`, { type: 'application/zip' }));
  toast('Backup saved. Restore it from “Your projects” on any device.');
}

async function restoreBackup(file) {
  try {
    const files = readZip(new Uint8Array(await file.arrayBuffer()));
    const p = await projects.importProject(files);
    toast(`Restored “${p.name}”.`);
    await openProject(p.id);
  } catch (err) {
    toast(`Couldn't restore that file: ${err.message}`);
  }
}

let newTemplate = null;
function openNewProject() {
  newTemplate = null;
  $('newProjectName').value = '';
  const renderGrid = () =>
    buildTemplateGrid($('newTemplateGrid'), $('newTemplateGroups'), 'newTemplateGroup', (id) => {
      newTemplate = newTemplate === id ? null : id;
      if (!$('newProjectName').value.trim() && newTemplate) $('newProjectName').placeholder = getTemplate(id).name;
      for (const c of $('newTemplateGrid').children) c.setAttribute('aria-selected', String(c.dataset.template === newTemplate));
    }, () => newTemplate);
  renderGrid();
  openDialog($('newProject'));
  setTimeout(() => $('newProjectName').focus(), 30);
}

async function createProjectFromDialog(e) {
  e.preventDefault();
  const name = $('newProjectName').value.trim() || (newTemplate ? getTemplate(newTemplate).name : 'Untitled project');
  closeDialog($('newProject'));
  closeDialog($('library'));
  await projects.create({ name, template: newTemplate || 'photo-booth-1960' });
  showView('studio');
  toast(`Created “${name}”.`);
}

// ---------------------------------------------------------------------------
// Switching project / reacting to style changes

async function onProjectSwitch() {
  state.shots = [];
  state.session = null;
  state.takenAt = null;
  state.out = null;
  await syncAll();
  // Reopen the newest card so returning to a project feels continuous.
  const sessions = await projects.sessions();
  if (sessions[0]) await openSession(sessions[0]);
  else renderRoll();
  if (state.workspace === 'zine') showZine();
}

async function syncAll() {
  renderTabs();
  syncTemplateSelection();
  syncStylePanel();
  syncTextFields();
  syncLooks();
  syncStickers();
  setViewfinderShape();
  buildLookPicker();
  buildDots();
  syncStampGuide();
  await syncFrame();
  refreshCard();
}

let lastFormat = null;
let lastFrame;
function onStyle() {
  const s = S();
  if (s.format !== lastFormat) {
    lastFormat = s.format;
    setViewfinderShape();
    buildLookPicker();
    buildDots();
  }
  syncTemplateSelection();
  syncStylePanel();
  syncLooks();
  syncStickers();
  syncStampGuide();
  buildCaptionIdeas();
  if (s.frame !== lastFrame) {
    lastFrame = s.frame;
    syncFrame();
  } else refreshCard();
}

// ---------------------------------------------------------------------------
// Support links (quiet footer)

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
// Views: overview ↔ booth ↔ zine. The camera only runs in the booth.

function showView(next, { push = true } = {}) {
  const view = next === 'home' ? 'home' : 'studio';
  state.view = view;
  state.workspace = next === 'zine' ? 'zine' : 'studio';
  document.documentElement.dataset.view = view;
  document.documentElement.dataset.workspace = state.workspace;
  const hash = view === 'home' ? '' : `#${state.workspace}`;
  if (push && location.hash !== hash) history.pushState(null, '', hash || location.pathname);
  for (const w of document.querySelectorAll('[data-workspace]')) w.hidden = w.dataset.workspace !== state.workspace;
  for (const b of document.querySelectorAll('.view-switch [data-go]')) b.setAttribute('aria-selected', String(b.dataset.go === state.workspace));
  window.scrollTo(0, 0);
  if (view === 'studio' && state.workspace === 'studio') {
    previewSized = false;
    if (!state.stream) startCamera();
    refreshCard();
  } else if (!state.busy) {
    stopCamera();
    $('shutter').disabled = true;
  }
  if (view === 'studio' && state.workspace === 'zine') showZine();
  updateEyeline();
}

const routeFromHash = () => (location.hash === '#zine' ? 'zine' : location.hash === '#studio' ? 'studio' : 'home');

function setupPanelTabs() {
  const tabs = document.querySelectorAll('.panel-tabs [data-tab]');
  const select = (name) => {
    if (![...tabs].some((t) => t.dataset.tab === name)) name = 'templates';
    device.tab = name;
    saveDevice();
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === name));
    for (const p of document.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== name;
    if (name === 'look') updateThumbs();
  };
  for (const t of tabs) t.onclick = () => select(t.dataset.tab);
  select(device.tab);
}

// ---------------------------------------------------------------------------
// Wire up

async function init() {
  buildSupport();
  const shelf = $('homeStickers');
  if (shelf) for (const id of ['bff', 'heart', 'star']) shelf.append(stickerIcon(id, Math.round(110 * Math.min(3, window.devicePixelRatio || 1))));

  await projects.init();
  lastFormat = S().format;
  lastFrame = S().frame;

  buildTemplatesPanel();
  buildFormatPicker();
  buildFramePicker();
  buildStickerShelves();
  setupPanelTabs();
  await syncAll();
  renderRoll();
  const first = (await projects.sessions())[0];
  if (first) openSession(first);

  projects.on('switch', onProjectSwitch);
  projects.on('style', onStyle);
  projects.on('text', () => {
    syncStampGuide();
    refreshCard();
  });
  projects.on('tabs', renderTabs);
  projects.on('sessions', renderRoll);
  projects.on('library', () => $('library').open && renderLibrary());
  projects.on('error', (err) => toast(`Couldn't save: ${err.message}`));

  initZine({ projects, toast, loadFonts, getLook, renderCard, parseStampValues, formatStamp, loadFrame });

  // Navigation
  for (const a of document.querySelectorAll('[data-go]')) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      showView(a.dataset.go);
    });
  }
  window.addEventListener('popstate', () => showView(routeFromHash(), { push: false }));
  $('supportToggle').onclick = (e) => {
    e.preventDefault();
    openDialog($('supportDialog'));
  };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeDialog(b.closest('dialog'));
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('cancel', (e) => {
      if (dlg.id === 'askDialog') return;
      e.preventDefault();
      closeDialog(dlg);
    });
  }

  // Style panel
  for (const id of ['caption', 'stampText', 'stampValues']) $(id).addEventListener('input', () => projects.updateText({ [id]: $(id).value }));
  $('tilt').onchange = () => projects.updateStyle({ tilt: $('tilt').checked });
  $('postage').onchange = () => projects.updateStyle({ postage: $('postage').checked });
  for (const b of document.querySelectorAll('#stampOptions [data-shape]')) b.onclick = () => projects.updateStyle({ stampShape: b.dataset.shape });
  $('stickerSurprise').onclick = () => projects.updateStyle({ stickers: STICKERS.map((s) => s.id).sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 3)) });
  $('stickerClear').onclick = () => projects.updateStyle({ stickers: [] });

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
    if (e.code === 'Space' && !e.repeat && state.view === 'studio' && state.workspace === 'studio' && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement?.tagName)) {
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
  $('rollZip').onclick = () => downloadAll();

  // Projects
  $('openLibrary').onclick = openLibrary;
  $('libraryNew').onclick = openNewProject;
  $('newProjectForm').onsubmit = createProjectFromDialog;
  $('importProject').onclick = () => $('importProjectInput').click();
  $('importProjectInput').onchange = () => {
    const f = $('importProjectInput').files[0];
    $('importProjectInput').value = '';
    if (f) restoreBackup(f);
  };

  // Printer
  $('printerChip').onclick = openPrinterDialog;
  $('openPrinter').onclick = openPrinterDialog;
  $('scanPrinters').onclick = () => scan(true);
  $('savePrinter').onclick = () => savePrinter($('printerUri').value.trim());
  $('useAuto').onclick = () => savePrinter(null);
  $('closePrinter').onclick = () => closeDialog($('printerDialog'));
  $('testPrint').onclick = runTestPrint;
  $('checkPrinterBtn').onclick = checkTypedPrinter;
  for (const b of document.querySelectorAll('[data-copy]')) {
    b.onclick = async () => {
      const text = $(b.dataset.copy).textContent;
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = 'copied ✓';
      } catch {
        getSelection().selectAllChildren($(b.dataset.copy));
        b.textContent = 'press ⌘C';
      }
      setTimeout(() => (b.textContent = 'copy'), 2000);
    };
  }

  // Phones and tablets stop the camera when the app is backgrounded; bring it back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') projects.flush();
    if (document.visibilityState !== 'visible' || state.busy || state.view !== 'studio' || state.workspace !== 'studio') return;
    const track = state.stream?.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') startCamera();
    else state.video.play().catch(() => {});
  });
  window.addEventListener('pagehide', () => projects.flush());

  refreshPrinter();
  setInterval(() => !state.busy && refreshPrinter(), 15000);
  document.fonts?.ready.then(refreshCard);
  showView(routeFromHash(), { push: false });
  requestAnimationFrame(renderLoop);
}

init().catch((err) => toast(`Selfie Studio couldn't start: ${err.message}`));
