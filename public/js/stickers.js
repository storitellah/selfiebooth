// Fun die-cut stickers drawn with canvas paths, so they look identical on
// every device and print crisply at any size.
//
// Each sticker draws itself centred on (0,0) inside a 100 x 100 box.

import { mulberry32 } from './filters.js';

const FONT = '"Fraunces", Georgia, serif';

function star(ctx, points, outer, inner, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = rot + (i * Math.PI) / points;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function heartPath(ctx, s = 1, dx = 0, dy = 0) {
  ctx.beginPath();
  ctx.moveTo(dx, dy + 34 * s);
  ctx.bezierCurveTo(dx - 52 * s, dy + 2 * s, dx - 38 * s, dy - 44 * s, dx, dy - 20 * s);
  ctx.bezierCurveTo(dx + 38 * s, dy - 44 * s, dx + 52 * s, dy + 2 * s, dx, dy + 34 * s);
  ctx.closePath();
}

function shine(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.6, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function badge(ctx, text, bg, fg, { w = 92, h = 46, r = 23, rot = 0 } = {}) {
  ctx.save();
  ctx.rotate(rot);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = h * 0.62;
  ctx.font = `italic 800 ${size}px ${FONT}`;
  while (ctx.measureText(text).width > w * 0.84 && size > 8) {
    size -= 1;
    ctx.font = `italic 800 ${size}px ${FONT}`;
  }
  ctx.fillText(text, 0, h * 0.04);
  ctx.restore();
}

export const STICKERS = [
  {
    id: 'heart',
    name: 'Heart',
    draw(ctx) {
      heartPath(ctx, 1.15, 0, 4);
      ctx.fillStyle = '#ff4f8b';
      ctx.fill();
      shine(ctx, -20, -14, 9);
    },
  },
  {
    id: 'star',
    name: 'Star',
    draw(ctx) {
      star(ctx, 5, 48, 21);
      ctx.fillStyle = '#ffc928';
      ctx.fill();
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.arc(-9, -2, 4, 0, Math.PI * 2);
      ctx.arc(9, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 4, 8, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    },
  },
  {
    id: 'sparkles',
    name: 'Sparkles',
    draw(ctx) {
      const sp = (x, y, r, c) => {
        ctx.save();
        ctx.translate(x, y);
        star(ctx, 4, r, r * 0.28, 0);
        ctx.fillStyle = c;
        ctx.fill();
        ctx.restore();
      };
      sp(-8, 6, 40, '#ffd84d');
      sp(28, -26, 20, '#ff8fc7');
      sp(30, 30, 14, '#8fd8ff');
    },
  },
  {
    id: 'crown',
    name: 'Crown',
    top: true,
    draw(ctx) {
      ctx.fillStyle = '#ffc928';
      ctx.beginPath();
      ctx.moveTo(-46, 28);
      ctx.lineTo(-46, -18);
      ctx.lineTo(-24, 4);
      ctx.lineTo(0, -32);
      ctx.lineTo(24, 4);
      ctx.lineTo(46, -18);
      ctx.lineTo(46, 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2a900';
      ctx.fillRect(-46, 18, 92, 10);
      for (const [x, y, c] of [
        [-46, -22, '#ff4f8b'],
        [0, -36, '#7b5cff'],
        [46, -22, '#3ec7ff'],
      ]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff4f8b';
      ctx.beginPath();
      ctx.arc(0, 8, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    draw(ctx) {
      const colours = ['#ff5a5f', '#ff9f1c', '#ffd23f', '#3ecf8e', '#3ec7ff', '#8f6bff'];
      ctx.lineWidth = 8;
      colours.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(0, 18, 44 - i * 7.5, Math.PI, 0);
        ctx.stroke();
      });
      ctx.fillStyle = '#fff';
      for (const x of [-34, 34]) {
        ctx.beginPath();
        ctx.arc(x - 8, 22, 10, 0, Math.PI * 2);
        ctx.arc(x + 6, 20, 12, 0, Math.PI * 2);
        ctx.arc(x + 1, 12, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    draw(ctx) {
      const wing = (sx, top, c) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(sx * 24, top ? -14 : 18, top ? 24 : 17, top ? 30 : 20, sx * (top ? 0.5 : -0.4), 0, Math.PI * 2);
        ctx.fill();
      };
      wing(-1, true, '#b06bff');
      wing(1, true, '#b06bff');
      wing(-1, false, '#ff8fc7');
      wing(1, false, '#ff8fc7');
      ctx.fillStyle = '#fff3a8';
      for (const [x, y] of [
        [-26, -16],
        [26, -16],
        [-18, 20],
        [18, 20],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.ellipse(0, 2, 5, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2, -28);
      ctx.quadraticCurveTo(-10, -44, -18, -44);
      ctx.moveTo(2, -28);
      ctx.quadraticCurveTo(10, -44, 18, -44);
      ctx.stroke();
    },
  },
  {
    id: 'flower',
    name: 'Flower',
    draw(ctx) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.ellipse(0, -27, 12, 21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#ffd1e6';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.ellipse(0, -27, 12, 21, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ffc928';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'bow',
    name: 'Bow',
    top: true,
    draw(ctx) {
      ctx.fillStyle = '#ff6fae';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * 20, -36, s * 52, -30, s * 46, 0);
        ctx.bezierCurveTo(s * 52, 30, s * 20, 36, 0, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(s * 4, 6);
        ctx.lineTo(s * 26, 44);
        ctx.lineTo(s * 14, 40);
        ctx.lineTo(s * 8, 48);
        ctx.lineTo(s * 0, 10);
        ctx.fill();
      }
      ctx.fillStyle = '#e04c8e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      shine(ctx, -28, -10, 6);
      shine(ctx, 22, -10, 6);
    },
  },
  {
    id: 'cloud',
    name: 'Happy cloud',
    draw(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-24, 8, 20, 0, Math.PI * 2);
      ctx.arc(0, -6, 26, 0, Math.PI * 2);
      ctx.arc(26, 6, 20, 0, Math.PI * 2);
      ctx.rect(-24, 6, 50, 22);
      ctx.fill();
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath();
      ctx.arc(-24, 8, 20, 0, Math.PI * 2);
      ctx.arc(0, -6, 26, 0, Math.PI * 2);
      ctx.arc(26, 6, 20, 0, Math.PI * 2);
      ctx.rect(-24, 6, 50, 22);
      ctx.globalAlpha = 0.35;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.arc(-9, 4, 3.5, 0, Math.PI * 2);
      ctx.arc(9, 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8fb5';
      ctx.beginPath();
      ctx.arc(-17, 12, 4.5, 0, Math.PI * 2);
      ctx.arc(17, 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 9, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
  },
  {
    id: 'lollipop',
    name: 'Lollipop',
    draw(ctx) {
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(-3.5, 6, 7, 44);
      ctx.fillStyle = '#ff6fae';
      ctx.beginPath();
      ctx.arc(0, -14, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t < 5.5 * Math.PI; t += 0.1) {
        const r = 2 + t * 1.55;
        ctx.lineTo(Math.cos(t) * r, -14 + Math.sin(t) * r);
      }
      ctx.stroke();
    },
  },
  {
    id: 'icecream',
    name: 'Ice cream',
    draw(ctx) {
      ctx.fillStyle = '#e8a85c';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.lineTo(0, 50);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c6843b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.lineTo(8, 36);
      ctx.moveTo(14, 8);
      ctx.lineTo(-8, 36);
      ctx.stroke();
      ctx.fillStyle = '#ffb3d1';
      ctx.beginPath();
      ctx.arc(-12, -6, 16, 0, Math.PI * 2);
      ctx.arc(12, -6, 16, 0, Math.PI * 2);
      ctx.arc(0, -26, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8394d';
      ctx.beginPath();
      ctx.arc(2, -46, 7, 0, Math.PI * 2);
      ctx.fill();
      const sprinkles = ['#3ec7ff', '#ffd23f', '#8f6bff', '#3ecf8e'];
      sprinkles.forEach((c, i) => {
        ctx.save();
        ctx.translate(-14 + i * 9, -18 + (i % 2) * 12);
        ctx.rotate(i);
        ctx.fillStyle = c;
        ctx.fillRect(-4, -1.5, 8, 3);
        ctx.restore();
      });
    },
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    draw(ctx) {
      ctx.fillStyle = '#ff4d5e';
      ctx.beginPath();
      ctx.moveTo(0, 46);
      ctx.bezierCurveTo(-46, 10, -40, -26, 0, -22);
      ctx.bezierCurveTo(40, -26, 46, 10, 0, 46);
      ctx.fill();
      ctx.fillStyle = '#fff3a8';
      for (const [x, y] of [
        [-16, -6],
        [0, -8],
        [16, -6],
        [-10, 10],
        [10, 10],
        [0, 26],
        [-20, 6],
        [20, 6],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, 2.2, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(0, -24);
      star(ctx, 5, 20, 8, Math.PI / 2);
      ctx.fillStyle = '#3ecf6e';
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'balloon',
    name: 'Balloons',
    draw(ctx) {
      const b = (x, y, c, rot) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(0, 0, 19, 23, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4, 24);
        ctx.lineTo(4, 24);
        ctx.lineTo(0, 19);
        ctx.fill();
        shine(ctx, -7, -9, 5);
        ctx.restore();
      };
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 8);
      ctx.quadraticCurveTo(-6, 30, 0, 46);
      ctx.moveTo(20, 2);
      ctx.quadraticCurveTo(6, 30, 0, 46);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 46);
      ctx.stroke();
      b(-20, -12, '#ff5f8f', -0.25);
      b(22, -18, '#3ec7ff', 0.25);
      b(0, -28, '#ffc928', 0);
    },
  },
  {
    id: 'cake',
    name: 'Cake',
    draw(ctx) {
      ctx.fillStyle = '#ffd1e3';
      ctx.fillRect(-36, -2, 72, 40);
      ctx.fillStyle = '#ff6fae';
      ctx.beginPath();
      ctx.moveTo(-38, -4);
      for (let x = -38; x <= 38; x += 12.6) ctx.quadraticCurveTo(x + 6.3, 14, x + 12.6, -4);
      ctx.lineTo(38, -10);
      ctx.lineTo(-38, -10);
      ctx.fill();
      ctx.fillStyle = '#fff6d6';
      ctx.fillRect(-40, 34, 80, 8);
      for (const [x, c] of [
        [-18, '#3ec7ff'],
        [0, '#ffc928'],
        [18, '#8f6bff'],
      ]) {
        ctx.fillStyle = c;
        ctx.fillRect(x - 3, -30, 6, 20);
        ctx.fillStyle = '#ff9d2e';
        ctx.beginPath();
        ctx.ellipse(x, -37, 4.5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'partyhat',
    name: 'Party hat',
    top: true,
    draw(ctx) {
      ctx.save();
      ctx.rotate(0.18);
      ctx.fillStyle = '#8f6bff';
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(30, 34);
      ctx.lineTo(-30, 34);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 7;
      for (let y = -30; y < 40; y += 18) {
        ctx.beginPath();
        ctx.moveTo(-40, y + 14);
        ctx.lineTo(40, y - 6);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#ff5f8f';
      ctx.beginPath();
      ctx.arc(0, -44, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3ec7ff';
      ctx.fillRect(-34, 30, 68, 9);
      ctx.restore();
    },
  },
  {
    id: 'gift',
    name: 'Gift',
    draw(ctx) {
      ctx.fillStyle = '#3ecf6e';
      ctx.fillRect(-36, -12, 72, 52);
      ctx.fillStyle = '#2fb25b';
      ctx.fillRect(-40, -24, 80, 16);
      ctx.fillStyle = '#ff5f8f';
      ctx.fillRect(-7, -24, 14, 64);
      ctx.beginPath();
      ctx.ellipse(-14, -30, 14, 8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(14, -30, 14, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'ring',
    name: 'Ring',
    draw(ctx) {
      ctx.strokeStyle = '#f2c14e';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 16, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#bfefff';
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.lineTo(18, -22);
      ctx.lineTo(26, -12);
      ctx.lineTo(0, 14);
      ctx.lineTo(-26, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e9fbff';
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.lineTo(-6, -12);
      ctx.lineTo(0, 14);
      ctx.lineTo(-26, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      star(ctx, 4, 9, 2.5, 0);
      ctx.fill();
      ctx.save();
      ctx.translate(26, -36);
      star(ctx, 4, 10, 2.8, 0);
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'sun',
    name: 'Sunshine',
    draw(ctx) {
      ctx.fillStyle = '#ffb02e';
      star(ctx, 12, 48, 34, 0);
      ctx.fill();
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(-20, -9, 15, 7);
      ctx.fillRect(5, -9, 15, 7);
      ctx.fillRect(-5, -8, 10, 3);
      ctx.strokeStyle = '#3a2a1c';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 6, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
  },
  {
    id: 'moon',
    name: 'Moon',
    draw(ctx) {
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0.35 * Math.PI, 1.65 * Math.PI);
      ctx.arc(16, -6, 32, 1.5 * Math.PI, 0.6 * Math.PI, true);
      ctx.fill();
      ctx.fillStyle = '#fff3b8';
      ctx.save();
      ctx.translate(32, 22);
      star(ctx, 5, 11, 5);
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'ghost',
    name: 'Ghost',
    draw(ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-32, 40);
      ctx.lineTo(-32, -8);
      ctx.arc(0, -8, 32, Math.PI, 0);
      ctx.lineTo(32, 40);
      for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(24 - k * 16, 30, 16 - k * 16, 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2a2630';
      ctx.beginPath();
      ctx.ellipse(-11, -10, 5, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(11, -10, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 10, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb3cf';
      ctx.beginPath();
      ctx.arc(-20, 2, 4, 0, Math.PI * 2);
      ctx.arc(20, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    draw(ctx) {
      ctx.fillStyle = '#ff8a1e';
      for (const [x, rx] of [
        [-20, 20],
        [20, 20],
        [0, 22],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, 8, rx, 32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#5a8f2e';
      ctx.fillRect(-4, -34, 8, 14);
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.moveTo(-20, -2);
      ctx.lineTo(-10, -12);
      ctx.lineTo(-4, 0);
      ctx.moveTo(20, -2);
      ctx.lineTo(10, -12);
      ctx.lineTo(4, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-22, 14);
      ctx.quadraticCurveTo(0, 36, 22, 14);
      ctx.quadraticCurveTo(0, 24, -22, 14);
      ctx.fill();
    },
  },
  {
    id: 'snowflake',
    name: 'Snowflake',
    draw(ctx) {
      ctx.strokeStyle = '#7fd3ff';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -44);
        ctx.moveTo(0, -26);
        ctx.lineTo(-12, -36);
        ctx.moveTo(0, -26);
        ctx.lineTo(12, -36);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#e8f7ff';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'tree',
    name: 'Holiday tree',
    draw(ctx) {
      ctx.fillStyle = '#2fb25b';
      for (const [y, w] of [
        [-8, 26],
        [12, 36],
        [32, 46],
      ]) {
        ctx.beginPath();
        ctx.moveTo(0, y - 34);
        ctx.lineTo(w, y);
        ctx.lineTo(-w, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-7, 32, 14, 12);
      for (const [x, y, c] of [
        [-14, 4, '#ff5f8f'],
        [12, -6, '#3ec7ff'],
        [18, 22, '#ffc928'],
        [-22, 26, '#8f6bff'],
        [2, 16, '#ff5f8f'],
      ]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(0, -44);
      star(ctx, 5, 11, 5);
      ctx.fillStyle = '#ffd84d';
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'music',
    name: 'Music',
    draw(ctx) {
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.ellipse(-18, 28, 13, 10, -0.4, 0, Math.PI * 2);
      ctx.ellipse(22, 18, 13, 10, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-8, -34, 7, 62);
      ctx.fillRect(31, -44, 7, 62);
      ctx.beginPath();
      ctx.moveTo(-8, -34);
      ctx.lineTo(38, -44);
      ctx.lineTo(38, -28);
      ctx.lineTo(-8, -18);
      ctx.fill();
      ctx.fillStyle = '#ff5f8f';
      ctx.save();
      ctx.translate(-30, -26);
      star(ctx, 4, 12, 3.5, 0);
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'cherry',
    name: 'Cherries',
    draw(ctx) {
      ctx.strokeStyle = '#3f8f2e';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, 14);
      ctx.quadraticCurveTo(-6, -24, 12, -38);
      ctx.moveTo(18, 18);
      ctx.quadraticCurveTo(14, -16, 12, -38);
      ctx.stroke();
      ctx.fillStyle = '#5fbf3a';
      ctx.beginPath();
      ctx.ellipse(24, -38, 14, 7, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0283c';
      ctx.beginPath();
      ctx.arc(-18, 26, 18, 0, Math.PI * 2);
      ctx.arc(20, 30, 18, 0, Math.PI * 2);
      ctx.fill();
      shine(ctx, -24, 20, 5);
      shine(ctx, 14, 24, 5);
    },
  },
  {
    id: 'camera',
    name: 'Camera',
    draw(ctx) {
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(-18, -34, 22, 12);
      ctx.fillStyle = '#ff8fb1';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-44, -26, 88, 60, 12);
      else ctx.rect(-44, -26, 88, 60);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 4, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2a1c';
      ctx.beginPath();
      ctx.arc(0, 4, 15, 0, Math.PI * 2);
      ctx.fill();
      shine(ctx, -5, -2, 5);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(26, -18, 10, 7);
    },
  },
  { id: 'bff', name: 'BFF', badge: true, draw: (ctx) => badge(ctx, 'BFF', '#8f6bff', '#fff', { rot: -0.12 }) },
  { id: 'sisters', name: 'Sisters', badge: true, draw: (ctx) => badge(ctx, 'Sisters', '#ff6fae', '#fff', { w: 98, h: 42, rot: 0.08 }) },
  { id: 'wow', name: 'WOW!', badge: true, draw: (ctx) => badge(ctx, 'WOW!', '#ffc928', '#3a2a1c', { w: 90, h: 48, rot: -0.1 }) },
  { id: 'cutie', name: 'Cutie', badge: true, draw: (ctx) => badge(ctx, 'cutie', '#3ec7ff', '#fff', { w: 88, h: 44, rot: 0.1 }) },
  { id: 'party', name: 'Party!', badge: true, draw: (ctx) => badge(ctx, 'party!', '#ff5f8f', '#fff', { w: 94, h: 46, rot: -0.08 }) },
  { id: 'love', name: 'Love', badge: true, draw: (ctx) => badge(ctx, 'love', '#e0283c', '#fff', { w: 84, h: 44, rot: 0.1 }) },
  { id: 'xoxo', name: 'XOXO', badge: true, draw: (ctx) => badge(ctx, 'XOXO', '#ffd1e3', '#c2185b', { w: 92, h: 44, rot: -0.1 }) },
  { id: 'cheers', name: 'Cheers!', badge: true, draw: (ctx) => badge(ctx, 'cheers!', '#f2c14e', '#3a2a1c', { w: 98, h: 44, rot: 0.08 }) },
  { id: 'married', name: 'Just married', badge: true, draw: (ctx) => badge(ctx, 'just married', '#ffffff', '#3a2a1c', { w: 100, h: 40, rot: -0.06 }) },
  { id: 'bday', name: 'Happy B-day', badge: true, draw: (ctx) => badge(ctx, 'happy b-day', '#3ecf6e', '#fff', { w: 100, h: 42, rot: 0.07 }) },
  { id: 'grad', name: 'Grad!', badge: true, draw: (ctx) => badge(ctx, 'class of!', '#1c2a44', '#ffd84d', { w: 96, h: 44, rot: -0.09 }) },
  { id: 'boo', name: 'Boo!', badge: true, draw: (ctx) => badge(ctx, 'boo!', '#2a2630', '#ff8a1e', { w: 84, h: 46, rot: 0.1 }) },
  { id: 'hohoho', name: 'Ho ho ho', badge: true, draw: (ctx) => badge(ctx, 'ho ho ho', '#e0283c', '#fff', { w: 98, h: 42, rot: -0.08 }) },
  { id: 'squad', name: 'Squad', badge: true, draw: (ctx) => badge(ctx, 'squad', '#111', '#fff', { w: 88, h: 44, rot: 0.09 }) },
  { id: 'hooray', name: 'Hooray', badge: true, draw: (ctx) => badge(ctx, 'hooray!', '#7fd3ff', '#1d3a57', { w: 96, h: 44, rot: -0.07 }) },
  { id: 'family', name: 'Family', badge: true, draw: (ctx) => badge(ctx, 'family', '#f7d9dc', '#5a2632', { w: 92, h: 44, rot: 0.08 }) },
];

/** Sticker shelves for the picker. */
export const STICKER_GROUPS = [
  { id: 'cute', label: 'Cute', ids: ['heart', 'star', 'sparkles', 'crown', 'rainbow', 'butterfly', 'flower', 'bow', 'cloud', 'sun', 'moon', 'camera'] },
  { id: 'treats', label: 'Treats', ids: ['lollipop', 'icecream', 'strawberry', 'cherry', 'cake', 'music'] },
  { id: 'party', label: 'Party', ids: ['balloon', 'partyhat', 'gift', 'ring', 'ghost', 'pumpkin', 'snowflake', 'tree'] },
  { id: 'words', label: 'Words', ids: ['bff', 'sisters', 'wow', 'cutie', 'party', 'love', 'xoxo', 'cheers', 'married', 'bday', 'grad', 'boo', 'hohoho', 'squad', 'hooray', 'family'] },
];

export function getSticker(id) {
  return STICKERS.find((s) => s.id === id) || null;
}

// ---------------------------------------------------------------------------
// Placement: stickers hug the edges and corners so faces stay clear, and
// shuffle between the four photos.

// Slot centres as fractions of the photo area. Index 0 is top-centre, kept
// for "top" stickers like crowns and bows.
export const SLOTS = [
  [0.5, 0.12],
  [0.12, 0.16],
  [0.88, 0.15],
  [0.1, 0.84],
  [0.9, 0.85],
  [0.5, 0.9],
  [0.08, 0.5],
  [0.92, 0.5],
];
export const MAX_PER_PHOTO = 5;

/**
 * Where each sticker goes on photo `frameIndex`.
 * Returns [{ id, x, y, size, rot }] in pixels inside { x, y, w, h }.
 */
export function placeStickers(ids, area, frameIndex = 0) {
  const chosen = ids.map(getSticker).filter(Boolean);
  if (!chosen.length) return [];
  const n = chosen.length;
  const count = Math.min(n, MAX_PER_PHOTO);
  // Rotate which stickers appear when there are more than fit on one photo.
  const pick = Array.from({ length: count }, (_, j) => chosen[(frameIndex * count + j) % n]);
  const rnd = mulberry32(1000 + frameIndex * 97 + n);
  const free = SLOTS.map((_, i) => i);
  const take = (i) => free.splice(free.indexOf(i), 1)[0];
  const unit = Math.min(area.w, area.h);
  const out = [];
  // Crown/bow-style stickers claim the top-centre spot first.
  const ordered = [...pick.filter((s) => s.top), ...pick.filter((s) => !s.top)];
  ordered.forEach((s, k) => {
    let slot;
    if (s.top && free.includes(0)) slot = take(0);
    else {
      const others = free.filter((i) => i !== 0 || ordered.every((o) => !o.top));
      const pool = others.length ? others : free;
      slot = take(pool[(k + frameIndex * 3) % pool.length]);
    }
    const [fx, fy] = SLOTS[slot];
    const size = unit * (s.badge ? 0.3 : 0.25) * (0.88 + rnd() * 0.24);
    // Keep the whole sticker (plus its white border) inside the photo.
    const half = size * 0.62;
    const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
    out.push({
      id: s.id,
      x: area.x + clamp(fx * area.w, half, area.w - half),
      y: area.y + clamp(fy * area.h, half, area.h - half),
      size,
      rot: s.top && slot === 0 ? (rnd() - 0.5) * 0.25 : (rnd() - 0.5) * 0.6,
    });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Rendering with a white die-cut border and a soft shadow (cached per size).

const cache = new Map();

export const STICKER_INK = '#1d1b19';

/** Paint `sil` (a silhouette) grown by `r` px in `color` onto ctx. */
function grow(ctx, sil, r, color, tint) {
  const t = tint.getContext('2d');
  t.clearRect(0, 0, tint.width, tint.height);
  t.globalCompositeOperation = 'source-over';
  t.drawImage(sil, 0, 0);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = color;
  t.fillRect(0, 0, tint.width, tint.height);
  // Enough samples around the circle that sharp corners (star points) stay
  // smooth instead of spiky.
  for (const k of [1, 0.66, 0.33]) {
    const steps = Math.max(16, Math.ceil((2 * Math.PI * r * k) / 1.2));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(tint, Math.cos(a) * r * k, Math.sin(a) * r * k);
    }
  }
  ctx.drawImage(tint, 0, 0);
}

/**
 * A die-cut sticker like the ones on the homepage: the art with a thin ink
 * line, a white cut-out border and a bold ink outline around it all.
 */
function renderSticker(sticker, px) {
  const key = `${sticker.id}@${px}`;
  if (cache.has(key)) return cache.get(key);
  const line = Math.max(1, px * 0.022); // thin ink line hugging the art
  const border = Math.max(2, px * 0.06); // white cut-out margin
  const outer = Math.max(1.5, px * 0.03); // bold outer ink line
  const pad = Math.ceil(px * 0.08 + line + border + outer);
  const full = Math.ceil(px + pad * 2);

  const art = document.createElement('canvas');
  art.width = art.height = full;
  const a = art.getContext('2d');
  a.translate(full / 2, full / 2);
  a.scale(px / 100, px / 100);
  sticker.draw(a);

  const tint = document.createElement('canvas');
  tint.width = tint.height = full;
  const out = document.createElement('canvas');
  out.width = out.height = full;
  const o = out.getContext('2d');
  // Outside in: ink outline → white border → thin ink line → art.
  grow(o, art, line + border + outer, STICKER_INK, tint);
  grow(o, art, line + border, '#ffffff', tint);
  grow(o, art, line, STICKER_INK, tint);
  o.drawImage(art, 0, 0);
  art.width = tint.width = 0;

  if (cache.size > 80) {
    for (const c of cache.values()) c.width = 0;
    cache.clear();
  }
  cache.set(key, out);
  return out;
}

/** Draw placed stickers onto a canvas context. */
export function drawStickers(ctx, placed) {
  for (const p of placed) {
    const sticker = getSticker(p.id);
    if (!sticker) continue;
    const px = Math.max(8, Math.round(p.size / 4) * 4); // bucket sizes for the cache
    const img = renderSticker(sticker, px);
    const k = p.size / px;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(k, k);
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = px * 0.06;
    ctx.shadowOffsetY = px * 0.03;
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }
}

/** A small icon of one sticker for the picker. */
export function stickerIcon(id, px = 72) {
  const sticker = getSticker(id);
  const img = renderSticker(sticker, Math.round(px * 0.8));
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, (px - img.width) / 2, (px - img.height) / 2);
  return c;
}

// ---------------------------------------------------------------------------
// Draggable placements. A placement is { id, x, y, s, r }: the sticker's
// centre as a fraction of the photo (0…1), its size as a fraction of the
// photo's shorter side, and its rotation in radians. The same placements are
// used on every photo of the card.

export const MAX_STICKERS = 12;

/** Good starting spots for a list of sticker ids (around the edges, away from faces). */
export function autoPlacements(ids, aspect = 4 / 3) {
  const W = 1000;
  const H = Math.round(W / aspect);
  const unit = Math.min(W, H);
  const out = [];
  for (let start = 0; start < ids.length; start += MAX_PER_PHOTO) {
    const chunk = ids.slice(start, start + MAX_PER_PHOTO);
    for (const p of placeStickers(chunk, { x: 0, y: 0, w: W, h: H }, 0)) {
      out.push({ id: p.id, x: p.x / W, y: p.y / H, s: p.size / unit, r: p.rot });
    }
  }
  return out.slice(0, MAX_STICKERS);
}

/** Accept old-style id lists or placements; always return placements. */
export function normalizeStickers(list = [], aspect) {
  const ids = list.filter((s) => typeof s === 'string' && getSticker(s));
  const placed = list.filter((s) => s && typeof s === 'object' && getSticker(s.id));
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d);
  return [...placed, ...autoPlacements(ids, aspect)].slice(0, MAX_STICKERS).map((p) => ({
    id: p.id,
    x: Math.min(1, Math.max(0, num(p.x, 0.5))),
    y: Math.min(1, Math.max(0, num(p.y, 0.5))),
    s: Math.min(0.9, Math.max(0.06, num(p.s, 0.25))),
    r: num(p.r, 0),
  }));
}

/** Placements → drawable stickers inside `area` (pixels). */
export function layoutStickers(placements, area) {
  const unit = Math.min(area.w, area.h);
  return placements
    .filter((p) => getSticker(p.id))
    .map((p) => ({ id: p.id, x: area.x + p.x * area.w, y: area.y + p.y * area.h, size: p.s * unit, rot: p.r }));
}

/** Index of the topmost sticker under (px, py), or -1. */
export function hitSticker(placements, area, px, py) {
  const drawn = layoutStickers(placements, area);
  for (let i = drawn.length - 1; i >= 0; i--) {
    const d = drawn[i];
    if (Math.hypot(px - d.x, py - d.y) < d.size * 0.58) return i;
  }
  return -1;
}

/** Where a newly added sticker should go: the first free auto spot. */
export function nextPlacement(placements, id, aspect = 4 / 3) {
  const all = autoPlacements([...placements.map((p) => p.id), id], aspect);
  const spot = all[all.length - 1] || { x: 0.5, y: 0.5, s: 0.25, r: 0 };
  const taken = (q) => placements.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < 0.08);
  if (taken(spot)) return { id, x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6, s: spot.s, r: (Math.random() - 0.5) * 0.5 };
  return { ...spot, id };
}
