import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, TEMPLATE_GROUPS, STYLE_KEYS, getTemplate } from '../public/js/templates.js';
import { FORMATS, FORMAT_LIST, BACKDROPS, CAPTION_FONTS, cardLayout, cardOnSheet } from '../public/js/layout.js';
import { LOOKS } from '../public/js/filters.js';
import { STICKERS, STICKER_GROUPS } from '../public/js/stickers.js';
import { FRAMES } from '../public/js/frames.js';
import { ZINE_TEMPLATES, ZINE_LAYOUTS, IMPOSITION, PAGE_COUNT, createZine, autoFillZine, pruneZine, applyZineTemplate } from '../public/js/zine.js';

test('there are lots of templates, with unique ids, in known groups', () => {
  assert.ok(TEMPLATES.length >= 50);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length);
  const groups = new Set(TEMPLATE_GROUPS.map((g) => g.id));
  for (const t of TEMPLATES) {
    assert.ok(groups.has(t.group), `${t.id} group ${t.group}`);
    assert.equal(getTemplate(t.id), t);
  }
  for (const g of TEMPLATE_GROUPS) if (g.id !== 'all') assert.ok(TEMPLATES.some((t) => t.group === g.id), `empty group ${g.id}`);
});

test('every template only refers to things that exist', () => {
  const looks = new Set(LOOKS.map((l) => l.id));
  const stickers = new Set(STICKERS.map((s) => s.id));
  const frames = new Set(FRAMES.map((f) => f.id));
  for (const t of TEMPLATES) {
    const s = t.style;
    for (const k of Object.keys(s)) assert.ok(STYLE_KEYS.includes(k), `${t.id} unknown key ${k}`);
    assert.ok(FORMATS[s.format], `${t.id} format ${s.format}`);
    assert.ok(looks.has(s.look), `${t.id} look ${s.look}`);
    assert.ok(BACKDROPS[s.backdrop], `${t.id} backdrop ${s.backdrop}`);
    assert.ok(!s.frame || frames.has(s.frame), `${t.id} frame ${s.frame}`);
    assert.ok(!s.captionFont || CAPTION_FONTS[s.captionFont], `${t.id} font ${s.captionFont}`);
    for (const id of s.stickers || []) assert.ok(stickers.has(id), `${t.id} sticker ${id}`);
    assert.ok(Array.isArray(t.ideas) && t.ideas.length, `${t.id} has caption ideas`);
  }
});

test('every sticker sits on exactly one shelf', () => {
  const seen = STICKER_GROUPS.flatMap((g) => g.ids);
  assert.equal(new Set(seen).size, seen.length);
  assert.deepEqual([...seen].sort(), STICKERS.map((s) => s.id).sort());
});

test('card formats lay out their shots inside the card and fit the 4x6 sheet', () => {
  for (const F of FORMAT_LIST) {
    const L = cardLayout(F, 300);
    assert.equal(L.frames.length, F.shots, F.id);
    for (const f of L.frames) assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= L.W + 1 && f.y + f.h <= L.H + 1, F.id);
    const S = cardOnSheet(F, 300);
    assert.equal(S.W, 1200);
    assert.equal(S.H, 1800);
    assert.ok(S.x >= 0 && S.y >= 0 && S.x + S.w <= S.W + 1 && S.y + S.h <= S.H + 1, F.id);
  }
});

test('zine imposition uses every cell of the 4x2 sheet once', () => {
  assert.equal(IMPOSITION.length, PAGE_COUNT);
  assert.equal(new Set(IMPOSITION.map((p) => `${p.col},${p.row}`)).size, 8);
  for (const p of IMPOSITION) assert.equal(p.flip, p.row === 0);
});

test('zine templates have eight known layouts with a cover and a back', () => {
  for (const t of ZINE_TEMPLATES) {
    assert.equal(t.pages.length, PAGE_COUNT, t.id);
    for (const l of t.pages) assert.ok(ZINE_LAYOUTS[l], `${t.id} ${l}`);
    assert.ok(BACKDROPS[t.theme.backdrop] && CAPTION_FONTS[t.theme.font], t.id);
  }
});

test('auto-fill uses the project photos, and pruning drops deleted ones', () => {
  const sessions = [
    { id: 'b', takenAt: 2, shots: [1, 2, 3, 4] },
    { id: 'a', takenAt: 1, shots: [1, 2, 3, 4] },
  ];
  let zine = autoFillZine(createZine('party-recap', { title: 'Party' }), sessions);
  assert.equal(zine.pages[0].text, 'Party');
  const refs = zine.pages.flatMap((p) => p.photos);
  assert.ok(refs.length > 0);
  assert.deepEqual(zine.pages.find((p) => !ZINE_LAYOUTS[p.layout].strip && ZINE_LAYOUTS[p.layout].photos).photos[0], { s: 'a', i: 0 });
  for (const p of zine.pages) {
    const L = ZINE_LAYOUTS[p.layout];
    assert.equal(p.photos.length, L.strip ? 1 : L.photos, p.layout);
  }
  zine = pruneZine(zine, [sessions[0]]);
  assert.ok(zine.pages.flatMap((p) => p.photos).every((r) => r.s === 'b'));
  const swapped = applyZineTemplate(zine, 'minimal');
  assert.equal(swapped.template, 'minimal');
  assert.equal(swapped.pages[0].text, 'Party');
});
