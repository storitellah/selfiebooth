// Photo frames, drawn in code so they stay crisp at any print size.
// Each frame paints over the edges of one photo, inside `area`
// (the visible part of that photo), using the card's paper colour where a
// frame "cuts" the photo into a shape.

export const FRAME_GROUPS = [
  { id: 'classic', label: 'Classic' },
  { id: 'shape', label: 'Shapes' },
  { id: 'camera', label: 'Camera' },
  { id: 'deco', label: 'Ornate' },
];

export const FRAMES = [
  { id: 'hairline', group: 'classic', name: 'Hairline' },
  { id: 'double', group: 'classic', name: 'Double rule' },
  { id: 'mat', group: 'classic', name: 'Gallery mat' },
  { id: 'instant', group: 'classic', name: 'Instant print' },
  { id: 'border', group: 'classic', name: 'Bold border' },
  { id: 'inset', group: 'classic', name: 'Inset shadow' },
  { id: 'rounded', group: 'shape', name: 'Rounded' },
  { id: 'circle', group: 'shape', name: 'Circle' },
  { id: 'cameo', group: 'shape', name: 'Cameo oval' },
  { id: 'arch', group: 'shape', name: 'Arch' },
  { id: 'heart', group: 'shape', name: 'Heart' },
  { id: 'scallop', group: 'shape', name: 'Scalloped' },
  { id: 'film', group: 'camera', name: '35mm film' },
  { id: 'viewfinder', group: 'camera', name: 'Viewfinder' },
  { id: 'cinema', group: 'camera', name: 'Cinema bars' },
  { id: 'datestamp', group: 'camera', name: 'Date stamp' },
  { id: 'gold', group: 'deco', name: 'Gold leaf' },
  { id: 'deco', group: 'deco', name: 'Art deco' },
  { id: 'filigree', group: 'deco', name: 'Filigree' },
  { id: 'neon', group: 'deco', name: 'Neon' },
  { id: 'stitch', group: 'deco', name: 'Stitched' },
  { id: 'confetti', group: 'deco', name: 'Confetti' },
];

export const getFrame = (id) => FRAMES.find((f) => f.id === id) || null;

// ---------------------------------------------------------------------------

/** Rounded-rectangle sub-path (adds to the current path). */
function rrPath(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Rounded rectangle as a new path. */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  rrPath(ctx, x, y, w, h, r);
}

/** Fill everything inside `area` except the path drawn by `shape` with the paper colour. */
function maskOutside(ctx, area, paper, shape) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  shape(ctx);
  ctx.fillStyle = paper;
  ctx.fill('evenodd');
  ctx.restore();
}

function goldGradient(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#8a6a2a');
  g.addColorStop(0.25, '#f3d58b');
  g.addColorStop(0.5, '#b8913f');
  g.addColorStop(0.75, '#f7e2a6');
  g.addColorStop(1, '#9c7631');
  return g;
}

function heartShape(ctx, cx, cy, s) {
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.bezierCurveTo(cx - s * 0.95, cy - s * 0.18, cx - s * 0.5, cy - s * 0.95, cx, cy - s * 0.42);
  ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.95, cx + s * 0.95, cy - s * 0.18, cx, cy + s * 0.42);
  ctx.closePath();
}

function cornerFan(ctx, x, y, sx, sy, u, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = u * 0.012;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, u * 0.06 * i, 0, Math.PI / 2);
    ctx.stroke();
  }
  for (let a = 0; a <= 4; a++) {
    const t = (a / 4) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t) * u * 0.18, Math.sin(t) * u * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function curl(ctx, x, y, sx, sy, u, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = u * 0.01;
  ctx.beginPath();
  ctx.moveTo(0, u * 0.22);
  ctx.bezierCurveTo(0, u * 0.08, u * 0.02, u * 0.02, u * 0.1, u * 0.02);
  ctx.bezierCurveTo(u * 0.17, u * 0.02, u * 0.17, u * 0.1, u * 0.11, u * 0.1);
  ctx.bezierCurveTo(u * 0.07, u * 0.1, u * 0.07, u * 0.06, u * 0.1, u * 0.06);
  ctx.moveTo(u * 0.22, 0);
  ctx.bezierCurveTo(u * 0.08, 0, u * 0.02, u * 0.02, u * 0.02, u * 0.1);
  ctx.bezierCurveTo(u * 0.02, u * 0.17, u * 0.1, u * 0.17, u * 0.1, u * 0.11);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(u * 0.035, u * 0.035, u * 0.012, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/**
 * Draw frame `id` over the photo inside `area`.
 * opts: { paper, ink, date } — paper is the card colour (used for cut-out shapes),
 * ink the card's text colour, date a Date for the date-stamp frame.
 */
export function drawFrame(ctx, id, area, { paper = '#ffffff', ink = '#111111', date = new Date(), seed = 0 } = {}) {
  if (!id) return;
  const { x, y, w, h } = area;
  const u = Math.min(w, h);
  ctx.save();
  switch (id) {
    case 'hairline': {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = Math.max(1, u * 0.006);
      const i = u * 0.045;
      ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      break;
    }
    case 'double': {
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = Math.max(1, u * 0.005);
      for (const i of [u * 0.035, u * 0.055]) ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      break;
    }
    case 'mat': {
      const m = u * 0.07;
      maskOutside(ctx, area, '#fbfaf7', (c) => c.rect(x + m, y + m, w - m * 2, h - m * 2));
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = Math.max(1, u * 0.004);
      ctx.strokeRect(x + m, y + m, w - m * 2, h - m * 2);
      break;
    }
    case 'instant': {
      const m = u * 0.05;
      const b = u * 0.16;
      maskOutside(ctx, area, '#fdfcf8', (c) => c.rect(x + m, y + m, w - m * 2, h - m - b));
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x + m, y + h - b, w - m * 2, Math.max(1, u * 0.003));
      break;
    }
    case 'border': {
      ctx.strokeStyle = paper;
      ctx.lineWidth = u * 0.07;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, u * 0.008);
      const i = u * 0.035;
      ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      break;
    }
    case 'inset': {
      const g = (x0, y0, x1, y1) => {
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, 'rgba(0,0,0,0.38)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        return gr;
      };
      const d = u * 0.08;
      ctx.fillStyle = g(x, y, x, y + d);
      ctx.fillRect(x, y, w, d);
      ctx.fillStyle = g(x, y + h, x, y + h - d);
      ctx.fillRect(x, y + h - d, w, d);
      ctx.fillStyle = g(x, y, x + d, y);
      ctx.fillRect(x, y, d, h);
      ctx.fillStyle = g(x + w, y, x + w - d, y);
      ctx.fillRect(x + w - d, y, d, h);
      break;
    }
    case 'rounded': {
      const m = u * 0.03;
      maskOutside(ctx, area, paper, (c) => rrPath(c, x + m, y + m, w - m * 2, h - m * 2, u * 0.14));
      break;
    }
    case 'circle': {
      maskOutside(ctx, area, paper, (c) => {
        c.moveTo(x + w / 2 + u * 0.46, y + h / 2);
        c.arc(x + w / 2, y + h / 2, u * 0.46, 0, Math.PI * 2);
      });
      break;
    }
    case 'cameo': {
      maskOutside(ctx, area, paper, (c) => {
        c.moveTo(x + w / 2 + w * 0.44, y + h / 2);
        c.ellipse(x + w / 2, y + h / 2, w * 0.44, h * 0.45, 0, 0, Math.PI * 2);
      });
      ctx.strokeStyle = goldGradient(ctx, x, y, x + w, y + h);
      ctx.lineWidth = u * 0.018;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w * 0.44, h * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'arch': {
      const m = u * 0.05;
      const aw = w - m * 2;
      maskOutside(ctx, area, paper, (c) => {
        const r = aw / 2;
        const top = y + m + Math.min(r, (h - m * 2) * 0.5);
        c.moveTo(x + m, y + h - m);
        c.lineTo(x + m, top);
        c.arc(x + w / 2, top, r, Math.PI, 0);
        c.lineTo(x + w - m, y + h - m);
        c.closePath();
      });
      break;
    }
    case 'heart': {
      maskOutside(ctx, area, paper, (c) => heartShape(c, x + w / 2, y + h / 2 + u * 0.06, u * 0.62));
      break;
    }
    case 'scallop': {
      const m = u * 0.06;
      const n = Math.max(6, Math.round((w - m * 2) / (u * 0.09)));
      const ny = Math.max(6, Math.round((h - m * 2) / (u * 0.09)));
      const sx = (w - m * 2) / n;
      const sy = (h - m * 2) / ny;
      maskOutside(ctx, area, paper, (c) => {
        c.moveTo(x + m, y + m);
        for (let i = 0; i < n; i++) c.arc(x + m + sx * (i + 0.5), y + m, sx / 2, Math.PI, 0);
        for (let i = 0; i < ny; i++) c.arc(x + w - m, y + m + sy * (i + 0.5), sy / 2, -Math.PI / 2, Math.PI / 2);
        for (let i = n - 1; i >= 0; i--) c.arc(x + m + sx * (i + 0.5), y + h - m, sx / 2, 0, Math.PI);
        for (let i = ny - 1; i >= 0; i--) c.arc(x + m, y + m + sy * (i + 0.5), sy / 2, Math.PI / 2, (3 * Math.PI) / 2);
        c.closePath();
      });
      break;
    }
    case 'film': {
      const band = u * 0.11;
      ctx.fillStyle = '#121110';
      ctx.fillRect(x, y, w, band);
      ctx.fillRect(x, y + h - band, w, band);
      const hole = band * 0.42;
      const step = hole * 1.9;
      ctx.fillStyle = '#e9e4da';
      for (let px = x + step * 0.4; px < x + w - hole; px += step) {
        rr(ctx, px, y + (band - hole) / 2, hole, hole * 1.2 > band ? hole : hole * 1.15, hole * 0.2);
        ctx.fill();
        rr(ctx, px, y + h - band + (band - hole) / 2, hole, hole, hole * 0.2);
        ctx.fill();
      }
      ctx.fillStyle = '#e39a3b';
      ctx.font = `600 ${Math.round(band * 0.32)}px "DM Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`${(seed % 36) + 1}A   ▸   SAFETY FILM 400`, x + step * 0.4, y + h - band - band * 0.32);
      break;
    }
    case 'viewfinder': {
      const i = u * 0.06;
      const l = u * 0.12;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = Math.max(1.5, u * 0.012);
      ctx.lineCap = 'square';
      const corner = (cx, cy, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * l, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * l);
        ctx.stroke();
      };
      corner(x + i, y + i, 1, 1);
      corner(x + w - i, y + i, -1, 1);
      corner(x + i, y + h - i, 1, -1);
      corner(x + w - i, y + h - i, -1, -1);
      ctx.lineWidth = Math.max(1, u * 0.006);
      const c = u * 0.035;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - c, y + h / 2);
      ctx.lineTo(x + w / 2 + c, y + h / 2);
      ctx.moveTo(x + w / 2, y + h / 2 - c);
      ctx.lineTo(x + w / 2, y + h / 2 + c);
      ctx.stroke();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(x + i + u * 0.03, y + i + l + u * 0.06, u * 0.016, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = `600 ${Math.round(u * 0.045)}px "DM Mono", monospace`;
      ctx.textBaseline = 'middle';
      ctx.fillText('REC', x + i + u * 0.065, y + i + l + u * 0.062);
      break;
    }
    case 'cinema': {
      const bar = h * 0.11;
      ctx.fillStyle = '#050505';
      ctx.fillRect(x, y, w, bar);
      ctx.fillRect(x, y + h - bar, w, bar);
      break;
    }
    case 'datestamp': {
      const yy = String(date.getFullYear()).slice(2);
      const text = `'${yy}  ${date.getMonth() + 1}  ${date.getDate()}`;
      ctx.font = `700 ${Math.round(u * 0.075)}px "DM Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(255,120,30,0.9)';
      ctx.shadowBlur = u * 0.02;
      ctx.fillStyle = '#ffa53a';
      ctx.fillText(text, x + w - u * 0.06, y + h - u * 0.06);
      break;
    }
    case 'gold': {
      ctx.strokeStyle = goldGradient(ctx, x, y, x + w, y + h);
      ctx.lineWidth = u * 0.05;
      ctx.strokeRect(x + u * 0.025, y + u * 0.025, w - u * 0.05, h - u * 0.05);
      ctx.lineWidth = Math.max(1, u * 0.006);
      const i = u * 0.075;
      ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      break;
    }
    case 'deco': {
      const gold = goldGradient(ctx, x, y, x + w, y + h);
      ctx.strokeStyle = gold;
      ctx.lineWidth = Math.max(1, u * 0.008);
      for (const i of [u * 0.035, u * 0.055]) ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      const i = u * 0.055;
      cornerFan(ctx, x + i, y + i, 1, 1, u, gold);
      cornerFan(ctx, x + w - i, y + i, -1, 1, u, gold);
      cornerFan(ctx, x + i, y + h - i, 1, -1, u, gold);
      cornerFan(ctx, x + w - i, y + h - i, -1, -1, u, gold);
      break;
    }
    case 'filigree': {
      const col = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1, u * 0.005);
      const i = u * 0.05;
      ctx.strokeRect(x + i, y + i, w - i * 2, h - i * 2);
      curl(ctx, x + i, y + i, 1, 1, u, col);
      curl(ctx, x + w - i, y + i, -1, 1, u, col);
      curl(ctx, x + i, y + h - i, 1, -1, u, col);
      curl(ctx, x + w - i, y + h - i, -1, -1, u, col);
      break;
    }
    case 'neon': {
      const i = u * 0.06;
      for (const [col, blur, lw] of [
        ['rgba(255,64,160,0.9)', u * 0.05, u * 0.018],
        ['#ffd1ec', u * 0.01, u * 0.007],
      ]) {
        ctx.shadowColor = 'rgba(255,40,150,0.95)';
        ctx.shadowBlur = blur;
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        rr(ctx, x + i, y + i, w - i * 2, h - i * 2, u * 0.08);
        ctx.stroke();
      }
      break;
    }
    case 'stitch': {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = Math.max(1, u * 0.008);
      ctx.setLineDash([u * 0.03, u * 0.02]);
      const i = u * 0.045;
      rr(ctx, x + i, y + i, w - i * 2, h - i * 2, u * 0.04);
      ctx.stroke();
      break;
    }
    case 'confetti': {
      const colours = ['#ff5a5f', '#ffc53d', '#2ec4b6', '#5b8cff', '#ff8fd0', '#ffffff'];
      let s = 9 + seed * 13;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const band = u * 0.1;
      for (let k = 0; k < 70; k++) {
        const side = k % 4;
        const t = rnd();
        const d = rnd() * band;
        const px = side === 0 ? x + t * w : side === 1 ? x + w - d : side === 2 ? x + t * w : x + d;
        const py = side === 0 ? y + d : side === 1 ? y + t * h : side === 2 ? y + h - d : y + t * h;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = colours[k % colours.length];
        if (k % 3) ctx.fillRect(-u * 0.012, -u * 0.005, u * 0.024, u * 0.01);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, u * 0.008, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}
