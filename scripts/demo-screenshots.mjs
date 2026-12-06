import { chromium } from 'playwright';

const baseUrl = String(process.env.OCTOGATE_PUBLIC_URL || 'https://octogate.penipex.com').replace(/\/$/, '');
const browser = await chromium.launch({ headless: true });
try {
  for (const [label, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
    await page.locator('#demo-robots .showcase-card').first().waitFor();
    const path = `/private/tmp/octogate-demo-${label}.png`;
    await page.screenshot({ path, fullPage: true });
    const labPath = `/private/tmp/octogate-rule-lab-${label}.png`;
    await page.locator('#rule-lab').screenshot({ path: labPath });
    console.log(JSON.stringify({ label, url: `${baseUrl}/demo`, screenshot: path, labScreenshot: labPath, robots: await page.locator('#demo-robots .showcase-card').count(), horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1) }));
    await context.close();
  }
} finally { await browser.close(); }
