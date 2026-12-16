// Render social artwork from the same title, font and score-driven canvas as the page.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { listen } from './serve.mjs';

const { server } = await listen(0);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForSelector('#band-hero canvas');
  await page.addStyleTag({
    content: `
    .masthead, .console, .section, .hero-note { display: none; }
    .hero { display: grid; align-items: center; height: 630px; padding: 0;
      border-block: 12px solid #ffbd58; box-shadow: inset 0 6px #bb4044, inset 0 -6px #bb4044; }
    .wrap { width: 100%; padding-inline: 42px; }
    .hero-grid { margin: 0; grid-template-columns: 37fr 63fr; gap: 24px; }
    .hero h1 { font-size: 90px; margin-bottom: 38px; }
    .subline { font: bold 30px system-ui, sans-serif; color: #85e3c2; }
    #band-hero { outline: 3px solid #a14f51; }
  `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL('../og.png', import.meta.url)) });
} finally {
  await browser?.close();
  server.close();
}
