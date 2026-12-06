import { chromium } from "playwright";

const baseUrl = String(process.env.OCTOGATE_PUBLIC_URL ?? "https://octogate.penipex.com").replace(/\/$/, "");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function inspectViewport(browser, viewport) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  const writes = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    const url = new URL(request.url());
    if (!["GET", "HEAD"].includes(request.method()) && url.pathname.startsWith("/v1/")) writes.push(`${request.method()} ${url.pathname}`);
  });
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

    await page.evaluate(() => window.openSandbox());
    await page.locator('.sandbox-status').waitFor();
    assert((await page.locator('.sandbox-status').innerText()).includes('Simulated operations only'), 'The actual application does not mark sandbox mode.');
    await page.evaluate(() => window.navigate('controls'));
    await page.locator('#app-view h1', { hasText: 'Controls' }).waitFor();
    assert((await page.locator('.control-section').count()) === 3, 'The actual application sandbox controls are unavailable.');
    assert((await page.locator('[data-action="add-automation-rule"]').count()) === 1, 'The actual sandbox does not expose its persisted Global automation editor.');
    assert((await page.locator('.control-section').last().innerText()).includes('they do not protect live direct contract calls'), 'The sandbox automation boundary is not disclosed.');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Public sandbox controls overflow.');
    await page.waitForFunction(() => !document.querySelector('#toast-region .toast'));
    await page.screenshot({ path: `/private/tmp/octogate-public-controls-${viewport.width}.png`, fullPage: true });
    await page.evaluate(() => window.navigate('funds'));
    await page.locator('[data-action="withdraw-funds"]').first().click();
    await page.locator('#sandbox-fund-amount').fill('0.01');
    await page.getByRole('button', { name: 'Review withdrawal', exact: true }).click();
    assert((await page.locator('#modal-root').innerText()).includes('Available funds:'), 'Public sandbox withdrawal review omits the balance impact.');
    await page.locator('#modal-root').getByRole('button', { name: 'Cancel', exact: true }).click();

    await page.goto(`${baseUrl}/demo`, { waitUntil: "networkidle" });
    await page.locator("#demo-context").waitFor();
    const go = async section => viewport.width <= 820 ? page.locator('#demo-section-select').selectOption(section) : page.locator(`#demo-navigation [data-section="${section}"]`).click();
    const sharedCss = await page.request.get(`${baseUrl}/prototype/styles.css?v=product-controls-5`);
    assert(sharedCss.ok() && /no-store/i.test(sharedCss.headers()["cache-control"] || ""), "Shared stylesheet is not served fresh after release.");
    assert((await page.locator('.skip-link').evaluate(node => getComputedStyle(node).clipPath)) === 'inset(100%)', 'Unfocused skip link overlays the demo.');
    assert((await page.locator("#demo-robots article").count()) === 3, "The public demo does not show three robots.");
    assert((await page.locator('#demo-robots .showcase-avatar svg.robot-illustration').count()) === 3, 'Robot avatars are still initials instead of illustrations.');
    const demoBanner = await page.locator(".showcase-banner").innerText();
    assert(/simulated funds/i.test(demoBanner) && /no wallet/i.test(demoBanner), "Browser-local demo boundary is unclear.");
    await go('protections');
    await page.locator('#controls-form [name="minCapital"]').fill('400');
    await page.locator('#controls-form button[type="submit"]').click();
    assert((await page.locator('#controls-feedback').innerText()).includes('Atlas'), 'Public robot save has no nearby confirmation.');
    assert((await page.locator('#controls-summary').innerText()).includes('$400.00'), 'Public robot settings did not update their summary.');
    await go('test');
    await page.locator('#test-scenario').selectOption('atlas-capital');
    await page.locator('#apply-test-scenario').click();
    assert((await page.locator('#lab-outcomes').innerText()).includes('Minimum capital protection'), 'Public individual floor did not affect the scenario evaluation.');
    await page.locator('#order-robot').selectOption('atlas');
    await page.locator('#order-form button[type="submit"]').click();
    assert((await page.locator('#order-feedback').innerText()).includes('Minimum capital protection'), 'Public individual floor did not affect the simulated order check.');
    await page.locator('#test-scenario').selectOption('current');
    await page.locator('#apply-test-scenario').click();
    await page.locator('#order-robot').selectOption('nova');
    await page.locator('#order-form button[type="submit"]').click();
    assert(/Nova rejected: Atlas is active/i.test(await page.locator("#order-feedback").innerText()), "Nova conflict did not reject.");
    await page.locator("#order-robot").selectOption("orion");
    await page.locator('#order-form button[type="submit"]').click();
    assert(/Orion allowed/i.test(await page.locator("#order-feedback").innerText()), "Orion did not remain independent.");
    await go('automation');
    await page.locator('#lab-preset').selectOption('0');
    await page.locator('#add-preset').click();
    await go('conditions');
    await page.locator('#conditions-form [name="day"]').selectOption('Monday');
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert((await page.locator('#lab-outcomes').innerText()).includes('Calendar control'), 'The public conditional-rule laboratory did not evaluate its Monday preset.');
    await go('automation');
    await page.locator('#lab-preset').selectOption('3');
    await page.locator('#add-preset').click();
    await go('conditions');
    await page.locator('#conditions-form [name="day"]').selectOption('Tuesday');
    await page.locator('#conditions-form [name="btc"]').fill('79000');
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert((await page.locator('#lab-outcomes').innerText()).includes('Market-based permission: condition not met'), 'The market-price threshold did not restrict Nova.');
    await go('conditions');
    await page.locator('#conditions-form [name="btc"]').fill('90000');
    await page.locator('#conditions-form summary').click();
    await page.locator('#conditions-form [name="priceAgeMinutes"]').fill('6');
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert((await page.locator('#lab-outcomes').innerText()).includes('Market-based permission: Market price is stale'), 'Stale market data did not fail closed.');
    await go('conditions');
    await page.locator('#conditions-form [name="priceAgeMinutes"]').fill('0');
    await go('automation');
    await page.locator('#lab-preset').selectOption('5');
    await page.locator('#add-preset').click();
    await go('conditions');
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert((await page.locator('#lab-outcomes').innerText()).includes('Combined conditions: condition not met'), `The combined condition did not restrict Nova while Atlas was active: ${await page.locator('#lab-outcomes').innerText()}`);
    await go('conditions');
    await page.locator('#conditions-form [name="active:atlas"]').uncheck();
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert(!(await page.locator('#lab-outcomes').innerText()).includes('Combined conditions: condition not met'), 'The combined condition did not release Nova when Atlas became inactive in the laboratory.');
    await go('automation');
    await page.locator('#lab-preset').selectOption('4');
    await page.locator('#add-preset').click();
    await go('conditions');
    await page.locator('#conditions-form [name="previousBtc"]').fill('81000');
    await page.locator('#conditions-form [name="btc"]').fill('79000');
    await page.locator('#conditions-form button[type="submit"]').click();
    await go('test');
    assert((await page.locator('#lab-outcomes').innerText()).includes('closure request only'), 'The crossing threshold did not produce a labelled simulated action request.');
    assert((await page.locator('#conditions-feedback').textContent()).includes('No close or fill occurred'), 'The action request was presented as completed execution.');
    await go('automation');
    const marketRule = page.locator('#lab-rules .showcase-rule', { hasText: 'Market-based permission' });
    await marketRule.getByRole('button', { name: 'Edit' }).click();
    await page.locator('#lab-rule-form [name="name"]').fill('Customer BTC gate');
    await page.locator('#lab-rule-form button[type="submit"]').click();
    assert((await page.locator('#lab-rules').innerText()).includes('Customer BTC gate'), 'Editing a laboratory rule did not persist.');
    await page.locator('#lab-rules .showcase-rule', { hasText: 'Customer BTC gate' }).getByRole('button', { name: 'Disable' }).click();
    assert((await page.locator('#lab-rules .showcase-rule', { hasText: 'Customer BTC gate' }).innerText()).includes('Disabled'), 'Disabling a laboratory rule failed.');
    await page.locator('#lab-rules .showcase-rule', { hasText: 'Customer BTC gate' }).getByRole('button', { name: 'Remove' }).click();
    assert(!(await page.locator('#lab-rules').innerText()).includes('Customer BTC gate'), 'Removing a laboratory rule failed.');
    await go('robots');
    await page.locator('#add-robot-form [name="name"]').fill('Visitor strategy');
    await page.locator('#add-robot-form [name="avatar"]').selectOption('5');
    await page.locator('#add-robot-form button[type="submit"]').click();
    assert((await page.locator('#demo-robots .showcase-card').count()) === 4, 'The public demo did not add a fourth independent robot.');
    assert((await page.locator('#demo-robots .showcase-card', { hasText: 'Visitor strategy' }).locator('.showcase-avatar.avatar-5').count()) === 1, 'The visitor robot avatar selection did not apply.');
    await page.reload({ waitUntil: "networkidle" });
    assert((await page.locator("#demo-activity li").count()) >= 2, "Browser-local demo activity did not persist across reload.");
    assert((await page.locator('#demo-robots .showcase-card').count()) === 4, 'The public demo did not retain the fourth robot after reload.');
    assert((await page.locator('#demo-robots .showcase-card', { hasText: 'Visitor strategy' }).locator('.showcase-avatar.avatar-5').count()) === 1, 'The visitor robot avatar did not persist after reload.');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Public demo overflows.");
    await page.goto(`${baseUrl}/evidence`, { waitUntil: "networkidle" });
    assert((await page.locator('a[href*="0xedafd8c929370c91b0db83aa628d86ed3f616a4dc28f34efc9c024f21b2e55f0"]').count()) > 0, "Nova's actual failed receipt is missing.");
    assert(/previous-block replay/i.test(await page.locator("#evidence-main").innerText()), "Replay evidence boundary is missing.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Public evidence page overflows.");
    await page.goto(`${baseUrl}/evaluation`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "One portfolio for independent trading robots." }).waitFor();
    assert((await page.locator(".evaluation-table tbody tr").count()) === 4, "Evaluation criteria mapping is incomplete.");
    const evaluationHtml = await (await page.request.get(`${baseUrl}/evaluation`)).text();
    assert(evaluationHtml.includes("One portfolio for independent trading robots.") && !/<script\b/i.test(evaluationHtml), "Initial evaluation HTML is missing content or depends on JavaScript.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Public evaluation page overflows.");
    const evaluationResponse = await page.request.get(`${baseUrl}/evaluation.json`);
    assert(evaluationResponse.ok(), "Public evaluation JSON is unavailable.");
    const evaluation = await evaluationResponse.json();
    assert(evaluation.architecture.chainId === 196 && evaluation.mainnetProof.tapeOutCircuitId === 17, "Public evaluation structured data has wrong network or circuit.");
    assert((await page.request.get(`${baseUrl}/llms.txt`)).ok(), "Public llms.txt is unavailable.");
    const robotsResponse = await page.request.get(`${baseUrl}/robots.txt`);
    assert(robotsResponse.ok() && (await robotsResponse.text()).includes("Allow: /v1/openapi.json"), "Public crawler guidance or developer schema allowance is missing.");
    assert(writes.length === 0, `Public smoke made an OctoGate API write request: ${writes.join(" | ")}`);
    assert(errors.length === 0, `Public page errors at ${viewport.width}px: ${errors.join(" | ")}`);
    return { width: landing.width, scrollWidth: landing.scrollWidth, isolatedDemo: true, historicalEvidence: true, evaluation: true, developerOrigin: `${baseUrl}/v1` };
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
    notes: ["Only browser-local demo state was mutated; no API write request was made.", "No wallet or blockchain transaction was used."],
  };
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
