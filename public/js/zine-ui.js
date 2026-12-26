// The zine workspace: pick a template, fill pages with the project's photos,
// write a few words, then print one sheet or save it as a PDF.

import { BACKDROPS, CAPTION_FONTS, canvasToJpeg, coverCrop, getFormat } from './layout.js';
import { applyLook } from './filters.js';
import { releaseCanvas, isMobile, canShareFiles } from './device.js';
import { buildPdf } from './pdf.js';
import { $, el, icon, saveFile, shareFile, slug, decodeBlob } from './ui.js';
import { getTemplate } from './templates.js';
import { ZINE_TEMPLATES, ZINE_LAYOUTS, ZINE_PAPERS, PAGE_COUNT, createZine, applyZineTemplate, autoFillZine, pruneZine, renderZinePage, renderZineSheet, zinePageSize, getZineTemplate } from './zine.js';

const PREVIEW_DPI = 96;
const EXPORT_DPI = 300;
const PAGE_NAMES = ['front cover', 'page 2', 'page 3', 'page 4', 'page 5', 'page 6', 'page 7', 'back cover'];

let ctx = null;
let selected = 0;
let activeSlot = 0;
let zview = 'pages';
let visible = false;
const processed = new Map(); // photo key → canvas with the project's look
const strips = new Map(); // session key → rendered card

const P = () => ctx.projects.current;
const Z = () => P().zine;

/** Which zine template suits a project's photo template. */
function defaultZineTemplate(project) {
  const map = { love: 'love-story', kids: 'little-ones', seasons: 'holiday', vintage: 'postal', studio: 'gallery', everyday: 'best-friends', celebrate: 'party-recap' };
  return map[getTemplate(project.template)?.group] || 'party-recap';
}

async function sessions() {
  return ctx.projects.sessions();
}

// ── Photos with the project's look, sized for zine pages ─────────

async function photoFor(ref, list) {
  const s = list.find((x) => x.id === ref.s);
  if (!s || !s.shots[ref.i]) return null;
  const key = `${ref.s}:${ref.i}:${P().style.look}`;
  if (processed.has(key)) return processed.get(key);
  const img = await decodeBlob(`${ref.s}:${ref.i}`, s.shots[ref.i]);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  applyLook(g, c.width, c.height, ctx.getLook(P().style.look), { seed: 11 + ref.i });
  processed.set(key, c);
  if (processed.size > 60) {
    const [old, v] = processed.entries().next().value;
    processed.delete(old);
    releaseCanvas(v);
  }
  return c;
}

function styleKey() {
  const p = P();
  return JSON.stringify([p.style, p.text]);
}

async function stripFor(ref, list) {
  const s = list.find((x) => x.id === ref.s);
  if (!s) return null;
  const key = `${ref.s}:${styleKey()}`;
  if (strips.has(key)) return strips.get(key);
  await ctx.loadFonts();
  const p = P();
  const shots = await Promise.all(s.shots.map((b, i) => decodeBlob(`${s.id}:${i}`, b)));
  const F = getFormat(p.style.format);
  const card = ctx.renderCard(shots, {
    ...p.style,
    look: ctx.getLook(p.style.look),
    caption: p.text.caption,
    stampText: p.text.stampText,
    stampValues: ctx.parseStampValues(p.text.stampValues),
    frameImage: p.style.frame ? await ctx.loadFrame(p.style.frame) : null,
    stamp: ctx.formatStamp(new Date(s.takenAt)),
    dpi: Math.round(1300 / Math.max(F.size.w, F.size.h)),
    placeholder: false,
  });
  strips.set(key, card);
  if (strips.size > 16) {
    const [old, v] = strips.entries().next().value;
    strips.delete(old);
    releaseCanvas(v);
  }
  return card;
}

/** Everything a page needs, loaded up front so drawing is synchronous. */
async function pageAssets(page, list) {
  const L = ZINE_LAYOUTS[page.layout] || ZINE_LAYOUTS.full;
  const images = new Map();
  for (const ref of page.photos || []) {
    if (!ref) continue;
    const img = L.strip ? await stripFor(ref, list) : await photoFor(ref, list);
    if (img) images.set(`${ref.s}:${ref.i ?? 'strip'}`, img);
  }
  return {
    image: (ref) => images.get(`${ref.s}:${ref.i}`) || null,
    strip: (ref) => images.get(`${ref.s}:strip`) || null,
  };
}

function coverDate(list) {
  if (!list.length) return new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const d = new Date(Math.min(...list.map((s) => s.takenAt)));
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

async function renderPage(i, dpi, list) {
  const z = Z();
  const { W, H } = zinePageSize(z.paper, dpi);
  const assets = await pageAssets(z.pages[i], list);
  return renderZinePage(z.pages[i], { W, H, theme: z.theme, ...assets, number: i + 1, numbers: z.numbers, date: i === 0 || i === PAGE_COUNT - 1 ? coverDate(list) : '' });
}

// ── Screen ──────────────────────────────────────────────────────

async function ensureZine() {
  const list = await sessions();
  if (!Z()) {
    let zine = createZine(defaultZineTemplate(P()), { title: P().name });
    zine = autoFillZine(zine, list);
    ctx.projects.updateZine(zine);
  } else {
    const pruned = pruneZine(Z(), list);
    if (JSON.stringify(pruned.pages) !== JSON.stringify(Z().pages)) ctx.projects.updateZine(pruned);
  }
  return list;
}

export async function showZine() {
  visible = true;
  await ctx.loadFonts();
  await ensureZine();
  selected = Math.min(selected, PAGE_COUNT - 1);
  syncControls();
  await renderPages();
  await renderEditor();
}

function changeZine(next, { pages = null } = {}) {
  ctx.projects.updateZine(next);
  $('zineSaved').textContent = 'saving…';
  if (pages) pages.forEach((i) => renderPages(i));
  else renderPages();
}

function syncControls() {
  const z = Z();
  const tpls = $('zineTemplates');
  tpls.innerHTML = '';
  for (const t of ZINE_TEMPLATES) {
    const bd = BACKDROPS[t.theme.backdrop];
    const f = CAPTION_FONTS[t.theme.font];
    tpls.append(
      el(
        'button',
        {
          type: 'button',
          class: 'zine-tpl',
          role: 'option',
          'aria-selected': String(t.id === z.template),
          onclick: async () => {
            changeZine(autoFillZine(applyZineTemplate(Z(), t.id), await sessions()));
            syncControls();
            renderEditor();
          },
        },
        el('i', { style: `background:${bd.paper};color:${bd.ink};font-family:${f.family}`, text: 'Aa' }),
        el('span', { text: t.name }),
      ),
    );
  }
  for (const b of document.querySelectorAll('[data-paper]')) {
    b.setAttribute('aria-checked', String(b.dataset.paper === z.paper));
    b.onclick = () => {
      changeZine({ ...Z(), paper: b.dataset.paper });
      syncControls();
    };
  }
  const sw = $('zineBackdrops');
  sw.innerHTML = '';
  for (const bd of Object.values(BACKDROPS)) {
    sw.append(el('button', { type: 'button', class: 'swatch', role: 'radio', 'aria-checked': String(bd.id === z.theme.backdrop), title: bd.label, 'aria-label': bd.label, onclick: () => { changeZine({ ...Z(), theme: { ...Z().theme, backdrop: bd.id } }); syncControls(); } }, el('i', { style: `background:${bd.paper}` }), el('span', { text: bd.label })));
  }
  const fonts = $('zineFonts');
  fonts.innerHTML = '';
  for (const [id, f] of Object.entries(CAPTION_FONTS)) {
    fonts.append(el('button', { type: 'button', role: 'radio', 'aria-checked': String(id === z.theme.font), title: f.label, style: `font-family:${f.family};font-weight:${f.weight.replace('italic ', '')};font-style:${f.weight.includes('italic') ? 'italic' : 'normal'}`, text: f.upper ? 'AA' : 'Aa', onclick: () => { changeZine({ ...Z(), theme: { ...Z().theme, font: id } }); syncControls(); } }));
  }
  $('zineGuides').checked = z.guides;
  $('zineNumbers').checked = z.numbers;
  for (const b of document.querySelectorAll('[data-zview]')) b.setAttribute('aria-selected', String(b.dataset.zview === zview));
  $('zinePages').hidden = zview !== 'pages';
  $('zineSheet').hidden = zview !== 'sheet';
}

let renderToken = 0;
async function renderPages(only = null) {
  const list = await sessions();
  const wrap = $('zinePages');
  if (only == null) {
    const token = ++renderToken;
    wrap.innerHTML = '';
    // Reading order: cover, spreads 2–3, 4–5, 6–7, back.
    const groups = [[0], [1, 2], [3, 4], [5, 6], [7]];
    const slots = [];
    for (const g of groups) {
      const spread = el('div', { class: `zine-spread${g.length === 1 ? ' single' : ''}` });
      for (const i of g) {
        const b = el('button', { type: 'button', class: 'zpage', 'aria-pressed': String(i === selected), 'aria-label': `Edit ${PAGE_NAMES[i]}`, dataset: { page: i }, onclick: () => selectPage(i) }, el('span', { class: 'zpage-num', text: PAGE_NAMES[i] }));
        spread.append(b);
        slots[i] = b;
      }
      wrap.append(spread);
    }
    for (let i = 0; i < PAGE_COUNT; i++) {
      const c = await renderPage(i, PREVIEW_DPI, list);
      if (token !== renderToken) return releaseCanvas(c);
      slots[i].prepend(c);
    }
  } else {
    const b = wrap.querySelector(`[data-page="${only}"]`);
    if (!b) return renderPages();
    const c = await renderPage(only, PREVIEW_DPI, list);
    const old = b.querySelector('canvas');
    if (old) {
      old.replaceWith(c);
      releaseCanvas(old);
    } else b.prepend(c);
  }
  if (zview === 'sheet') renderSheetPreview();
}

async function renderSheetPreview() {
  const list = await sessions();
  const pages = [];
  for (let i = 0; i < PAGE_COUNT; i++) pages.push(await renderPage(i, PREVIEW_DPI, list));
  const sheet = renderZineSheet(pages, { paper: Z().paper, dpi: PREVIEW_DPI, guides: Z().guides, backdrop: Z().theme.backdrop });
  pages.forEach(releaseCanvas);
  const out = $('zineSheetCanvas');
  out.width = sheet.width;
  out.height = sheet.height;
  out.getContext('2d').drawImage(sheet, 0, 0);
  releaseCanvas(sheet);
}

function selectPage(i) {
  selected = i;
  activeSlot = 0;
  for (const b of document.querySelectorAll('.zpage')) b.setAttribute('aria-pressed', String(Number(b.dataset.page) === i));
  renderEditor();
}

function thumbCanvas(img, w = 120, aspect = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round(w / aspect);
  const crop = coverCrop(img.width, img.height, aspect);
  c.getContext('2d').drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, c.width, c.height);
  return c;
}

let editorUrls = [];
const thumbUrl = (blob) => {
  const u = URL.createObjectURL(blob);
  editorUrls.push(u);
  return u;
};

async function renderEditor() {
  editorUrls.forEach((u) => URL.revokeObjectURL(u));
  editorUrls = [];
  const z = Z();
  const page = z.pages[selected];
  const L = ZINE_LAYOUTS[page.layout] || ZINE_LAYOUTS.full;
  const hint = getZineTemplate(z.template).hints?.[selected] || '';
  $('zinePageTitle').textContent = `${PAGE_NAMES[selected][0].toUpperCase()}${PAGE_NAMES[selected].slice(1)}`;
  const lay = $('zineLayouts');
  lay.innerHTML = '';
  for (const [id, def] of Object.entries(ZINE_LAYOUTS)) {
    lay.append(
      el('button', {
        type: 'button',
        role: 'radio',
        'aria-checked': String(id === page.layout),
        text: def.label,
        onclick: async () => {
          const pages = Z().pages.map((p, k) => (k === selected ? { ...p, layout: id, photos: ZINE_LAYOUTS[id].strip === ZINE_LAYOUTS[p.layout]?.strip ? p.photos : [] } : p));
          const filled = autoFillZine({ ...Z(), pages }, await sessions());
          changeZine({ ...Z(), pages: Z().pages.map((p, k) => (k === selected ? filled.pages[k] : p)) }, { pages: [selected] });
          renderEditor();
        },
      }),
    );
  }
  $('zineTextLabel').textContent = L.text;
  const ta = $('zineText');
  if (document.activeElement !== ta) ta.value = page.text || '';
  ta.placeholder = hint ? `e.g. ${hint}` : 'optional';

  const list = await sessions();
  const wantSlots = L.strip ? 1 : L.photos;
  $('zineSlotsWrap').hidden = wantSlots === 0;
  $('zineSlotHint').textContent = wantSlots ? (L.strip ? 'pick a card' : `${wantSlots} to fill · tap a slot, then a photo`) : '';
  const slots = $('zineSlots');
  slots.innerHTML = '';
  activeSlot = Math.min(activeSlot, Math.max(0, wantSlots - 1));
  for (let k = 0; k < wantSlots; k++) {
    const ref = page.photos[k];
    const b = el('button', { type: 'button', class: 'zslot', 'aria-pressed': String(k === activeSlot), 'aria-label': `Slot ${k + 1}`, onclick: () => { activeSlot = k; renderEditor(); } });
    if (ref) {
      const s = list.find((x) => x.id === ref.s);
      if (s) {
        if (L.strip) b.append(s.thumb ? el('img', { src: thumbUrl(s.thumb), alt: '' }) : el('span', { text: 'card' }));
        else b.append(thumbCanvas(await decodeBlob(`${ref.s}:${ref.i}`, s.shots[ref.i]), 96));
        b.append(el('span', { class: 'zslot-clear', role: 'button', 'aria-label': 'Remove photo', onclick: (e) => { e.stopPropagation(); setSlot(k, null); } }, icon('close')));
      }
    } else b.append(el('span', { class: 'zslot-empty', text: String(k + 1) }));
    slots.append(b);
  }

  const pool = $('zinePool');
  pool.innerHTML = '';
  if (!list.length) {
    pool.append(el('p', { class: 'note', text: 'No photos in this project yet. Take some in the booth, or add photos from this device there.' }));
    return;
  }
  if (L.strip) {
    for (const s of list) {
      pool.append(el('button', { type: 'button', class: 'zpool strip', title: new Date(s.takenAt).toLocaleString(), onclick: () => setSlot(activeSlot, { s: s.id }) }, s.thumb ? el('img', { src: thumbUrl(s.thumb), alt: '' }) : el('span', { text: 'card' })));
    }
  } else if (wantSlots) {
    for (const s of list) {
      for (let i = 0; i < s.shots.length; i++) {
        const b = el('button', { type: 'button', class: 'zpool', title: new Date(s.takenAt).toLocaleString(), onclick: () => setSlot(activeSlot, { s: s.id, i }) });
        pool.append(b);
        decodeBlob(`${s.id}:${i}`, s.shots[i]).then((img) => b.append(thumbCanvas(img, 96)));
      }
    }
  }
}

function setSlot(k, ref) {
  const z = Z();
  const page = z.pages[selected];
  const photos = [...page.photos];
  photos[k] = ref;
  const L = ZINE_LAYOUTS[page.layout];
  const want = L.strip ? 1 : L.photos;
  const clean = photos.slice(0, want);
  changeZine({ ...z, pages: z.pages.map((p, i) => (i === selected ? { ...p, photos: clean.map((r) => r || null) } : p)) }, { pages: [selected] });
  if (ref && k + 1 < want) activeSlot = k + 1;
  renderEditor();
}

// ── Export ──────────────────────────────────────────────────────

async function exportPages(dpi = EXPORT_DPI) {
  await ctx.loadFonts();
  const list = await sessions();
  const pages = [];
  for (let i = 0; i < PAGE_COUNT; i++) pages.push(await renderPage(i, dpi, list));
  return pages;
}

async function sheetJpeg() {
  const pages = await exportPages();
  const sheet = renderZineSheet(pages, { paper: Z().paper, dpi: EXPORT_DPI, guides: Z().guides, backdrop: Z().theme.backdrop });
  pages.forEach(releaseCanvas);
  const jpg = await canvasToJpeg(sheet, { dpi: EXPORT_DPI, quality: 0.92 });
  releaseCanvas(sheet);
  return jpg;
}

async function sheetPdf() {
  const jpg = await sheetJpeg();
  const pt = ZINE_PAPERS[Z().paper].pt;
  const pdf = buildPdf([{ jpeg: new Uint8Array(await jpg.arrayBuffer()), width: pt[0], height: pt[1] }], { title: `${P().name} zine` });
  return new File([pdf], `${slug(P().name)}-zine-print.pdf`, { type: 'application/pdf' });
}

async function busy(btn, fn) {
  btn.disabled = true;
  const label = btn.lastChild.textContent;
  btn.lastChild.textContent = 'working…';
  try {
    await fn();
  } catch (err) {
    ctx.toast(`Couldn't export the zine: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.lastChild.textContent = label;
  }
}

export function initZine(context) {
  ctx = context;
  ctx.projects.on('saved', () => visible && ($('zineSaved').textContent = 'saved ✓'));
  ctx.projects.on('sessions', () => visible && document.documentElement.dataset.workspace === 'zine' && showZine());
  for (const b of document.querySelectorAll('[data-zview]')) {
    b.onclick = () => {
      zview = b.dataset.zview;
      syncControls();
      if (zview === 'sheet') renderSheetPreview();
    };
  }
  $('zineGuides').onchange = () => changeZine({ ...Z(), guides: $('zineGuides').checked });
  $('zineNumbers').onchange = () => changeZine({ ...Z(), numbers: $('zineNumbers').checked });
  $('zineFill').onclick = async () => {
    const list = await sessions();
    if (!list.length) return ctx.toast('Take a few photos in the booth first.');
    changeZine(autoFillZine(Z(), list, { replace: true }));
    renderEditor();
    ctx.toast('Filled every page with this project’s photos.');
  };
  let textTimer;
  $('zineText').oninput = () => {
    const value = $('zineText').value;
    const i = selected;
    ctx.projects.updateZine({ ...Z(), pages: Z().pages.map((p, k) => (k === i ? { ...p, text: value } : p)) });
    clearTimeout(textTimer);
    textTimer = setTimeout(() => renderPages(i), 250);
  };
  $('zinePdf').onclick = () => busy($('zinePdf'), async () => saveFile(await sheetPdf()));
  $('zinePagesPdf').onclick = () =>
    busy($('zinePagesPdf'), async () => {
      const pages = await exportPages();
      const pt = zinePageSize(Z().paper, EXPORT_DPI).pt;
      const parts = [];
      for (const c of pages) {
        parts.push({ jpeg: new Uint8Array(await (await canvasToJpeg(c, { quality: 0.9 })).arrayBuffer()), width: pt[0], height: pt[1] });
        releaseCanvas(c);
      }
      await saveFile(new File([buildPdf(parts, { title: `${P().name} zine` })], `${slug(P().name)}-zine-pages.pdf`, { type: 'application/pdf' }));
    });
  $('zinePng').onclick = () => busy($('zinePng'), async () => saveFile(new File([await sheetJpeg()], `${slug(P().name)}-zine-sheet.jpg`, { type: 'image/jpeg' })));
  $('zinePrint').onclick = () =>
    busy($('zinePrint'), async () => {
      const file = await sheetPdf();
      if (isMobile && canShareFiles(file)) return shareFile(file, `${P().name} zine`);
      // The browser's PDF viewer prints at true size; remind people about scale.
      const url = URL.createObjectURL(file);
      const w = window.open(url, '_blank');
      if (!w) await saveFile(file);
      ctx.toast(`Print it landscape at 100% scale on ${ZINE_PAPERS[Z().paper].label} paper.`, 7000);
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    });
  document.addEventListener('zine:hide', () => (visible = false));
}
