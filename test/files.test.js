import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildPdf, jpegSize } from '../public/js/pdf.js';
import { buildZip, readZip, crc32, textOf } from '../public/js/zip.js';

// Smallest valid baseline JPEG header with a 3x2 SOF0 frame (not decodable, but sized).
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 2, 0, 3, 1, 1, 0x11, 0, 0xff, 0xd9]);

test('jpegSize reads the frame size', () => {
  assert.deepEqual(jpegSize(jpeg), { width: 3, height: 2 });
});

test('PDF has one page per image and a correct cross-reference table', () => {
  const pdf = buildPdf([
    { jpeg, width: 792, height: 612 },
    { jpeg, width: 198, height: 306 },
  ]);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/MediaBox \[0 0 792 612\]/);
  assert.match(text, /\/MediaBox \[0 0 198 306\]/);
  // Every xref entry must point at "n 0 obj".
  const start = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.ok(text.slice(start).startsWith('xref'));
  const rows = text.slice(start).split('\n').slice(3).filter((l) => / n $/.test(l));
  rows.forEach((row, i) => assert.ok(text.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
});

test('ZIP round-trips and matches the standard CRC', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const zip = buildZip([
    { name: 'project.json', data: '{"a":1}' },
    { name: 'photos/one.jpg', data: jpeg },
  ]);
  const files = readZip(zip);
  assert.equal(files.length, 2);
  assert.equal(textOf(files[0].data), '{"a":1}');
  assert.deepEqual([...files[1].data], [...jpeg]);
});

test('ZIP opens with the system unzip tool', (t) => {
  try {
    execFileSync('unzip', ['-v'], { stdio: 'ignore' });
  } catch {
    t.skip('unzip not installed');
    return;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-'));
  const file = path.join(dir, 'a.zip');
  fs.writeFileSync(file, buildZip([{ name: 'hello.txt', data: 'hi there' }]));
  assert.match(execFileSync('unzip', ['-p', file, 'hello.txt']).toString(), /hi there/);
});
