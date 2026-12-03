import { chromium } from "playwright";

const baseUrl = String(process.env.OCTOGATE_PUBLIC_URL ?? "https://octogate.penipex.com").replace(/\/$/, "");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function inspectViewport(browser, viewport) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.locator(".public-site").waitFor();
    const landing = await page.evaluate(() => ({
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      sidebar: getComputedStyle(document.querySelector(".sidebar")).display,
      topbar: getComputedStyle(document.querySelector(".topbar")).display,
      publicHeader: document.querySelectorAll(".public-header").length,
      bodyText: document.body.innerText,
    }));
    assert(landing.scrollWidth <= landing.width + 1, `Landing overflows at ${viewport.width}px.`);
    assert(landing.sidebar === "none" && landing.topbar === "none", "Public landing exposes application chrome.");
    assert(landing.publicHeader === 1, "Public navigation header is missing.");
    assert(landing.bodyText.includes("More strategies.\nMore freedom.\nOne platform."), "Customer-first product promise is missing.");
    assert(landing.bodyText.includes("Explore freely. Automate confidently. Stay in control."), "Supporting customer promise is missing.");
    assert(!/MVP API|production PostgreSQL|No fabricated chart/i.test(landing.bodyText), "Engineering copy leaked into landing UI.");

    const developerNav = page.locator('.public-header [data-route="developers"]');
    if (await developerNav.isVisible()) {
      await developerNav.click();
      await page.locator("#app-view h1", { hasText: "Developers" }).waitFor();
      const developerText = await page.locator("#app-view").innerText();
      assert(developerText.includes(`${baseUrl}/v1`), "Developer documentation does not show the public API origin.");
      assert(!developerText.includes("api.octogate.dev"), "Developer documentation contains the retired placeholder host.");
    }

    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.locator('[data-action="open-sandbox"]').first().click();
    await page.locator(".sandbox-status").waitFor();
    const sandbox = await page.locator(".sandbox-status").innerText();
    assert(await page.locator(".mvp-status").count() === 1, "Public sandbox rendered more than one banner.");
    assert(/simulated operations only/i.test(sandbox) && /blockchain transaction/i.test(sandbox), "Sandbox boundary is unclear.");
    assert(!(await page.locator("#app-view").innerText()).includes("Operating"), "Entry permission is presented as process operation.");
    assert(errors.length === 0, `Public page errors at ${viewport.width}px: ${errors.join(" | ")}`);
    return { width: landing.width, scrollWidth: landing.scrollWidth, sandboxBoundary: true, developerOrigin: `${baseUrl}/v1` };
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({ headless: true });
try {
  const results = {
    ok: true,
    url: baseUrl,
    browser: "Playwright Chromium",
    viewports: {
      desktop: await inspectViewport(browser, { width: 1440, height: 900 }),
      mobile: await inspectViewport(browser, { width: 390, height: 844 }),
    },
    notes: ["Read-only public browser smoke; sandbox state was not mutated.", "No wallet or blockchain transaction was used."],
  };
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
