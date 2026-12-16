// Exercise the public set without the optional page-only soundtrack archive.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { listen } from './serve.mjs';

const engine = process.env.BROWSER === 'firefox' ? firefox : chromium;
const { server } = await listen(0);
const base = process.env.HB_SITE_URL || `http://127.0.0.1:${server.address().port}/`;
let browser;
try {
  browser = await engine.launch({
    executablePath: engine === firefox ? process.env.FIREFOX_PATH : process.env.CHROMIUM_PATH,
    ...(engine === chromium
      ? { args: ['--mute-audio'] }
      : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } }),
  });
  const page = await browser.newPage({ viewport: { width: 1400, height: 730 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(base);
  await page.locator('#set-list button').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const playing = (selector, time) =>
    page.waitForFunction(
      ([sel, t]) => {
        const el = document.querySelector(sel + ' audio');
        return (
          !el.paused &&
          el.currentTime > t &&
          Array.from(document.querySelectorAll('audio')).filter((a) => !a.paused).length === 1
        );
      },
      [selector, time],
      { timeout: 8000 },
    );
  const frame = () => page.locator('#band-hero canvas').evaluate((c) => c.toDataURL());
  assert.equal(await page.locator('audio').evaluateAll((nodes) => nodes.every((a) => a.paused)), true);
  // A missing note once gave a musician's head a NaN coordinate. Count
  // distinctive face pixels, including at rest when no performer has a cue.
  async function checkFaces() {
    const missing = await page.locator('#band-hero canvas').evaluate((canvas) => {
      const ctx = canvas.getContext('2d');
      const faces = [
        ['owl', 49, 53, 0xfff1cd],
        ['frog', 128, 50, 0x68d0ae],
        ['dog', 206, 51, 0xffbc55],
        ['cat', 76, 93, 0xfff1cd],
        ['cockatoo', 130, 98, 0xfff1cd],
        ['mouse', 186, 91, 0xffbc55],
      ];
      return faces
        .filter(([, x, y, color]) => {
          const { data } = ctx.getImageData(x - 11, y - 6, 23, 15);
          let count = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] * 65536 + data[i + 1] * 256 + data[i + 2] === color) count++;
          }
          return count < 22;
        })
        .map(([name]) => name);
    });
    assert.deepEqual(missing, []);
  }
  await checkFaces();
  const still = await frame();
  await page.locator('#player-hero .play-btn').click();
  await playing('#player-hero', 0.2);
  await page.waitForFunction((url) => document.querySelector('#band-hero canvas').toDataURL() !== url, still);
  await checkFaces();
  await page.locator('#player-hero .play-btn').click();
  await page.waitForFunction((url) => document.querySelector('#band-hero canvas').toDataURL() === url, still);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#player-hero .play-btn').click();
  await playing('#player-hero', 0.85);
  assert.equal((await frame()) === still, true, 'reduced motion changes pixels');
  const scores = [];
  for (let i = 0; i < 4; i++) {
    await page.locator('#set-list button').nth(i).click();
    await playing('#player-hero', 0.22);
    await checkFaces();
    const hero = page.locator('#player-hero audio');
    assert.equal(await hero.evaluate((a) => a.loop), i === 3);
    scores.push(await page.locator('#edit-score').evaluate((a) => a.href));
  }
  await page.locator('.choices button').first().click();
  await playing('#mix-player', 1.2);
  const time = () => page.locator('#mix-player audio').evaluate((a) => a.currentTime);
  const before = await time();
  await page.locator('.choices button').last().click();
  await playing('#mix-player', 0.18);
  assert.ok((await time()) >= before - 0.08, 'mix switch restarted playback');
  await page.locator('#player-llm .play-btn').click();
  await playing('#player-llm', 0.2);
  await page.locator('#player-llm .play-btn').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const width of [320, 375, 390, 480, 640, 768, 780, 781, 820, 970, 971, 1024, 1280, 1400, 1600]) {
    await page.setViewportSize({ width, height: width < 1000 ? 900 : 720 });
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      aboveFold: document.querySelector('#player-hero button').getBoundingClientRect().bottom < innerHeight,
      clipped: Array.from(document.querySelectorAll('button, .hb-player-title, h1, h2'))
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.textContent),
    }));
    assert.deepEqual(
      layout,
      { overflow: 0, aboveFold: true, clipped: [] },
      'width ' + width + ' ' + JSON.stringify(layout),
    );
  }
  // The live walkthroughs switch from 720 × 400 to 358 × 400. A wide
  // poster's fixed aspect ratio clipped their lower halves on phones.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  for (const id of ['samples', 'cowrite']) {
    const frame = page.locator('#demo-' + id + '-root');
    await frame.scrollIntoViewIfNeeded();
    await frame.locator('.ss-stage').waitFor({ timeout: 10000 });
    for (const width of [320, 375, 597, 598, 768, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      await page.waitForFunction((selector) => {
        const root = document.querySelector(selector);
        const stage = root.querySelector('.ss-stage');
        const bounds = root.getBoundingClientRect();
        const rect = stage.getBoundingClientRect();
        return stage.clientWidth === (bounds.width < 560 ? 358 : 720) &&
          rect.height > 300 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1 &&
          rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
      }, '#demo-' + id + '-root', { timeout: 5000 });
    }
    console.log(id, 'full stage visible at six widths');
  }
  for (const [index, url] of scores.entries()) {
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector('#status')?.textContent.startsWith('Ready · sha256 '),
      null,
      { timeout: 60000 },
    );
    assert.equal(await page.locator('#seed-input').inputValue(), ['542', '541', '543', '462'][index]);
    await page.locator('#play-btn').click();
    await page.waitForFunction(() => /pause/i.test(document.querySelector('#play-btn').textContent));
    console.log('audition', index + 1, 'played');
  }
  assert.deepEqual(errors, []);
  console.log(engine.name(), 'set, motion, A/B, 15 widths, four scores OK');
} finally {
  await browser?.close();
  server.close();
}
