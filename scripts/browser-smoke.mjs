import { spawn } from "node:child_process";
import { access, rm } from "node:fs/promises";
import { chromium } from "playwright";

const port = Number(process.env.OCTOGATE_BROWSER_PORT ?? 3049);
const baseUrl = `http://127.0.0.1:${port}`;
const statePath = `/private/tmp/octogate-browser-state-${process.pid}.json`;
const authStatePath = `/private/tmp/octogate-browser-auth-${process.pid}.json`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitForHealth() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch (_error) {
      // The server may still be loading TypeScript modules.
    }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error("Local application did not become healthy within 20 seconds.");
}

async function metrics(page) {
  return page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    publicRoute: document.body.classList.contains("public-route"),
    sidebar: document.querySelector(".sidebar") ? getComputedStyle(document.querySelector(".sidebar")).display : "absent",
    topbar: document.querySelector(".topbar") ? getComputedStyle(document.querySelector(".topbar")).display : "absent",
    modals: document.querySelectorAll("#modal-root .modal").length,
    overflowing: [...document.querySelectorAll("body *")].map(node => {
      const box = node.getBoundingClientRect();
      return { node: node.tagName.toLowerCase(), className: String(node.className || ""), text: (node.innerText || "").slice(0, 80), left: Math.round(box.left), right: Math.round(box.right), width: Math.round(box.width) };
    }).filter(item => item.right > window.innerWidth + 1 || item.left < -1).slice(0, 12),
  }));
}

async function assertNoHorizontalOverflow(page, label) {
  const result = await metrics(page);
  assert(result.scrollWidth <= result.viewportWidth + 1, `${label} overflows horizontally: ${JSON.stringify(result)}`);
  return result;
}

async function openSandbox(page) {
  await page.evaluate(() => window.openSandbox());
  await page.locator(".sandbox-status").waitFor();
  await page.locator("#app-view h1", { hasText: "Portfolio overview" }).waitFor();
}

async function submitForm(page, formSelector, buttonName) {
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  await page.locator(formSelector).waitFor();
  await page.getByRole("button", { name: buttonName, exact: true }).last().click();
  await page.locator("#modal-root .modal").waitFor({ state: "detached" });
}

async function run() {
  const server = spawn(process.execPath, ["--import", "tsx", "backend/src/server.ts"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      OCTOGATE_STATE_FILE: statePath,
      OCTOGATE_AUTH_STATE_FILE: authStatePath,
      OCTOGATE_RECONCILIATION_ENABLED: "false",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", chunk => { serverOutput += chunk.toString(); });
  server.stderr.on("data", chunk => { serverOutput += chunk.toString(); });

  try {
    await waitForHealth();
    const browser = await chromium.launch({ headless: true });
    try {
      const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await desktop.addInitScript(() => { localStorage.setItem('octogate.walletDiagnostics.enabled', '1'); });
      const page = await desktop.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(`${baseUrl}/?walletDiagnostics=1`, { waitUntil: "networkidle" });
      await page.locator(".public-site").waitFor();
      const landing = await assertNoHorizontalOverflow(page, "landing desktop");
      assert(landing.publicRoute, "Landing page did not enter public route mode.");
      assert(landing.sidebar === "none" && landing.topbar === "none", "Public landing page still exposes application chrome.");
      assert(await page.locator(".public-header").count() === 1, "Public navigation header is missing.");
      assert((await page.locator(".hero h1").innerText()).replace(/\s+/g, " ") === "More strategies. More freedom. One platform.", "Customer-first product promise is missing.");
      assert((await page.locator(".landing-footnote strong").innerText()) === "Explore freely. Automate confidently. Stay in control.", "Supporting customer promise is missing.");
      assert(await page.locator('#wallet-diagnostic-root, .wallet-diagnostic-panel').count() === 0, 'Wallet diagnostics leaked into the public application.');
      assert(await page.evaluate(() => localStorage.getItem('octogate.walletDiagnostics.enabled')) === null, 'Legacy diagnostic preference was not cleared on a normal route.');

      await openSandbox(page);
      const sandboxText = await page.locator(".sandbox-status").innerText();
      assert((await page.locator(".mvp-status").count()) === 1, "Sandbox rendered more than one workspace banner.");
      assert(/simulated operations only/i.test(sandboxText) && /blockchain transaction/i.test(sandboxText), "Sandbox banner does not clearly distinguish simulated operations.");
      const bodyText = await page.locator("body").innerText();
      assert(!/MVP API|production PostgreSQL|No fabricated chart/i.test(bodyText), "Engineering or fabricated-chart language leaked into the user interface.");
      assert(!(await page.locator("#app-view").innerText()).includes("Operating"), "Entry permission is presented as process operation.");
      assert(await page.locator('#wallet-diagnostic-root, .wallet-diagnostic-panel').count() === 0, 'Wallet diagnostics leaked into the sandbox.');

      await page.locator('[data-action="register-sandbox-robot"]').first().click();
      await page.locator("#sandbox-robot-form").waitFor();
      await page.locator("#sandbox-robot-form input[name=name]").fill("Browser Robot");
      await page.locator("#sandbox-robot-form input[name=initialCapital]").fill("0");
      await page.getByRole("button", { name: "Register robot", exact: true }).last().click();
      await page.locator("#sandbox-robot-form").waitFor({ state: "detached" });
      await page.locator('.robot-card', { hasText: 'Browser Robot' }).locator('[data-action="edit-robot-identity"]').click();
      await page.locator('#identity-name').fill('My browser strategy');
      await page.locator('#identity-description').fill('Customer-defined strategy');
      await page.locator('#identity-tags').fill('experimental, spot');
      await page.locator('#identity-avatar').selectOption('3');
      await page.locator('[data-action="save-robot-identity"]').click();
      assert((await page.locator('.robot-card', { hasText: 'My browser strategy' }).count()) === 1, 'Robot display identity was not applied.');
      assert((await page.locator('.robot-card', { hasText: 'My browser strategy' }).locator('.robot-avatar.robot-identity-3').count()) === 1, 'Selected robot avatar was not applied to the sandbox card.');
      assert((await page.locator('.robot-card', { hasText: 'My browser strategy' }).locator('.robot-avatar svg.robot-illustration').count()) === 1, 'Selected avatar is not illustrated.');
      await page.reload({ waitUntil: 'networkidle' });
      await openSandbox(page);
      assert((await page.locator('.robot-card', { hasText: 'My browser strategy' }).count()) === 1, 'Robot display identity did not persist in this browser after reload.');

      await page.locator('[data-action="deposit-funds"]').first().click();
      await page.locator("#sandbox-funds-form").waitFor();
      await page.locator("#sandbox-fund-amount").fill("25");
      await page.getByRole("button", { name: "Review deposit", exact: true }).click();
      assert((await page.locator('#modal-root').innerText()).includes('Available funds:'), 'Sandbox deposit review omits balance impact.');
      await page.getByRole("button", { name: "Confirm deposit", exact: true }).click();
      await page.locator("#sandbox-funds-form").waitFor({ state: "detached" });

      await page.locator('[data-action="allocate-funds"]').first().click();
      await page.locator("#sandbox-funds-form").waitFor();
      const browserRobotOption = await page.locator("#sandbox-fund-robot option").last().getAttribute("value");
      await page.locator("#sandbox-fund-robot").selectOption(browserRobotOption);
      await page.locator("#sandbox-fund-amount").fill("10");
      await page.getByRole("button", { name: "Review allocation", exact: true }).click();
      assert((await page.locator('#modal-root').innerText()).includes('My browser strategy'), 'Sandbox allocation review omits target robot.');
      await page.getByRole("button", { name: "Confirm allocation", exact: true }).click();
      await page.locator("#sandbox-funds-form").waitFor({ state: "detached" });

      await page.evaluate(() => window.navigate('funds'));
      await page.locator('[data-action="withdraw-funds"]').first().click();
      await page.locator('#sandbox-fund-robot').selectOption(browserRobotOption);
      await page.locator('#sandbox-fund-amount').fill('5');
      await page.getByRole('button', { name: 'Review withdrawal', exact: true }).click();
      assert((await page.locator('#modal-root').innerText()).includes('My browser strategy'), 'Withdrawal review omits the source robot.');
      await page.getByRole('button', { name: 'Confirm recovery', exact: true }).click();
      await page.locator('#modal-root .modal').waitFor({ state: 'detached' });
      await page.evaluate(() => window.navigate('portfolio'));

      await page.locator('[data-action="submit-sandbox-order"]').first().click();
      await page.locator("#sandbox-order-form").waitFor();
      await page.locator("#sandbox-order-robot").selectOption(browserRobotOption);
      await page.locator("#sandbox-order-amount").fill("1");
      await page.getByRole("button", { name: "Submit simulated order", exact: true }).click();
      await page.locator("#sandbox-order-form").waitFor({ state: "detached" });
      await page.locator('[data-route="activity"]').first().click();
      await page.locator("#app-view h1", { hasText: "Activity" }).waitFor();
      assert(await page.locator(".order-table tbody tr").count() > 0, "Sandbox activity did not record the workflow.");
      assert((await page.locator('.order-table .robot-identity-inline .robot-avatar.robot-identity-3').count()) > 0, 'Activity did not carry the selected robot avatar.');

      await page.locator('[data-route="controls"]').first().click();
      await page.locator("#app-view h1", { hasText: "Controls" }).waitFor();
      const controls = await assertNoHorizontalOverflow(page, "controls desktop");
      await page.waitForFunction(() => !document.querySelector('#toast-region .toast'));
      await page.screenshot({ path: '/private/tmp/octogate-controls-desktop.png', fullPage: true });
      assert(await page.locator(".control-sections").count() === 1, "Controls page did not render the summary sections.");
      assert(await page.locator(".control-section").count() === 3, "Controls page does not separate portfolio, individual robot, and global automation sections.");
      assert((await page.locator('.control-section .robot-identity-inline .robot-avatar.robot-identity-3').count()) > 0, 'Robot controls did not carry the selected avatar.');
      const controlBoxes = await page.locator(".control-section").evaluateAll(nodes => nodes.map(node => {
        const box = node.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
      }));
      assert(controlBoxes.every(box => box.left >= 0 && box.right <= controls.viewportWidth + 1), `Control section escaped its container: ${JSON.stringify(controlBoxes)}`);

      await page.locator('[data-action="edit-portfolio-controls"]').click();
      await page.locator("#portfolio-control-form").waitFor();
      const dialog = await page.locator("#modal-root .modal").evaluate(node => {
        const modal = node.getBoundingClientRect();
        const fields = [...node.querySelectorAll("input, select, textarea")].map(input => {
          const box = input.getBoundingClientRect();
          return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
        });
        return { modal: { left: modal.left, right: modal.right, top: modal.top, bottom: modal.bottom }, fields, activeInside: node.contains(document.activeElement) };
      });
      assert(dialog.activeInside, "Control modal did not place focus inside the dialog.");
      assert(dialog.fields.every(field => field.left >= dialog.modal.left && field.right <= dialog.modal.right + 1), "Control modal field escaped its modal bounds.");
      await page.keyboard.press("Shift+Tab");
      assert(await page.locator("#modal-root .modal").evaluate(node => node.contains(document.activeElement)), "Shift+Tab escaped the control modal.");
      await page.keyboard.press("Tab");
      assert(await page.locator("#modal-root [aria-label=\"Close dialog\"]").evaluate(node => node === document.activeElement), "Tab did not wrap focus to the first modal control.");
      await page.keyboard.press("Escape");
      assert(await page.locator("#modal-root .modal").count() === 0, "Escape did not close the control modal.");

      await page.locator(`[data-action="edit-robot-controls"][data-robot="${browserRobotOption}"]`).click();
      await page.locator('#robot-control-form').waitFor();
      assert(await page.locator('#robot-control-form [name="maxConsecutiveLosses"]').count() === 1, 'Individual loss settings were missing.');
      await page.locator('#robot-control-form [name="maxDailySpendUsd"]').fill('2');
      await page.getByRole('button', { name: 'Save settings' }).click();
      await page.locator('#robot-control-form').waitFor({ state: 'detached' });
      await page.locator('[data-action="add-automation-rule"]').click();
      await page.locator('#automation-rule-form').waitFor();
      await page.locator('#automation-rule-form [name="name"]').fill('Browser BTC gate');
      await page.locator('#automation-rule-form [name="targets"]').selectOption(browserRobotOption);
      await page.locator('#automation-rule-form [name="effect"]').selectOption('only-if');
      await page.locator('#automation-rule-form [name="conditionType"]').selectOption('btc');
      await page.locator('#automation-rule-form [name="conditionOperator"]').selectOption('above');
      await page.locator('#automation-rule-form [name="conditionValue"]').fill('80000');
      await page.getByRole('button', { name: 'Save automation' }).click();
      await page.locator('#automation-rule-form').waitFor({ state: 'detached' });
      await page.getByText('Browser BTC gate').waitFor();
      await page.locator('[data-action="edit-automation-scenario"]').click();
      await page.locator('#automation-scenario-form [name="btcUsd"]').fill('90000');
      await page.getByRole('button', { name: 'Save test conditions' }).click();
      await page.locator('#automation-scenario-form').waitFor({ state: 'detached' });
      await page.locator('[data-route="portfolio"]').first().click();
      await page.locator('[data-action="submit-sandbox-order"]').first().click();
      await page.locator('#sandbox-order-robot').selectOption(browserRobotOption);
      await page.locator('#sandbox-order-amount').fill('3');
      await page.getByRole('button', { name: 'Submit simulated order', exact: true }).click();
      await page.locator('#toast-region').getByText('MAX_DAILY_SPEND', { exact: false }).waitFor();

      const publicDemo = await desktop.newPage();
      const publicDemoWrites = [];
      publicDemo.on('request', request => { if (request.method() !== 'GET' && request.method() !== 'HEAD') publicDemoWrites.push(`${request.method()} ${request.url()}`); });
      await publicDemo.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
      await publicDemo.getByRole('heading', { name: 'Your portfolio at a glance' }).waitFor();
      assert((await publicDemo.locator('#demo-steps .showcase-step').count()) === 1, 'Guided overview still exposes all examples at once.');
      await publicDemo.locator('#demo-steps [data-walk-nav="1"]').click();
      assert((await publicDemo.locator('#demo-steps .showcase-step h3').innerText()).includes('Allocate'), 'Guided example next action failed.');
      assert((await publicDemo.locator('#demo-robots .showcase-card').count()) === 3, 'Shareable demo did not load three independent robots.');
      await assertNoHorizontalOverflow(publicDemo, 'interactive demo desktop');
      const demoSection = async id => publicDemo.locator(`#demo-navigation [data-section="${id}"]`).click();
      await demoSection('test');
      await publicDemo.locator('#order-form button[type="submit"]').click();
      await publicDemo.locator('#order-feedback').getByText('Nova rejected: Atlas is active and Nova must wait.').waitFor();
      await publicDemo.locator('#order-robot').selectOption('orion');
      await publicDemo.locator('#order-form button[type="submit"]').click();
      await publicDemo.locator('#order-feedback').getByText('Orion allowed in this simulated decision.').waitFor();
      await demoSection('robots');
      await publicDemo.locator('[data-demo-action="toggle"][data-robot="atlas"]').click();
      await demoSection('test');
      await publicDemo.locator('#order-robot').selectOption('nova');
      await publicDemo.locator('#order-form button[type="submit"]').click();
      await publicDemo.locator('#order-feedback').getByText('Nova allowed in this simulated decision.').waitFor();
      await demoSection('allocate');
      await publicDemo.locator('#capital-form button[value="allocate"]').click();
      assert(await publicDemo.locator('#capital-dialog').evaluate(node => node.open), 'Guided demo allocation did not show confirmation.');
      await publicDemo.locator('#capital-confirm').click();
      assert((await publicDemo.locator('#demo-activity li').count()) >= 4, 'Demo capital and order decisions were not recorded together.');
      await publicDemo.locator('#capital-form button[value="withdraw"]').click();
      assert((await publicDemo.locator('#capital-review').innerText()).includes('back to available funds'), 'Guided demo recovery review is unclear.');
      await publicDemo.locator('#capital-confirm').click();
      await demoSection('automation');
      await publicDemo.locator('#lab-preset').selectOption('0');
      await publicDemo.locator('#add-preset').click();
      await demoSection('conditions');
      await publicDemo.locator('#conditions-form [name="day"]').selectOption('Monday');
      await publicDemo.locator('#conditions-form button[type="submit"]').click();
      await demoSection('test');
      assert((await publicDemo.locator('#lab-outcomes').innerText()).includes('Calendar control'), 'Monday rule did not affect Atlas.');
      await demoSection('automation');
      await publicDemo.locator('#open-rule-builder').click();
      await publicDemo.locator('#lab-rule-form [name="name"]').fill('Self reference');
      await publicDemo.locator('#lab-targets input[value="atlas"]').check();
      await publicDemo.locator('.condition-type').first().selectOption('active');
      await publicDemo.locator('.condition-value').first().selectOption('atlas');
      await publicDemo.locator('#lab-rule-form button[type="submit"]').click();
      assert((await publicDemo.locator('#builder-feedback').innerText()).includes('cannot depend on its own active state'), 'Self-referencing browser rule was not rejected.');
      await demoSection('protections');
      await publicDemo.locator('#controls-robot').selectOption('atlas');
      await publicDemo.locator('#controls-form [name="minCapital"]').fill('400');
      await publicDemo.locator('#controls-form [name="maxLossFromStartPercent"]').fill('10');
      await publicDemo.locator('#controls-form [name="day:2"]').check();
      await publicDemo.locator('#controls-form button[type="submit"]').click();
      assert((await publicDemo.locator('#controls-feedback').innerText()).includes('Atlas'), 'Saving Atlas protections did not provide nearby feedback.');
      assert((await publicDemo.locator('#controls-summary').innerText()).includes('$400.00'), 'Saved Atlas minimum capital was not summarized.');
      await publicDemo.locator('#controls-robot').selectOption('nova');
      await publicDemo.locator('#controls-form [name="maxConsecutiveLosses"]').fill('5');
      await publicDemo.locator('#controls-form [name="minCapital"]').fill('700');
      await publicDemo.locator('#controls-form button[type="submit"]').click();
      await publicDemo.locator('#controls-robot').selectOption('orion');
      await publicDemo.locator('#controls-form [name="minCapital"]').fill('500');
      await publicDemo.locator('#controls-form button[type="submit"]').click();
      await demoSection('test');
      await publicDemo.locator('#test-scenario').selectOption('atlas-capital');
      await publicDemo.locator('#apply-test-scenario').click();
      assert((await publicDemo.locator('#lab-outcomes').innerText()).includes('Minimum capital protection'), 'Atlas floor scenario did not evaluate.');
      await demoSection('robots');
      await publicDemo.locator('[data-demo-action="toggle"][data-robot="atlas"]').click();
      await demoSection('test');
      await publicDemo.locator('#order-robot').selectOption('atlas');
      await publicDemo.locator('#order-form button[type="submit"]').click();
      assert((await publicDemo.locator('#order-feedback').innerText()).includes('Minimum capital protection'), 'Individual floor did not govern the actual simulated order check.');
      await publicDemo.locator('#test-scenario').selectOption('nova-losses');
      await publicDemo.locator('#apply-test-scenario').click();
      assert((await publicDemo.locator('#lab-outcomes').innerText()).includes('Consecutive losing trade limit'), 'Nova losing-streak scenario did not evaluate.');
      await publicDemo.locator('#test-scenario').selectOption('monday');
      await publicDemo.locator('#apply-test-scenario').click();
      assert((await publicDemo.locator('#lab-outcomes').innerText()).includes('Outside permitted trading days'), 'Individual calendar control did not evaluate.');
      await publicDemo.screenshot({ path: '/private/tmp/octogate-demo-workspace-desktop.png', fullPage: true });
      await demoSection('robots');
      await publicDemo.locator('#add-robot-form [name="name"]').fill('Fourth strategy');
      await publicDemo.locator('#add-robot-form button[type="submit"]').click();
      assert((await publicDemo.locator('#demo-robots .showcase-card').count()) === 4, 'Customer-defined robot was not created.');
      await publicDemo.reload({ waitUntil: 'networkidle' });
      assert((await publicDemo.locator('#demo-activity li').count()) >= 4, 'Visitor-local demo state did not persist through reload.');
      assert((await publicDemo.locator('#demo-robots .showcase-card').count()) === 4, 'Customer-defined robot identity did not persist through reload.');
      const otherVisitor = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const otherVisitorPage = await otherVisitor.newPage();
      await otherVisitorPage.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
      assert((await otherVisitorPage.locator('#demo-activity li').count()) === 1, 'A second visitor inherited the first visitor’s demo activity.');
      assert((await otherVisitorPage.locator('#rule-state').innerText()).includes('Rule active'), 'A second visitor inherited changed demo controls.');
      await otherVisitor.close();
      await publicDemo.locator('#reset-demo').click();
      assert((await publicDemo.locator('#demo-activity li').count()) === 1, 'Reset did not clear visitor-local demo activity.');
      assert((await publicDemo.locator('#demo-robots .showcase-card').count()) === 3, 'Reset did not restore Alex’s three starting robots.');
      assert(publicDemoWrites.length === 0, `Public interactive demo made a write request: ${publicDemoWrites.join(', ')}`);
      await publicDemo.goto(`${baseUrl}/evidence`, { waitUntil: 'networkidle' });
      await publicDemo.getByRole('heading', { name: 'What happened on mainnet' }).waitFor();
      await assertNoHorizontalOverflow(publicDemo, 'public evidence desktop');
      assert((await publicDemo.locator('a[href*="0xedafd8c929370c91"]').count()) === 1, 'Public evidence omitted Nova’s genuine denied receipt.');
      await publicDemo.goto(`${baseUrl}/evaluation`, { waitUntil: 'networkidle' });
      await publicDemo.getByRole('heading', { name: 'One portfolio for independent trading robots.' }).waitFor();
      await assertNoHorizontalOverflow(publicDemo, 'evaluation desktop');
      assert(await publicDemo.locator('table.evaluation-table caption').count() === 1, 'Evaluation criteria table lacks a caption.');
      assert((await publicDemo.locator('table.evaluation-table tbody tr').count()) === 4, 'Evaluation criteria mapping is incomplete.');
      assert((await publicDemo.locator('script').count()) === 0, 'Evaluation HTML unexpectedly depends on JavaScript.');
      const evaluationJson = await (await fetch(`${baseUrl}/evaluation.json`)).json();
      assert(evaluationJson.mainnetProof.tapeOutCircuitId === 17, 'Evaluation JSON has the wrong circuit.');
      assert(evaluationJson.architecture.chainId === 196, 'Evaluation JSON has the wrong chain.');
      assert((await (await fetch(`${baseUrl}/llms.txt`)).text()).includes('/evaluation'), 'Machine reading guide is missing.');
      assert((await (await fetch(`${baseUrl}/robots.txt`)).text()).includes('Disallow: /v1/'), 'Crawler guidance does not exclude private API routes.');
      await publicDemo.close();

      await desktop.close();

      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const mobilePage = await mobile.newPage();
      await mobilePage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
      await openSandbox(mobilePage);
      await mobilePage.locator('[data-route="controls"]:visible').first().click();
      await mobilePage.locator("#app-view h1", { hasText: "Controls" }).waitFor();
      const mobileControls = await assertNoHorizontalOverflow(mobilePage, "controls mobile");
      await mobilePage.waitForFunction(() => !document.querySelector('#toast-region .toast'));
      await mobilePage.screenshot({ path: '/private/tmp/octogate-controls-mobile.png', fullPage: true });
      assert(mobileControls.viewportWidth === 390, "Mobile viewport was not applied.");
      assert(await mobilePage.locator(".control-section").count() === 3, "Mobile controls lost one of the three sections.");
      const columns = await mobilePage.locator(".control-sections").evaluate(node => getComputedStyle(node).gridTemplateColumns);
      assert(!columns.includes(" "), `Mobile controls did not collapse to one column: ${columns}`);
      await mobilePage.locator('[data-action="edit-portfolio-controls"]').click();
      await mobilePage.locator("#portfolio-control-form").waitFor();
      const mobileDialog = await assertNoHorizontalOverflow(mobilePage, "control modal mobile");
      assert(mobileDialog.modals === 1, "Mobile control modal did not open.");
      await mobilePage.keyboard.press("Escape");
      await mobilePage.locator('[data-action="edit-robot-controls"]').first().click();
      await mobilePage.locator('#robot-control-form').waitFor();
      const robotDialog = await mobilePage.locator('#modal-root .modal').evaluate(node => {
        const box = node.getBoundingClientRect();
        return { modalLeft: box.left, modalRight: box.right, fields: [...node.querySelectorAll('input, select')].map(field => { const rect = field.getBoundingClientRect(); return { left: rect.left, right: rect.right }; }) };
      });
      assert(robotDialog.fields.every(field => field.left >= robotDialog.modalLeft - 1 && field.right <= robotDialog.modalRight + 1), 'Individual robot fields escaped the mobile modal.');
      await mobilePage.screenshot({ path: '/private/tmp/octogate-robot-settings-mobile.png' });
      await mobilePage.keyboard.press('Escape');
      await mobilePage.goto(`${baseUrl}/demo`, { waitUntil: 'networkidle' });
      await mobilePage.locator('#demo-section-select').selectOption('robots');
      await mobilePage.locator('#demo-robots-title').waitFor();
      await assertNoHorizontalOverflow(mobilePage, 'interactive demo mobile');
      await mobilePage.screenshot({ path: '/private/tmp/octogate-demo-workspace-mobile.png', fullPage: true });
      await mobilePage.goto(`${baseUrl}/evidence`, { waitUntil: 'networkidle' });
      await mobilePage.getByRole('heading', { name: 'What happened on mainnet' }).waitFor();
      await assertNoHorizontalOverflow(mobilePage, 'public evidence mobile');
      await mobilePage.goto(`${baseUrl}/evaluation`, { waitUntil: 'networkidle' });
      await mobilePage.getByRole('heading', { name: 'One portfolio for independent trading robots.' }).waitFor();
      await assertNoHorizontalOverflow(mobilePage, 'evaluation mobile');
      await mobile.close();

      assert(errors.length === 0, `Browser page errors: ${errors.join(" | ")}`);
      console.log(JSON.stringify({
        ok: true,
        browser: "Playwright Chromium",
        workflows: ["public landing", "diagnostic overlay exclusion", "sandbox registration", "virtual funding", "simulated order", "activity", "controls", "responsive modal", "visitor-isolated Alex demo", "Nova conflict and independent Orion", "demo reset/persistence", "public mainnet evidence", "read-only evaluation and machine resources"],
        viewports: { desktop: "1440x900", mobile: "390x844" },
        notes: ["No wallet or blockchain transaction was used by this smoke test.", "Sandbox state was isolated in a temporary local JSON store."],
      }, null, 2));
    } finally {
      await browser.close();
    }
  } catch (error) {
    console.error(error instanceof Error ? error.stack : error);
    if (serverOutput) console.error(serverOutput.slice(-4000));
    process.exitCode = 1;
  } finally {
    server.kill("SIGTERM");
    await Promise.race([
      new Promise(resolve => server.once("exit", resolve)),
      new Promise(resolve => setTimeout(resolve, 2_000)),
    ]);
    await Promise.all([rm(statePath, { force: true }), rm(authStatePath, { force: true })]);
  }
}

await run();
