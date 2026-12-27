// Screenshots of the five screens at deviceScaleFactor 1.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
const shots = [['1-idle', 1512, 860], ['2-countdown', 1512, 860], ['3-strip-drop', 1512, 860], ['4-host', 1512, 860], ['5-phone', 393, 852]];
const browser = await chromium.launch();
for (const [name, width, height] of shots) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto('file://' + join(DIR, name + '.html'));
  await page.waitForTimeout(150);
  const over = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  await page.screenshot({ path: join(DIR, name + '.png') });
  console.log(name, 'scroll size', over.join('×'));
  await page.close();
}
await browser.close();
