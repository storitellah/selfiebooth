import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, TEMPLATE_GROUPS, STYLE_KEYS, getTemplate } from '../public/js/templates.js';
import { FORMATS, FORMAT_LIST, BACKDROPS, CAPTION_FONTS, cardLayout, cardOnSheet } from '../public/js/layout.js';
import { LOOKS } from '../public/js/filters.js';
import { STICKERS, STICKER_GROUPS } from '../public/js/stickers.js';
import { FRAMES } from '../public/js/frames.js';

test('there are lots of templates, with unique ids, in known groups', () => {
  assert.ok(TEMPLATES.length >= 100);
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
    for (const st of s.stickers || []) assert.ok(stickers.has(typeof st === 'string' ? st : st.id), `${t.id} sticker ${st}`);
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
