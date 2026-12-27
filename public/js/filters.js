// Light-focused photo looks. The per-pixel maths (processPixels) is pure so it
// runs the same in the browser and in Node tests; glow, light leaks, vignettes
// and grain are layered on with canvas compositing in applyLook().

export const GROUPS = [
  { id: 'colour', label: 'Colour' },
  { id: 'bw', label: 'Black & White' },
  { id: 'white', label: 'White' },
  { id: 'snapseed', label: 'Snapseed-style' },
];

const DEFAULTS = {
  exposure: 0, // stops
  contrast: 1,
  saturation: 1,
  warmth: 0, // -1 cool … +1 warm
  tint: 0, // -1 magenta … +1 green
  fade: 0, // lifts blacks (0…1)
  highKey: 0, // pushes tones toward white (0…1)
  gamma: 1,
  mono: false,
  monoTone: null, // [r,g,b] multipliers for toned mono
  glow: 0, // bloom strength
  leak: null, // { color, x, y, alpha } light leak in 0…1 coords
  vignette: 0, // + darkens edges, - whitens edges
  spotlight: 0, // brightens centre
  grain: 0,
  shadows: 0, // -1 deepens … +1 opens up shadows
  highlights: 0, // -1 recovers … +1 brightens highlights
  vibrance: 0, // saturates muted colours more than vivid ones
  structure: 0, // local contrast / clarity (0…1)
  tonal: 0, // mid-tone local contrast (0…1)
  smooth: 0, // soft skin (0…1)
  edgeBlur: 0, // lens blur toward the edges (0…1)
  dust: 0, // film dust and scratches (0…1)
};

export const LOOKS = [
  // ── Colour: all about the light ──────────────────────────────
  { id: 'natural', group: 'colour', name: 'Natural Light', contrast: 1.06, saturation: 1.05, gamma: 0.97 },
  {
    id: 'golden',
    group: 'colour',
    name: 'Golden Hour',
    exposure: 0.15,
    warmth: 0.75,
    saturation: 1.1,
    contrast: 1.05,
    glow: 0.35,
    leak: { color: [255, 170, 60], x: 0.95, y: 0.05, alpha: 0.35 },
    vignette: 0.25,
  },
  { id: 'softglow', group: 'colour', name: 'Soft Glow', exposure: 0.25, contrast: 0.92, saturation: 0.92, warmth: 0.15, glow: 0.65, fade: 0.04 },
  {
    id: 'sunlit',
    group: 'colour',
    name: 'Sunlit Film',
    exposure: 0.1,
    warmth: 0.45,
    tint: 0.08,
    contrast: 1.04,
    saturation: 0.95,
    fade: 0.1,
    leak: { color: [255, 110, 50], x: 0.02, y: 0.35, alpha: 0.4 },
    grain: 0.06,
  },
  { id: 'window', group: 'colour', name: 'Window Light', exposure: 0.2, warmth: -0.35, contrast: 1.1, saturation: 0.9, glow: 0.25, spotlight: 0.2 },
  { id: 'polaroid', group: 'colour', name: 'Faded Polaroid', warmth: 0.25, tint: 0.15, contrast: 0.88, saturation: 0.8, fade: 0.16, vignette: 0.3, grain: 0.05 },
  { id: 'neon', group: 'colour', name: 'Neon Night', exposure: -0.05, warmth: -0.2, tint: -0.35, contrast: 1.18, saturation: 1.3, glow: 0.4, vignette: 0.45 },
  { id: 'flash', group: 'colour', name: 'Disposable Flash', exposure: 0.12, contrast: 1.22, saturation: 1.15, warmth: 0.1, spotlight: 0.3, vignette: 0.4, grain: 0.09 },
  { id: 'pastel', group: 'colour', name: 'Pastel Dream', exposure: 0.3, contrast: 0.86, saturation: 0.7, warmth: 0.08, tint: -0.1, fade: 0.18, glow: 0.3 },
  { id: 'chrome', group: 'colour', name: 'Retro Chrome', contrast: 1.16, saturation: 1.28, warmth: 0.2, gamma: 0.96, vignette: 0.2, grain: 0.04 },
  { id: 'lomo', group: 'colour', name: 'Lomo Pop', contrast: 1.28, saturation: 1.38, warmth: 0.05, tint: 0.06, vignette: 0.75, grain: 0.06 },
  { id: 'rose', group: 'colour', name: 'Rose Light', exposure: 0.15, warmth: 0.3, tint: -0.28, saturation: 0.95, glow: 0.45, fade: 0.06 },
  { id: 'seventies', group: 'colour', name: '70s Summer', warmth: 0.6, tint: 0.12, contrast: 0.95, saturation: 0.85, fade: 0.14, leak: { color: [255, 140, 60], x: 0.9, y: 0.9, alpha: 0.3 }, grain: 0.07 },
  { id: 'cool', group: 'colour', name: 'Blue Hour', exposure: 0.05, warmth: -0.6, tint: -0.05, contrast: 1.08, saturation: 0.9, glow: 0.3, vignette: 0.35 },

  // ── Black & white ────────────────────────────────────────────
  { id: 'classic', group: 'bw', name: 'Classic Mono', mono: true, contrast: 1.12, grain: 0.04 },
  { id: 'noir', group: 'bw', name: 'Noir Spotlight', mono: true, contrast: 1.45, exposure: -0.1, spotlight: 0.45, vignette: 0.7, grain: 0.07 },
  { id: 'silver', group: 'bw', name: 'Silver Screen', mono: true, exposure: 0.15, contrast: 1.0, glow: 0.5, fade: 0.06, grain: 0.05 },
  { id: 'sepia', group: 'bw', name: 'Sepia Lamp', mono: true, monoTone: [1.08, 0.94, 0.74], contrast: 1.05, fade: 0.08, vignette: 0.4, grain: 0.06 },
  { id: 'grit', group: 'bw', name: 'Hard Light', mono: true, contrast: 1.7, gamma: 1.05, grain: 0.12 },
  { id: 'matte', group: 'bw', name: 'Matte Mono', mono: true, contrast: 0.94, fade: 0.2, grain: 0.05 },
  { id: 'selenium', group: 'bw', name: 'Cool Selenium', mono: true, monoTone: [0.92, 0.97, 1.1], contrast: 1.15, vignette: 0.3, grain: 0.04 },
  { id: 'tintype', group: 'bw', name: 'Tintype', mono: true, monoTone: [1.02, 0.96, 0.84], contrast: 1.32, fade: 0.05, vignette: 0.85, grain: 0.11 },

  // ── White: bright, high-key, almost paper-white ──────────────
  { id: 'highkey', group: 'white', name: 'High-Key White', mono: true, exposure: 0.5, highKey: 0.55, contrast: 1.05, vignette: -0.45 },
  { id: 'porcelain', group: 'white', name: 'Porcelain', saturation: 0.35, exposure: 0.55, highKey: 0.6, contrast: 0.95, glow: 0.45, vignette: -0.35 },
  { id: 'ghost', group: 'white', name: 'Ghost White', mono: true, exposure: 0.8, highKey: 0.85, contrast: 1.35, vignette: -0.6 },
  { id: 'cloud', group: 'white', name: 'Cloud Nine', saturation: 0.8, exposure: 0.6, highKey: 0.5, glow: 0.5, vignette: -0.4 },
  { id: 'paperwhite', group: 'white', name: 'Paper White', mono: true, exposure: 0.65, highKey: 0.7, contrast: 1.2, grain: 0.05, vignette: -0.5 },
  { id: 'milk', group: 'white', name: 'Milk Glass', saturation: 0.55, warmth: 0.1, exposure: 0.45, highKey: 0.45, glow: 0.7, fade: 0.12, vignette: -0.5 },

  // ── Snapseed-style: inspired by the classic mobile editing presets ──
  { id: 'ss-portrait', group: 'snapseed', name: 'Portrait', exposure: 0.12, warmth: 0.15, smooth: 0.45, glow: 0.15, vibrance: 0.1, contrast: 1.02, highlights: -0.25 },
  { id: 'ss-smooth', group: 'snapseed', name: 'Smooth', exposure: 0.08, contrast: 0.96, smooth: 0.65, glow: 0.1 },
  { id: 'ss-pop', group: 'snapseed', name: 'Pop', vibrance: 0.5, contrast: 1.12, structure: 0.25 },
  { id: 'ss-accentuate', group: 'snapseed', name: 'Accentuate', contrast: 1.1, structure: 0.35, vibrance: 0.2, shadows: 0.3 },
  { id: 'ss-fadedglow', group: 'snapseed', name: 'Faded Glow', fade: 0.12, glow: 0.45, warmth: 0.2, contrast: 0.92, saturation: 0.9 },
  { id: 'ss-morning', group: 'snapseed', name: 'Morning', exposure: 0.2, warmth: -0.25, tint: -0.05, contrast: 0.94, fade: 0.06, glow: 0.2 },
  { id: 'ss-bright', group: 'snapseed', name: 'Bright', exposure: 0.3, shadows: 0.45, vibrance: 0.25, contrast: 1.02 },
  { id: 'ss-fineart', group: 'snapseed', name: 'Fine Art', saturation: 0.55, warmth: 0.1, contrast: 0.9, fade: 0.1, structure: 0.2, vignette: 0.25 },
  { id: 'ss-push', group: 'snapseed', name: 'Push', contrast: 1.3, saturation: 1.25, structure: 0.3, vignette: 0.45 },
  { id: 'ss-structure', group: 'snapseed', name: 'Structure', structure: 0.75, contrast: 1.05, vibrance: 0.1 },
  { id: 'ss-silhouette', group: 'snapseed', name: 'Silhouette', contrast: 1.55, gamma: 1.3, saturation: 1.2, shadows: -0.7, vignette: 0.3 },
  { id: 'ss-drama', group: 'snapseed', name: 'Drama', structure: 0.9, saturation: 0.7, contrast: 1.2, exposure: -0.1, highlights: -0.45, vignette: 0.5 },
  { id: 'ss-hdr', group: 'snapseed', name: 'HDR Scape', structure: 0.8, tonal: 0.3, vibrance: 0.4, shadows: 0.55, highlights: -0.55, contrast: 1.05 },
  { id: 'ss-glamour', group: 'snapseed', name: 'Glamour Glow', glow: 0.65, warmth: 0.25, exposure: 0.1, smooth: 0.25, saturation: 0.9 },
  { id: 'ss-tonal', group: 'snapseed', name: 'Tonal Contrast', tonal: 0.85, contrast: 1.05, saturation: 0.95 },
  { id: 'ss-retrolux', group: 'snapseed', name: 'Retrolux', warmth: 0.35, tint: 0.12, fade: 0.12, contrast: 1.1, saturation: 0.85, leak: { color: [255, 120, 70], x: 0.85, y: 0.15, alpha: 0.4 }, dust: 0.5, vignette: 0.4, grain: 0.06 },
  { id: 'ss-grainy', group: 'snapseed', name: 'Grainy Film', grain: 0.17, fade: 0.08, saturation: 0.7, contrast: 1.08 },
  { id: 'ss-vintage', group: 'snapseed', name: 'Vintage', warmth: 0.4, tint: 0.05, fade: 0.15, saturation: 0.75, vignette: 0.5, grain: 0.05 },
  { id: 'ss-grunge', group: 'snapseed', name: 'Grunge', structure: 0.6, saturation: 0.6, warmth: 0.2, tint: 0.1, grain: 0.12, vignette: 0.6, dust: 0.3, contrast: 1.15 },
  { id: 'ss-lensblur', group: 'snapseed', name: 'Lens Blur', edgeBlur: 0.85, vignette: 0.2, vibrance: 0.1 },
  { id: 'ss-noir', group: 'snapseed', name: 'Noir Wash', mono: true, contrast: 1.35, structure: 0.4, glow: 0.2, vignette: 0.6, grain: 0.08, exposure: 0.05 },
  { id: 'ss-bwcontrast', group: 'snapseed', name: 'B&W Contrast', mono: true, structure: 0.5, contrast: 1.3 },
].map((l) => ({ ...DEFAULTS, ...l }));

export function getLook(id) {
  return LOOKS.find((l) => l.id === id) || LOOKS[0];
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Build 256-entry lookup tables for the tone stages of a look. */
export function buildTables(look) {
  const gain = 2 ** look.exposure;
  const w = look.warmth * 0.09;
  const t = look.tint * 0.06;
  const chanShift = [w, t, -w];
  const pre = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const post = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const tone = look.monoTone || [1, 1, 1];
  const hk = 1 + look.highKey * 4;
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    for (let c = 0; c < 3; c++) {
      pre[c][i] = Math.round(clamp01(v * gain + chanShift[c] * (0.4 + v)) * 255);
    }
    let p = v ** look.gamma;
    p = (p - 0.5) * look.contrast + 0.5;
    p = clamp01(p);
    if (look.shadows) p = clamp01(p + look.shadows * 0.6 * p * (1 - p) ** 2);
    if (look.highlights) p = clamp01(p + look.highlights * 0.6 * p * p * (1 - p));
    if (look.highKey > 0) p = 1 - (1 - p) ** hk;
    p = look.fade + p * (1 - look.fade);
    for (let c = 0; c < 3; c++) {
      // Toning: shadows/mids take the tone, highlights stay neutral.
      const toned = look.monoTone ? p * tone[c] + (1 - tone[c]) * p * p : p;
      post[c][i] = Math.round(clamp01(toned) * 255);
    }
  }
  return { pre, post };
}

/** In-place colour/tone grade on RGBA pixel data. */
export function processPixels(data, look, tables = buildTables(look)) {
  const { pre, post } = tables;
  const [pr, pg, pb] = pre;
  const [qr, qg, qb] = post;
  const sat0 = look.mono ? 0 : look.saturation;
  const vib = look.mono ? 0 : look.vibrance || 0;
  for (let i = 0; i < data.length; i += 4) {
    let r = pr[data[i]];
    let g = pg[data[i + 1]];
    let b = pb[data[i + 2]];
    let sat = sat0;
    if (vib) {
      const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
      const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
      sat *= 1 + vib * (1 - (mx - mn) / 255);
    }
    if (sat !== 1) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;
      r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
      g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
      b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
    }
    data[i] = qr[r];
    data[i + 1] = qg[g];
    data[i + 2] = qb[b];
  }
  return data;
}

/** Small deterministic PRNG so grain is identical between preview & export. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function addGrain(data, amount, seed = 7) {
  if (!amount) return data;
  const rnd = mulberry32(seed);
  const strength = amount * 255;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rnd() + rnd() - 1) * strength;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Canvas layer (browser only)

function makeCanvas(w, h) {
  // A plain canvas works everywhere (OffscreenCanvas 2D is missing on older Safari).
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const tableCache = new Map();
function tablesFor(look) {
  if (!tableCache.has(look.id)) tableCache.set(look.id, buildTables(look));
  return tableCache.get(look.id);
}

let scratch = null;
let mid = null;
function blurred(src, w, h) {
  // Cheap, portable blur: repeatedly downscale, then scale back up smoothly.
  const sw = Math.max(4, Math.round(w / 24));
  const sh = Math.max(4, Math.round(h / 24));
  const mw = Math.max(8, Math.round(w / 6));
  const mh = Math.max(8, Math.round(h / 6));
  if (!scratch || scratch.width !== sw || scratch.height !== sh) scratch = makeCanvas(sw, sh);
  if (!mid || mid.width !== mw || mid.height !== mh) mid = makeCanvas(mw, mh);
  const mctx = mid.getContext('2d');
  mctx.clearRect(0, 0, mw, mh);
  mctx.imageSmoothingQuality = 'high';
  mctx.drawImage(src, 0, 0, mid.width, mid.height);
  const sctx = scratch.getContext('2d');
  sctx.imageSmoothingQuality = 'high';
  sctx.clearRect(0, 0, sw, sh);
  sctx.drawImage(mid, 0, 0, sw, sh);
  return scratch;
}

let full = null;
/** A blurred copy of `src` at full size, with a blur radius of about w * `fraction`. */
function blurredFull(src, w, h, fraction) {
  const k = Math.max(2, Math.round(w * fraction));
  const sw = Math.max(4, Math.round(w / k));
  const sh = Math.max(4, Math.round(h / k));
  const small = makeCanvas(sw, sh);
  const sctx = small.getContext('2d');
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(src, 0, 0, w, h, 0, 0, sw, sh);
  if (!full || full.width !== w || full.height !== h) full = makeCanvas(w, h);
  const fctx = full.getContext('2d', { willReadFrequently: true });
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = 'high';
  fctx.clearRect(0, 0, w, h);
  fctx.drawImage(small, 0, 0, w, h);
  small.width = small.height = 0;
  return full;
}

/**
 * Local-contrast passes on RGBA data, given a blurred copy of the same pixels.
 * structure: everything; tonal: weighted toward the mid-tones; smooth: blends
 * toward the blur where the image is already smooth (keeps edges crisp).
 */
export function localContrast(data, blur, { structure = 0, tonal = 0, smooth = 0 }) {
  for (let i = 0; i < data.length; i += 4) {
    const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const mid = 4 * l * (1 - l);
    let k = structure * 1.6 + tonal * 2.2 * mid;
    if (smooth) {
      const d = Math.abs(data[i] - blur[i]) + Math.abs(data[i + 1] - blur[i + 1]) + Math.abs(data[i + 2] - blur[i + 2]);
      const flat = d < 60 ? 1 - d / 60 : 0;
      k -= smooth * 0.85 * flat;
    }
    if (!k) continue;
    for (let c = 0; c < 3; c++) {
      const v = data[i + c] + (data[i + c] - blur[i + c]) * k;
      data[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  return data;
}

function drawDust(ctx, w, h, amount, seed) {
  const rnd = mulberry32(seed * 31 + 5);
  const unit = Math.min(w, h);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255,250,235,0.55)';
  ctx.strokeStyle = 'rgba(255,250,235,0.35)';
  for (let i = 0; i < Math.round(40 * amount); i++) {
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h, unit * (0.001 + rnd() * 0.004), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = Math.max(1, unit * 0.0015);
  for (let i = 0; i < Math.round(5 * amount); i++) {
    const x = rnd() * w;
    ctx.beginPath();
    ctx.moveTo(x, rnd() * h * 0.3);
    ctx.lineTo(x + (rnd() - 0.5) * unit * 0.05, h * (0.6 + rnd() * 0.4));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Apply a look to whatever is currently drawn on `ctx` inside (0,0,w,h).
 * `seed` keeps grain stable for the same photo.
 */
export function applyLook(ctx, w, h, look, { seed = 1 } = {}) {
  const canvas = ctx.canvas;
  const img = ctx.getImageData(0, 0, w, h);
  processPixels(img.data, look, tablesFor(look));
  if (look.structure || look.tonal || look.smooth) {
    ctx.putImageData(img, 0, 0);
    const radius = look.smooth && !look.structure && !look.tonal ? 1 / 140 : 1 / 45;
    const blur = blurredFull(canvas, w, h, radius).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    localContrast(img.data, blur, look);
  }
  addGrain(img.data, look.grain * 0.35, seed);
  ctx.putImageData(img, 0, 0);

  ctx.save();
  if (look.glow > 0) {
    const soft = blurred(canvas, w, h);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = look.glow * 0.75;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(soft, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (look.spotlight > 0) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.55);
    g.addColorStop(0, `rgba(255,255,255,${look.spotlight * 0.35})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (look.leak) {
    const { color, x, y, alpha } = look.leak;
    const r = Math.max(w, h) * 0.75;
    const g = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, r);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(0.45, `rgba(${color},${alpha * 0.35})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (look.edgeBlur > 0) {
    // Lens blur: a soft copy that fades in toward the edges, keeping faces sharp.
    const soft = blurredFull(canvas, w, h, 1 / 60);
    const sctx = soft.getContext('2d');
    const g = sctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.22, w / 2, h * 0.45, Math.hypot(w, h) * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${Math.min(1, look.edgeBlur)})`);
    sctx.globalCompositeOperation = 'destination-in';
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    sctx.globalCompositeOperation = 'source-over';
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(soft, 0, 0);
  }
  if (look.dust > 0) drawDust(ctx, w, h, look.dust, seed);
  if (look.vignette) {
    const dark = look.vignette > 0;
    const a = Math.abs(look.vignette);
    const rgb = dark ? '0,0,0' : '255,255,255';
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
