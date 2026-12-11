// Renders slide HTML to 1080x1350 PNGs, the same settings the old image service used:
// viewport 1080x1350, scale 1, capture the .card element, 1.5 s for fonts and photos.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const job = process.env.JOB || '';
if (!/^[A-Za-z0-9-]{6,64}$/.test(job)) { console.error('bad job id'); process.exit(1); }
let data;
try { data = JSON.parse(process.env.PAYLOAD || ''); } catch (e) { console.error('payload is not JSON'); process.exit(1); }
const pages = Array.isArray(data.pages) ? data.pages
  : (Array.isArray(data.bodies) ? data.bodies.map(b => String(data.head || '') + b) : []);
if (!pages.length || pages.length > 12) { console.error('need 1-12 pages, got ' + pages.length); process.exit(1); }

(async () => {
  const out = path.join('slides', job);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (let i = 0; i < pages.length; i++) {
    await page.setContent(pages[i], { waitUntil: 'networkidle', timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const card = await page.$('.card');
    const file = path.join(out, (i + 1) + '.png');
    if (card) await card.screenshot({ path: file }); else await page.screenshot({ path: file });
    console.log('rendered ' + file);
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
