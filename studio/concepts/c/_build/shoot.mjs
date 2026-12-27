import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const dir = new URL('..', import.meta.url).pathname;
const b = await chromium.launch();
for (const [n, w, h] of [['1-idle',1512,860],['2-countdown',1512,860],['3-strip-drop',1512,860],['4-host',1512,860],['5-phone',393,852]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto('file://' + dir + n + '.html');
  await p.waitForTimeout(300);
  const sc = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  console.log(n, sc);
  await p.screenshot({ path: dir + n + '.png' });
  await p.close();
}
await b.close();
