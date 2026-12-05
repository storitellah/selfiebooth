import { GROUPS, LOOKS, getLook, applyLook } from './filters.js';
import { BACKDROPS, DOWNLOAD_DPI, PRINT_DPI, SHOTS, FONTS, stampGeometry, parseStampValues, stripLayout, coverCrop, renderStrip, renderSheet, canvasToJpeg, formatStamp, paperFromMm } from './layout.js';
import { getPrinterStatus, listPrinters, configurePrinter, printViaServer, printViaBrowser, checkPrinter } from './printing.js';
import { listCameras, openCamera, describeCamera, captureStill, isProCamera } from './camera.js';
import { SUPPORT } from './config.js';
import { STICKERS, placeStickers, drawStickers, stickerIcon } from './stickers.js';
import { FRAMES, loadFrame, drawFrame } from './frames.js';
import { isMobile, releaseCanvas, canShareFiles, openDialog, closeDialog } from './device.js';

const $ = (id) => document.getElementById(id);
const COUNTDOWN_SECONDS = 3;
const FRAME_ASPECT = stripLayout().aspect;

// ---------------------------------------------------------------------------
// Settings (remembered per browser; everything works without storage too)

const DEFAULT_SETTINGS = { look: 'natural', backdrop: 'black', tilt: false, postage: false, stampShape: 'portrait', stickers: [], frame: null, autoPrint: true, copies: 1, mirror: true, cameraId: null, eyeline: 'auto' };
const settings = { ...DEFAULT_SETTINGS };
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('selfiestudio') || '{}'));
} catch {
  /* storage unavailable */
}
// Caption and stamp text change with every event, so they are never remembered.
settings.caption = '';
settings.stampText = '';
settings.stampValues = '';
const persist = () => {
  try {
    const { caption, stampText, stampValues, ...keep } = settings;
    localStorage.setItem('selfiestudio', JSON.stringify(keep));
  } catch {
    /* ignore */
  }
};

const state = {
  stream: null,
  video: document.createElement('video'),
  shots: [],
  busy: false,
  printer: { server: false, connected: false, ready: false },
  lastStrip: null,
  takenAt: null,
  activeGroup: getLook(settings.look).group,
};
// iOS Safari only delivers frames from a muted, inline video that is part of
// the page, so keep it attached (but invisible) rather than off-DOM.
for (const attr of ['muted', 'playsinline', 'autoplay']) state.video.setAttribute(attr, '');
state.video.muted = true;
state.video.playsInline = true;
state.video.className = 'camera-feed';
document.body.append(state.video);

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
      state.stream = await openCamera(settings.cameraId);
    } catch (err) {
      // A remembered camera may have been unplugged — fall back to the default.
      if (!settings.cameraId || err.name === 'NotAllowedError') throw err;
      settings.cameraId = null;
      persist();
      state.stream = await openCamera(null);
    }
    state.video.srcObject = state.stream;
    await state.video.play();
    previewSized = false;
    msg.hidden = true;
    $('shutter').disabled = false;
    await refreshCameraList();
  } catch (err) {
    const insecure = err.name === 'InsecureContext' || !window.isSecureContext;
    msg.querySelector('.camera-msg-title').textContent = insecure ? 'Camera needs a secure page' : 'No camera available';
    msg.querySelector('.camera-msg-body').textContent = insecure
      ? 'Open the studio at http://localhost on this computer, or serve it over https.'
      : err.name === 'NotAllowedError'
        ? 'Camera permission was blocked. Allow it in the address bar, then try again.'
        : err.name === 'NotReadableError'
          ? 'Another app is using this camera. Close it, then try again.'
          : 'Plug in or enable a camera, then try again.';
    $('retryCamera').hidden = false;
  }
}

function stopCamera() {
  state.stream?.getTracks().forEach((t) => t.stop());
  state.stream = null;
  state.video.srcObject = null;
}

function activeCameraLabel() {
  return state.stream?.getVideoTracks()[0]?.label || '';
}

async function refreshCameraList() {
  const select = $('cameraSelect');
  const cams = await listCameras().catch(() => []);
  const activeId = state.stream?.getVideoTracks()[0]?.getSettings().deviceId;
  select.innerHTML = '';
  for (const cam of cams) {
    select.append(new Option(`${cam.pro ? '★ ' : ''}${cam.label}`, cam.id, false, cam.id === activeId));
  }
  if (!cams.length) select.append(new Option('No cameras found', ''));
  const info = await describeCamera(state.stream).catch(() => null);
  $('cameraInfo').textContent = info ? `Live ${info.video}${info.photo ? ` · photos up to ${info.photo}` : ''}` : '';
  updateEyeline();
}

// ---------------------------------------------------------------------------
// Eye-contact guide

function eyelineMode() {
  if (settings.eyeline !== 'auto') return settings.eyeline;
  return isProCamera(activeCameraLabel()) ? 'lens' : 'top';
}

function updateEyeline(active = state.busy) {
  const mode = eyelineMode();
  $('eyeline').classList.toggle('show', mode === 'top' && active);
  $('eyeline').classList.toggle('idle', mode === 'top' && !active);
  $('lensCue').hidden = !(mode === 'lens' && active);
}

// ---------------------------------------------------------------------------
// Live preview with the chosen look

const preview = $('preview');
const pctx = preview.getContext('2d', { willReadFrequently: true });
let previewSized = false;
// Phones and tablets get a lighter live preview; it adapts further if frames run slow.
let previewMax = isMobile ? 720 : 960;
let slowFrames = 0;
function sizePreview() {
  previewSized = true;
  const w = Math.min(previewMax, Math.round(preview.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5)) || 720);
  preview.width = w;
  preview.height = Math.round(w / FRAME_ASPECT);
}
preview.style.aspectRatio = String(FRAME_ASPECT);
$('viewfinder').style.aspectRatio = String(FRAME_ASPECT);

function drawVideo(ctx, w, h) {
  const v = state.video;
  const c = coverCrop(v.videoWidth, v.videoHeight, w / h);
  ctx.save();
  if (settings.mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, c.sx, c.sy, c.sw, c.sh, 0, 0, w, h);
  ctx.restore();
}

function renderLoop() {
  if (state.video.readyState >= 2) {
    if (!previewSized) sizePreview();
    const t0 = performance.now();
    drawVideo(pctx, preview.width, preview.height);
    applyLook(pctx, preview.width, preview.height, getLook(settings.look), { seed: 9 });
    if (state.frameImg) drawFrame(pctx, state.frameImg, previewStickerArea());
    if (settings.stickers.length) {
      // Show stickers exactly where they'll land on the next photo.
      const next = state.busy ? Math.min(state.shots.length, SHOTS - 1) : 0;
      drawStickers(pctx, placeStickers(settings.stickers, previewStickerArea(), next));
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

function previewStickerArea() {
  const w = preview.width;
  const h = preview.height;
  if (!settings.postage) return { x: 0, y: 0, w, h };
  const slot = stripLayout().frames[0];
  const hasBand = Boolean(settings.stampText.trim() || parseStampValues(settings.stampValues).length);
  const { aspect } = stampGeometry(settings.stampShape, slot.w, slot.h, hasBand);
  const c = coverCrop(w, h, aspect);
  return { x: c.sx, y: c.sy, w: c.sw, h: c.sh };
}

// ---------------------------------------------------------------------------
// Hand-drawn sketch frames around each photo

async function selectFrame(id) {
  settings.frame = id;
  persist();
  state.frameImg = await loadFrame(id);
  for (const b of document.querySelectorAll('[data-frame]')) b.setAttribute('aria-checked', String((b.dataset.frame || null) === (id || null)));
  if ($('reviewFrame')) $('reviewFrame').value = id || '';
  refreshStripPreview();
}

function buildFramePicker() {
  const wrap = $('framePicker');
  wrap.innerHTML = '';
  for (const f of [{ id: '', name: 'No frame' }, ...FRAMES]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'frame-btn';
    b.dataset.frame = f.id;
    b.setAttribute('role', 'radio');
    b.title = f.name;
    b.setAttribute('aria-label', f.name);
    if (f.src) {
      const img = document.createElement('img');
      img.src = f.src;
      img.alt = '';
      b.append(img);
    } else {
      b.append(document.createTextNode('none'));
    }
    b.onclick = () => selectFrame(f.id || null);
    wrap.append(b);
  }
  const sel = $('reviewFrame');
  sel.innerHTML = '';
  sel.append(new Option('none', ''));
  for (const f of FRAMES) sel.append(new Option(f.name.toLowerCase(), f.id));
  selectFrame(settings.frame || null);
}

// ---------------------------------------------------------------------------
// Sticker picker (in the panel and on the review screen)

const stickerGrids = [];
function buildStickerGrid(container, onChange) {
  container.innerHTML = '';
  for (const s of STICKERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sticker-btn';
    b.dataset.sticker = s.id;
    b.title = s.name;
    b.setAttribute('aria-label', s.name);
    b.append(stickerIcon(s.id, Math.round((container.classList.contains('compact') ? 52 : 72) * Math.min(3, window.devicePixelRatio || 1))));
    b.onclick = () => {
      const on = settings.stickers.includes(s.id);
      settings.stickers = on ? settings.stickers.filter((x) => x !== s.id) : [...settings.stickers, s.id];
      b.classList.remove('pop');
      void b.offsetWidth;
      if (!on) b.classList.add('pop');
      stickersChanged(onChange);
    };
    container.append(b);
  }
  stickerGrids.push(container);
  syncStickerGrids();
}

function syncStickerGrids() {
  for (const g of stickerGrids) {
    for (const b of g.children) b.setAttribute('aria-pressed', String(settings.stickers.includes(b.dataset.sticker)));
  }
}

function stickersChanged(onChange) {
  persist();
  syncStickerGrids();
  refreshStripPreview();
  onChange?.();
}

function surpriseStickers() {
  const pool = STICKERS.map((s) => s.id).sort(() => Math.random() - 0.5);
  settings.stickers = pool.slice(0, 3 + Math.floor(Math.random() * 3));
  stickersChanged();
}

// ---------------------------------------------------------------------------
// Look picker with live thumbnails

const thumbs = new Map();
function buildLookPicker() {
  const tabs = $('lookTabs');
  tabs.innerHTML = '';
  for (const g of GROUPS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.textContent = g.label;
    b.setAttribute('aria-selected', String(g.id === state.activeGroup));
    b.onclick = () => {
      state.activeGroup = g.id;
      buildLookPicker();
    };
    tabs.append(b);
  }
  const list = $('looks');
  list.innerHTML = '';
  thumbs.clear();
  for (const look of LOOKS.filter((l) => l.group === state.activeGroup)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'look';
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(look.id === settings.look));
    const c = document.createElement('canvas');
    c.width = 168;
    c.height = Math.round(168 / FRAME_ASPECT);
    const label = document.createElement('span');
    label.textContent = look.name;
    b.append(c, label);
    b.onclick = () => selectLook(look.id);
    list.append(b);
    thumbs.set(look.id, c);
  }
  updateThumbs();
}

function updateThumbs() {
  if (state.video.readyState < 2) return;
  for (const [id, c] of thumbs) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    drawVideo(ctx, c.width, c.height);
    applyLook(ctx, c.width, c.height, getLook(id), { seed: 3 });
  }
}
setInterval(updateThumbs, 1500);

function selectLook(id) {
  settings.look = id;
  persist();
  for (const b of $('looks').children) b.setAttribute('aria-selected', String(b.querySelector('span').textContent === getLook(id).name));
  refreshStripPreview();
}

// ---------------------------------------------------------------------------
// Background colour

function buildBackdrops() {
  const wrap = $('backdrops');
  wrap.innerHTML = '';
  for (const bd of Object.values(BACKDROPS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'backdrop';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(bd.id === settings.backdrop));
    const sw = document.createElement('i');
    sw.style.background = bd.paper;
    b.append(sw, bd.label);
    b.onclick = () => selectBackdrop(bd.id);
    wrap.append(b);
  }
}

function selectBackdrop(id) {
  settings.backdrop = id;
  persist();
  document.documentElement.dataset.backdrop = id;
  buildBackdrops();
  refreshStripPreview();
}

// ---------------------------------------------------------------------------
// Postage stamp options + framing guide on the camera preview

function syncStampUi() {
  $('stampOptions').hidden = !settings.postage;
  for (const b of document.querySelectorAll('[data-shape]')) b.setAttribute('aria-checked', String(b.dataset.shape === settings.stampShape));
  const rw = $('reviewShapeWrap');
  if (rw) rw.hidden = !settings.postage;
  const rs = $('reviewStampWrap');
  if (rs) rs.hidden = !settings.postage;
  // Show which part of the frame ends up inside the stamp window.
  const guide = $('stampGuide');
  guide.hidden = !settings.postage;
  if (settings.postage) {
    const slot = stripLayout().frames[0];
    const hasBand = Boolean(settings.stampText.trim() || parseStampValues(settings.stampValues).length);
    const { aspect } = stampGeometry(settings.stampShape, slot.w, slot.h, hasBand);
    guide.style.setProperty('--w', `${Math.min(100, (aspect / FRAME_ASPECT) * 100)}%`);
  }
}

// ---------------------------------------------------------------------------
// Strip rendering

function stripOptions(overrides = {}) {
  return {
    look: getLook(settings.look),
    backdrop: settings.backdrop,
    caption: settings.caption,
    tilt: settings.tilt,
    postage: settings.postage,
    stampShape: settings.stampShape,
    stampText: settings.stampText,
    stampValues: parseStampValues(settings.stampValues),
    stickers: settings.stickers,
    frameImage: state.frameImg,
    stamp: formatStamp(state.takenAt || new Date()),
    ...overrides,
  };
}

let previewQueued = false;
function refreshStripPreview() {
  if (previewQueued) return;
  previewQueued = true;
  requestAnimationFrame(() => {
    previewQueued = false;
    const strip = renderStrip(state.shots, stripOptions({ dpi: 150 }));
    const out = $('stripPreview');
    out.width = strip.width;
    out.height = strip.height;
    out.getContext('2d').drawImage(strip, 0, 0);
    releaseCanvas(strip);
  });
}

// ---------------------------------------------------------------------------
// Shooting session

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function setDots(n) {
  [...$('shotDots').children].forEach((d, i) => d.classList.toggle('done', i < n));
}

async function countdown(label) {
  const el = $('countdown');
  const near = $('eyelineCount');
  for (let s = COUNTDOWN_SECONDS; s >= 1; s--) {
    el.innerHTML = `<div>${s}<small>${label}</small></div>`;
    near.textContent = String(s);
    for (const n of [el, near]) {
      n.classList.remove('tick');
      void n.offsetWidth;
      n.classList.add('tick');
    }
    await wait(1000);
  }
  el.textContent = '';
  near.textContent = '';
  el.classList.remove('tick');
}

async function runSession() {
  if (state.busy || !state.stream) return;
  state.busy = true;
  $('shutter').disabled = true;
  state.shots.forEach(releaseCanvas);
  state.shots = [];
  state.takenAt = new Date();
  setDots(0);
  updateEyeline(true);
  refreshStripPreview();
  await document.fonts?.ready;
  try {
    for (let i = 0; i < SHOTS; i++) {
      await countdown(i === 0 ? 'Get ready' : `Pose ${i + 1} of ${SHOTS}`);
      const flash = $('flash');
      flash.classList.remove('fire');
      void flash.offsetWidth;
      flash.classList.add('fire');
      state.shots.push(await captureStill(state.video, { mirror: settings.mirror }));
      setDots(i + 1);
      refreshStripPreview();
      await wait(500);
    }
    await finishSession();
  } finally {
    state.busy = false;
    updateEyeline(false);
    $('shutter').disabled = !state.stream;
  }
}

// ---------------------------------------------------------------------------
// Review, download & print

let buildGeneration = 0;
async function buildOutputs() {
  const generation = ++buildGeneration;
  await document.fonts?.load(`italic 600 40px ${FONTS.caption}`).catch(() => {});
  await document.fonts?.load(`500 20px ${FONTS.stamp}`).catch(() => {});
  const strip = renderStrip(state.shots, stripOptions({ dpi: DOWNLOAD_DPI, placeholder: false }));
  const sheet = renderSheet(strip, { backdrop: settings.backdrop, dpi: PRINT_DPI });
  const [stripJpg, sheetJpg] = await Promise.all([canvasToJpeg(strip, { dpi: DOWNLOAD_DPI, quality: 0.95 }), canvasToJpeg(sheet, { dpi: PRINT_DPI, quality: 0.95 })]);
  releaseCanvas(strip);
  releaseCanvas(sheet);
  if (generation !== buildGeneration) return false; // a newer restyle superseded this one
  if (state.lastStrip) {
    URL.revokeObjectURL(state.lastStrip.stripUrl);
    URL.revokeObjectURL(state.lastStrip.sheetUrl);
  }
  state.lastStrip = { stripJpg, sheetJpg, stripUrl: URL.createObjectURL(stripJpg), sheetUrl: URL.createObjectURL(sheetJpg), stamp: state.takenAt || new Date() };
  $('reviewStrip').src = state.lastStrip.stripUrl;
  $('reviewSheet').src = state.lastStrip.sheetUrl;
  return true;
}

function setPrintStatus(text, kind = '') {
  const el = $('printStatus');
  el.textContent = text;
  el.className = `print-status ${kind}`;
}

async function finishSession() {
  $('shareMenu').hidden = true;
  setPrintStatus('Developing…');
  syncReviewSelects();
  await buildOutputs();
  const dlg = $('review');
  openDialog(dlg);

  state.pendingPrint = false;
  if (settings.autoPrint && state.printer.connected && state.printer.ready) {
    await printSheet();
  } else if (settings.autoPrint && state.printer.server) {
    // Remember it: the moment a Wi-Fi or Bluetooth printer turns up, it prints.
    state.pendingPrint = true;
    setPrintStatus(
      state.printer.connected
        ? `Printer isn't ready (${(state.printer.reasons || []).join(', ') || state.printer.state}). It will print as soon as it is.`
        : 'Looking for a Wi-Fi or Bluetooth printer… your strip will print as soon as one is found. You can share or save it now.',
    );
    watchForPrinter();
  } else {
    setPrintStatus('Ready to share, save or print.');
  }
}

// While a strip is waiting, check for printers more often.
let printerWatch = null;
function watchForPrinter() {
  clearInterval(printerWatch);
  printerWatch = setInterval(() => {
    if (!state.pendingPrint) clearInterval(printerWatch);
    else if (!state.busy) refreshPrinter();
  }, 4000);
}

async function printSheet() {
  if (!state.lastStrip || state.printing) return;
  state.printing = true;
  const btn = $('printNow');
  btn.disabled = true;
  try {
    if (state.printer.connected) {
      setPrintStatus(`Sending to ${state.printer.name || 'printer'}…`);
      setChip('busy', 'Printing…');
      await printViaServer(await sheetForPrinter(), settings.copies);
      setPrintStatus(`Printing ${settings.copies} sheet${settings.copies > 1 ? 's' : ''} on ${describePaper(state.printer.paper)} paper (${settings.copies * 2} strips) on ${state.printer.name || 'your printer'} — cut down the middle.`, 'ok');
    } else if (isMobile && canShareFiles(sheetFile())) {
      // Phones/tablets: the share sheet has Print (AirPrint / Mopria) and sizes photos properly.
      setPrintStatus('Choose Print, then 4×6 photo paper.');
      await shareFile(sheetFile());
      setPrintStatus('Sent to the share sheet.');
    } else {
      setPrintStatus('Opening print dialog — choose 4×6 photo paper, borderless, 100% scale.');
      await printViaBrowser(state.lastStrip.sheetJpg);
      setPrintStatus('Sent to the print dialog.');
    }
  } catch (err) {
    setPrintStatus(`Couldn't print: ${err.message}`, 'err');
  } finally {
    state.printing = false;
    btn.disabled = false;
    refreshPrinter();
  }
}

function fileName(kind) {
  const d = state.lastStrip?.stamp || new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `selfie-studio-${kind}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;
}

// ---------------------------------------------------------------------------
// Sharing: the system share sheet (WhatsApp, AirDrop, Messages, Instagram…)
// where the browser supports sending files, otherwise a small menu.

const SHARE_TEXT = 'Made with Selfie Studio by Storitellah ✨';

async function shareStrip() {
  if (!state.lastStrip) return;
  const file = stripFile();
  if (canShareFiles(file)) {
    try {
      await navigator.share({ files: [file], title: 'My photo strip', text: SHARE_TEXT });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  $('shareMenu').hidden = !$('shareMenu').hidden;
}

async function stripAsPng() {
  const img = await createImageBitmap(state.lastStrip.stripJpg);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  img.close?.();
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  releaseCanvas(c);
  return blob;
}

async function copyStrip() {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('copy not supported');
  // Safari wants the promise handed over synchronously inside the click.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': stripAsPng() })]);
}

async function shareVia(kind) {
  if (!state.lastStrip) return;
  if (kind === 'save') return saveFile(stripFile(), state.lastStrip.stripUrl);
  if (kind === 'copy') {
    try {
      await copyStrip();
      showToast('Strip copied — paste it anywhere.');
    } catch {
      showToast("This browser can't copy images. Use “save to this device” instead.");
    }
    return;
  }
  if (kind === 'whatsapp') {
    // WhatsApp links can't carry a photo, so copy it first, then open the chat picker.
    let copied = false;
    try {
      await copyStrip();
      copied = true;
    } catch {
      saveFile(stripFile(), state.lastStrip.stripUrl);
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`, '_blank', 'noopener');
    showToast(copied ? 'Strip copied — pick a chat and paste it in (⌘V / Ctrl+V).' : 'Strip saved — attach it in your WhatsApp chat.');
  }
}

function stripFile() {
  return new File([state.lastStrip.stripJpg], fileName('strip'), { type: 'image/jpeg' });
}

function sheetFile() {
  return new File([state.lastStrip.sheetJpg], fileName('4x6'), { type: 'image/jpeg' });
}

async function shareFile(file) {
  try {
    await navigator.share({ files: [file], title: 'Selfie Studio' });
  } catch (err) {
    if (err.name !== 'AbortError') throw err; // closing the sheet is fine
  }
}

/**
 * Save a photo. Phones and tablets open the share sheet so people can tap
 * "Save Image" straight into Photos; everything else downloads the JPG.
 */
async function saveFile(file, url) {
  if (isMobile && canShareFiles(file)) {
    try {
      await shareFile(file);
      return;
    } catch {
      /* fall back to a download */
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
}

function syncReviewSelects() {
  const look = $('reviewLook');
  if (!look.options.length) {
    for (const g of GROUPS) {
      const og = document.createElement('optgroup');
      og.label = g.label;
      for (const l of LOOKS.filter((x) => x.group === g.id)) og.append(new Option(l.name, l.id));
      look.append(og);
    }
    for (const bd of Object.values(BACKDROPS)) $('reviewBackdrop').append(new Option(bd.label, bd.id));
  }
  look.value = settings.look;
  $('reviewBackdrop').value = settings.backdrop;
  $('reviewTilt').checked = settings.tilt;
  $('reviewFrame').value = settings.frame || '';
  $('reviewPostage').checked = settings.postage;
  $('reviewShape').value = settings.stampShape;
  $('reviewStampText').value = settings.stampText;
  syncStampUi();
  $('reviewCaption').value = settings.caption;
}

async function restyleFromReview() {
  selectLook($('reviewLook').value);
  selectBackdrop($('reviewBackdrop').value);
  settings.tilt = $('reviewTilt').checked;
  await selectFrame($('reviewFrame').value || null);
  $('tilt').checked = settings.tilt;
  settings.postage = $('reviewPostage').checked;
  $('postage').checked = settings.postage;
  settings.stampShape = $('reviewShape').value;
  settings.stampText = $('reviewStampText').value;
  $('stampText').value = settings.stampText;
  syncStampUi();
  settings.caption = $('reviewCaption').value;
  $('caption').value = settings.caption;
  persist();
  state.activeGroup = getLook(settings.look).group;
  buildLookPicker();
  setPrintStatus('Re-developing…');
  if (await buildOutputs()) setPrintStatus('Updated. Press Print for a copy with this look.');
}

// ---------------------------------------------------------------------------
// Printer status + settings dialog

function setChip(kind, text) {
  const chip = $('printerChip');
  chip.dataset.state = kind;
  chip.querySelector('.chip-label').textContent = text;
}

const TRANSPORT = { wifi: 'Wi-Fi', bluetooth: 'Bluetooth', usb: 'USB', network: 'network' };

async function refreshPrinter() {
  const p = await getPrinterStatus();
  const wasReady = state.printer.connected && state.printer.ready;
  state.printer = p;
  const via = TRANSPORT[p.transport] ? ` · ${TRANSPORT[p.transport]}` : '';
  if (!p.server) setChip('idle', 'connect a printer');
  else if (p.connected && p.ready) setChip('ready', `${p.name || 'Printer'}${via} · ready`);
  else if (p.connected) setChip('error', `${p.name || 'Printer'} · ${p.reasons?.[0] || p.state}`);
  else setChip('idle', p.uri ? 'printer offline' : 'looking for printers…');

  // A printer just appeared: print whatever is waiting.
  if (p.connected && p.ready && state.pendingPrint && settings.autoPrint && state.lastStrip && !state.printing) {
    state.pendingPrint = false;
    showToast(`Found ${p.name || 'a printer'}${via} — printing your strip!`);
    printSheet();
  } else if (p.connected && p.ready && !wasReady && p.name && printerChecked && view === 'studio') {
    showToast(`Printer connected: ${p.name}${via}`);
  }
  printerChecked = true;
  return p;
}
let printerChecked = false;

// ---------------------------------------------------------------------------
// Print layout at the printer's own paper size, and the test print

function printerPaper() {
  const p = state.printer.paper;
  return p?.wmm ? paperFromMm(p.wmm, p.hmm) : undefined;
}

/** The sheet sized for the connected printer (e.g. 100×148 mm on a Canon SELPHY). */
async function sheetForPrinter() {
  const paper = printerPaper();
  const is4x6 = !paper || (Math.abs(paper.w - 4) < 0.04 && Math.abs(paper.h - 6) < 0.04);
  if (is4x6) return state.lastStrip.sheetJpg;
  const key = `${paper.w}x${paper.h}`;
  if (state.lastStrip.printKey === key) return state.lastStrip.printJpg;
  const strip = await createImageBitmap(state.lastStrip.stripJpg);
  const sheet = renderSheet(strip, { backdrop: settings.backdrop, dpi: PRINT_DPI, paper });
  strip.close?.();
  const jpg = await canvasToJpeg(sheet, { dpi: PRINT_DPI, quality: 0.95 });
  releaseCanvas(sheet);
  Object.assign(state.lastStrip, { printKey: key, printJpg: jpg });
  return jpg;
}

/** A small, recognisable test sheet: colour bars, numbers and the date. */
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
  await document.fonts?.load(`italic 600 40px ${FONTS.caption}`).catch(() => {});
  const strip = renderStrip(shots, { look: getLook('natural'), backdrop: 'white', caption: 'Selfie Studio test', stamp: formatStamp(new Date()), dpi: 300, placeholder: false });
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
    ? `✓ Found ${r.model || r.name || 'a printer'} — ${r.ready ? 'ready' : r.reasons?.join(', ') || r.state}${r.paper ? ` · paper ${describePaper(r.paper)}` : ''}. Press “use this printer”.`
    : `✗ Couldn't reach ${uri}: ${r.message}`;
}

function describePaper(p) {
  if (!p?.wmm) return '4×6 in';
  if (Math.abs(p.wmm - 101.6) < 1 && Math.abs(p.hmm - 152.4) < 1) return '4×6 in';
  return `${p.wmm}×${p.hmm} mm`;
}

async function openPrinterDialog() {
  const dlg = $('printerDialog');
  const p = await refreshPrinter();
  const via = TRANSPORT[p.transport] ? ` over ${TRANSPORT[p.transport]}` : '';
  $('printerDetail').textContent = !p.server
    ? "This is the website version. Websites can't reach printers on your home Wi-Fi, so install Selfie Studio on your computer (below) to print automatically. From this page, Print uses your device's own print dialog."
    : p.connected
      ? `Connected${via}: ${p.model || p.name} — ${p.ready ? 'ready' : p.reasons?.join(', ') || p.state} · paper ${describePaper(p.paper)}${p.source === 'auto' ? ' · found automatically' : ''}`
      : p.message || 'Not connected.';
  $('testPrint').disabled = !(p.connected && p.ready);
  $('testPrint').hidden = !p.server;
  $('getApp').hidden = !!p.server;
  for (const id of ['printerList', 'scanPrinters', 'printerUri', 'checkPrinterBtn', 'borderless', 'useAuto', 'savePrinter']) {
    const el = $(id).closest('.uri-row') || $(id).closest('label') || $(id);
    el.hidden = !p.server;
  }
  for (const h of $('printerDialog').querySelectorAll('h3:not(.get-app h3)')) h.hidden = !p.server;
  $('printerDialog').querySelector('.printer-form > .small-print').hidden = !p.server;
  $('printerUri').value = p.source === 'manual' ? p.uri : '';
  $('borderless').checked = p.borderless !== false;
  for (const id of ['scanPrinters', 'useAuto', 'savePrinter', 'printerUri', 'borderless', 'checkPrinterBtn']) $(id).disabled = !p.server;
  openDialog(dlg);
  if (p.server) scan(false);
  else $('printerList').innerHTML = '<li class="muted">Printer discovery needs the booth server.</li>';
}

async function scan(refresh) {
  const list = $('printerList');
  list.innerHTML = '<li class="muted">Searching the network…</li>';
  try {
    const printers = await listPrinters(refresh);
    list.innerHTML = '';
    if (!printers.length) list.innerHTML = '<li class="muted">No printers answered. Make sure the printer is on the same Wi-Fi.</li>';
    for (const pr of printers) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(pr.uri === state.printer.uri));
      b.innerHTML = '<span></span><small></small>';
      b.querySelector('span').textContent = pr.name;
      b.querySelector('small').textContent = pr.uri;
      b.onclick = () => ($('printerUri').value = pr.uri);
      li.append(b);
      list.append(li);
    }
  } catch (err) {
    list.innerHTML = `<li class="muted"></li>`;
    list.firstChild.textContent = err.message;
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
// Support links (quiet footer)

function buildSupport() {
  $('supportMessage').textContent = SUPPORT.message;
  const wrap = $('supportLinks');
  const link = (label, href) => {
    const a = document.createElement('a');
    a.className = 'support-link';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    wrap.append(a);
  };
  if (SUPPORT.patreon) link('Patreon', SUPPORT.patreon);
  if (SUPPORT.kofi) link('Ko-fi', SUPPORT.kofi);
  const mp = SUPPORT.mpesa || {};
  if (mp.url) link('M-Pesa', mp.url);
  else if (mp.number) {
    // No payment link: show the number and copy it on tap.
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'support-link';
    const label = `M-Pesa · ${mp.number}`;
    b.textContent = label;
    b.title = 'Send Money to this number · tap to copy';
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

// ---------------------------------------------------------------------------
// Friendly error reporting (instead of a silently broken page)

let toastTimer;
function showToast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 6000);
}
window.addEventListener('error', (e) => showToast(`Something went wrong: ${e.message || 'unknown error'}`));
window.addEventListener('unhandledrejection', (e) => showToast(`Something went wrong: ${e.reason?.message || e.reason || 'unknown error'}`));

// ---------------------------------------------------------------------------
// Wire up

// ---------------------------------------------------------------------------
// Overview ↔ studio. The camera only switches on inside the studio.

let view = 'home';
function showView(next, { push = true } = {}) {
  view = next === 'studio' ? 'studio' : 'home';
  document.documentElement.dataset.view = view;
  if (push && location.hash !== `#${view}`) history.pushState(null, '', view === 'studio' ? '#studio' : location.pathname);
  window.scrollTo(0, 0);
  if (view === 'studio') {
    previewSized = false;
    if (!state.stream) startCamera().then(updateThumbs);
    refreshStripPreview();
  } else if (!state.busy) {
    stopCamera();
    $('shutter').disabled = true;
  }
  updateEyeline();
}

function setupViews() {
  view = location.hash === '#studio' ? 'studio' : 'home';
  document.documentElement.dataset.view = view;
  $('enterStudio').onclick = (e) => {
    e.preventDefault();
    showView('studio');
  };
  $('backHome').onclick = (e) => {
    e.preventDefault();
    showView('home');
  };
  window.addEventListener('popstate', () => showView(location.hash === '#studio' ? 'studio' : 'home', { push: false }));
}

function setupPanelTabs() {
  const tabs = document.querySelectorAll('.panel-tabs [data-tab]');
  const select = (name) => {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === name));
    for (const p of document.querySelectorAll('[data-panel]')) p.hidden = p.dataset.panel !== name;
    try {
      localStorage.setItem('selfiestudio-tab', name);
    } catch {
      /* ignore */
    }
  };
  for (const t of tabs) t.onclick = () => select(t.dataset.tab);
  let saved = 'stickers';
  try {
    saved = localStorage.getItem('selfiestudio-tab') || saved;
  } catch {
    /* ignore */
  }
  select(saved);
}

function init() {
  document.documentElement.dataset.backdrop = settings.backdrop;
  buildLookPicker();
  buildBackdrops();
  selectBackdrop(settings.backdrop);

  buildSupport();
  // The homepage window shows the same die-cut stickers the booth prints.
  const shelf = $('homeStickers');
  if (shelf) for (const id of ['bff', 'heart', 'star']) shelf.append(stickerIcon(id, Math.round(110 * Math.min(3, window.devicePixelRatio || 1))));
  setupViews();
  setupPanelTabs();
  $('shareStrip').onclick = shareStrip;
  for (const b of document.querySelectorAll('[data-share]')) b.onclick = () => shareVia(b.dataset.share);
  $('supportToggle').onclick = (e) => {
    e.preventDefault();
    openDialog($('supportDialog'));
  };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeDialog(b.closest('dialog'));
  const caption = $('caption');
  caption.oninput = () => {
    settings.caption = caption.value;
    refreshStripPreview();
  };
  const bindCheck = (id, key, after) => {
    $(id).checked = settings[key];
    $(id).onchange = () => {
      settings[key] = $(id).checked;
      persist();
      after?.();
    };
  };
  buildStickerGrid($('stickerGrid'));
  let stickerTimer;
  buildStickerGrid($('reviewStickerGrid'), () => {
    clearTimeout(stickerTimer);
    stickerTimer = setTimeout(restyleFromReview, 250);
  });
  $('stickerSurprise').onclick = surpriseStickers;
  $('stickerClear').onclick = () => {
    settings.stickers = [];
    stickersChanged();
  };
  buildFramePicker();
  bindCheck('tilt', 'tilt', refreshStripPreview);
  bindCheck('postage', 'postage', () => {
    syncStampUi();
    refreshStripPreview();
  });
  for (const b of document.querySelectorAll('[data-shape]')) {
    b.onclick = () => {
      settings.stampShape = b.dataset.shape;
      persist();
      syncStampUi();
      refreshStripPreview();
    };
  }
  for (const id of ['stampText', 'stampValues']) {
    $(id).oninput = () => {
      settings[id] = $(id).value;
      syncStampUi();
      refreshStripPreview();
    };
  }
  syncStampUi();
  bindCheck('autoPrint', 'autoPrint');
  bindCheck('mirror', 'mirror');
  $('eyelineMode').value = settings.eyeline;
  $('eyelineMode').onchange = () => {
    settings.eyeline = $('eyelineMode').value;
    persist();
    updateEyeline();
  };
  $('cameraSelect').onchange = () => {
    const id = $('cameraSelect').value || null;
    settings.cameraId = id;
    // Pro cameras face the guests, so mirroring is usually unwanted.
    const label = $('cameraSelect').selectedOptions[0]?.textContent || '';
    if (label.startsWith('★')) {
      settings.mirror = false;
      $('mirror').checked = false;
    }
    persist();
    startCamera();
  };
  navigator.mediaDevices?.addEventListener?.('devicechange', () => state.stream && refreshCameraList());
  $('copies').value = String(settings.copies);
  $('copies').onchange = () => {
    settings.copies = Number($('copies').value);
    persist();
  };

  $('shutter').onclick = runSession;
  $('retryCamera').onclick = startCamera;
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat && view === 'studio' && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) {
      e.preventDefault();
      runSession();
    }
  });

  $('downloadStrip').onclick = () => state.lastStrip && saveFile(stripFile(), state.lastStrip.stripUrl);
  $('downloadSheet').onclick = () => state.lastStrip && saveFile(sheetFile(), state.lastStrip.sheetUrl);
  if (isMobile) {
    $('downloadStrip').textContent = 'Save strip';
    $('downloadSheet').textContent = 'Save 4×6 sheet';
  }
  $('printNow').onclick = printSheet;
  $('newSession').onclick = () => {
    closeDialog($('review'));
    state.shots.forEach(releaseCanvas);
    state.shots = [];
    setDots(0);
    refreshStripPreview();
  };
  $('reviewLook').onchange = restyleFromReview;
  $('reviewBackdrop').onchange = restyleFromReview;
  $('reviewTilt').onchange = restyleFromReview;
  $('reviewFrame').onchange = restyleFromReview;
  $('reviewPostage').onchange = restyleFromReview;
  $('reviewShape').onchange = restyleFromReview;
  let captionTimer;
  $('reviewCaption').oninput = () => {
    clearTimeout(captionTimer);
    captionTimer = setTimeout(restyleFromReview, 400);
  };
  $('reviewStampText').oninput = $('reviewCaption').oninput;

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
  for (const dlg of document.querySelectorAll('dialog')) {
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog(dlg);
    });
  }

  // Phones and tablets stop the camera when the app is backgrounded; bring it back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || state.busy || view !== 'studio') return;
    const track = state.stream?.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') startCamera();
    else state.video.play().catch(() => {});
  });

  refreshStripPreview();
  refreshPrinter();
  setInterval(() => !state.busy && refreshPrinter(), 15000);
  document.fonts?.ready.then(refreshStripPreview);
  if (view === 'studio') startCamera().then(updateThumbs);
  requestAnimationFrame(renderLoop);
}

init();
