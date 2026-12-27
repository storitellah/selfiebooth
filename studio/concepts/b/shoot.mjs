// Screenshots of the five screens at deviceScaleFactor 1.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const dir = new URL('.', import.meta.url).pathname;
const shots = [['1-idle', 1512, 860], ['2-countdown', 1512, 860], ['3-strip-drop', 1512, 860], ['4-host', 1512, 860], ['5-phone', 393, 852]];
const browser = await chromium.launch();
for (const [name, width, height] of shots) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto('file://' + dir + name + '.html');
  await page.waitForTimeout(300);
  const over = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  if (over[0] > width || over[1] > height) console.log(name, 'overflow', over);
  await page.screenshot({ path: dir + name + '.png' });
  await page.close();
}
await browser.close();
console.log('shot');
