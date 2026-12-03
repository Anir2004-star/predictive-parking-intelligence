const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');

async function checkHome() {
  const base = process.env.FRONTEND_URL || 'http://localhost:5173/';
  const browser = await puppeteer.launch({ pipe: true });
  const errors = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#home-heading', { visible: true, timeout: 8000 });
    await page.waitForFunction(() => {
      const image = document.querySelector('.home-hero-image');
      return image?.complete && image.naturalWidth > 0;
    }, { timeout: 8000 });

    await page.click('a[href="#interchange-film"]');
    await page.waitForSelector('[aria-label="Animation chapters"] button', { visible: true });
    await page.waitForFunction(() => ['ready', 'fallback'].includes(
      document.querySelector('.home-art')?.dataset.renderStatus
    ), { timeout: 15000 });
    await page.evaluate(() => {
      const chapters = document.querySelector('[aria-label="Animation chapters"]');
      [...chapters.querySelectorAll('button')].find((button) => button.textContent === 'Road layers').click();
    });
    await page.waitForFunction(() => document.querySelector('.home-film-overlay h2')?.textContent === 'Road layers');
    assert.deepEqual(errors, []);
    const renderer = await page.$eval('.home-art', (element) => element.dataset.renderStatus);
    console.log('Home rendered, artwork loaded, and the Road layers chapter opened. Renderer:', renderer);
  } catch (error) {
    if (errors.length) console.error('Browser errors:', errors);
    throw error;
  } finally {
    await browser.close();
  }
}

checkHome().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
