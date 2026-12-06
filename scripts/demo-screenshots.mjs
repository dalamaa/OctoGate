import { chromium } from 'playwright';

const baseUrl = String(process.env.OCTOGATE_PUBLIC_URL || 'https://octogate.penipex.com').replace(/\/$/, '');
const browser = await chromium.launch({ headless: true });
try {
  for (const [label, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
    await page.locator('#demo-context').waitFor();
    const screenshots = {};
    for (const section of ['overview', 'robots', 'protections', 'automation', 'test']) {
      if (section !== 'overview') {
        if (width <= 820) await page.locator('#demo-section-select').selectOption(section);
        else await page.locator(`#demo-navigation [data-section="${section}"]`).click();
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      const path = `/private/tmp/octogate-demo-${section}-${label}.png`;
      await page.screenshot({ path, fullPage: true });
      screenshots[section] = path;
    }
    console.log(JSON.stringify({ label, url: `${baseUrl}/demo`, screenshots, robots: await page.locator('#demo-robots .showcase-card').count(), horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1) }));
    await context.close();
  }
} finally { await browser.close(); }
