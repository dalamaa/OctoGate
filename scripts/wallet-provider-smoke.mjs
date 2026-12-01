import { spawn } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';
import { chromium } from 'playwright';

const port = 3051;
const baseUrl = `http://127.0.0.1:${port}`;
const statePath = `/private/tmp/octogate-wallet-provider-${process.pid}.json`;
const authPath = `/private/tmp/octogate-wallet-provider-auth-${process.pid}.json`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitForServer() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`${baseUrl}/health`)).ok) return;
    } catch { /* server is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('server did not start');
}

async function makeContext(browser, account, { failSwitch = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.exposeFunction('__octogateSignMessage', message => account.signMessage({ message }));
  await context.addInitScript(({ address, failSwitch: initialFailSwitch }) => {
    window.__fakeChainId = '1952';
    window.__fakeFailSwitch = initialFailSwitch;
    window.__fakeRequests = [];
    const listeners = new Map();
    const emit = (event, value) => (listeners.get(event) || []).forEach(listener => listener(value));
    const okx = {
      isOkxWallet: true,
      request: async ({ method, params }) => {
        window.__fakeRequests.push({ method, params });
        if (method === 'eth_chainId') return window.__fakeChainId;
        if (method === 'net_version') return window.__fakeChainId === '0xc4' ? '196' : '1952';
        if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [address];
        if (method === 'wallet_switchEthereumChain') {
          if (window.__fakeFailSwitch) throw Object.assign(new Error('User rejected network switch'), { code: 4001 });
          window.__fakeChainId = params?.[0]?.chainId === '0x7a0' ? '1952' : params?.[0]?.chainId;
          emit('chainChanged', window.__fakeChainId);
          return null;
        }
        if (method === 'wallet_addEthereumChain') { window.__fakeChainId = '1952'; emit('chainChanged', window.__fakeChainId); return null; }
        if (method === 'personal_sign') return window.__octogateSignMessage(params?.[0]);
        throw new Error(`unexpected provider method: ${method}`);
      },
      on: (event, listener) => { listeners.set(event, [...(listeners.get(event) || []), listener]); },
    };
    window.okxwallet = okx;
    window.ethereum = {
      request: async () => { throw new Error('The non-OKX provider should not be selected.'); },
      on: () => undefined,
      providers: [],
    };
  }, { address: account.address, failSwitch });
  return context;
}

async function run() {
  const account = privateKeyToAccount(generatePrivateKey());
  const server = spawn(process.execPath, ['--import', 'tsx', 'backend/src/server.ts'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), OCTOGATE_STATE_FILE: statePath, OCTOGATE_AUTH_STATE_FILE: authPath, OCTOGATE_RECONCILIATION_ENABLED: 'false' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverOutput = '';
  server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
  server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
  const browser = await chromium.launch({ headless: true });
  try {
    await waitForServer();

    const context = await makeContext(browser, account);
    const page = await context.newPage();
    await page.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const challengeRequest = page.waitForRequest(request => request.url().endsWith('/v1/auth/nonce') && request.method() === 'POST');
    await page.getByRole('button', { name: 'Connect wallet', exact: true }).first().click();
    const requestBody = JSON.parse((await challengeRequest).postData());
    await page.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    await page.getByRole('button', { name: 'Launch app', exact: true }).click();
    await page.locator('.mvp-status').first().waitFor();
    assert(requestBody.chainId === 1952, `frontend sent non-canonical challenge chain: ${JSON.stringify(requestBody)}`);
    assert((await page.evaluate(() => sessionStorage.getItem('octogate.session'))) !== null, 'OKX-compatible provider did not complete wallet authentication.');
    assert(/Wallet connected|Live portfolio unavailable/.test(await page.locator('.mvp-status').first().innerText()), 'Authenticated provider state was not rendered.');

    const diagnosticContext = await makeContext(browser, account);
    const diagnosticPage = await diagnosticContext.newPage();
    await diagnosticPage.goto(`${baseUrl}/wallet-diagnostics`, { waitUntil: 'networkidle' });
    assert((await diagnosticPage.evaluate(() => window.__fakeRequests.length)) === 0, 'Isolated diagnostic page requested a wallet method before an explicit action.');
    await diagnosticPage.getByRole('button', { name: 'Read provider state', exact: true }).click();
    assert(await diagnosticPage.evaluate(() => JSON.stringify(window.__fakeRequests.map(request => request.method))) === JSON.stringify(['eth_chainId', 'net_version', 'eth_accounts']), 'Diagnostic probe did not use the expected read-only provider sequence.');
    assert(!/"signature"\s*:/.test(await diagnosticPage.locator('#diagnostic-trace').innerText()), 'Diagnostic trace contained a signature value field.');
    await diagnosticPage.getByRole('button', { name: 'Run explicit sign-in probe', exact: true }).click();
    await diagnosticPage.getByText('Explicit sign-in probe verified').waitFor();
    const diagnosticMethods = await diagnosticPage.evaluate(() => window.__fakeRequests.map(request => request.method));
    assert(diagnosticMethods.includes('personal_sign'), 'Explicit diagnostic sign-in did not call personal_sign.');
    assert(!(await diagnosticPage.locator('#diagnostic-trace').innerText()).includes('signature value'), 'Diagnostic trace exposed signature content.');
    await diagnosticContext.close();
    await context.close();

    const mismatchContext = await makeContext(browser, account, { failSwitch: true });
    const mismatchPage = await mismatchContext.newPage();
    await mismatchPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await mismatchPage.evaluate(() => { window.__fakeChainId = '0xc4'; });
    await mismatchPage.getByRole('button', { name: 'Connect wallet', exact: true }).first().click();
    await mismatchPage.locator('button[data-action="switch-network"]').first().waitFor();
    assert(await mismatchPage.locator('button[data-action="switch-network"]').count() >= 2, 'Genuine mismatch did not expose a functional Switch network action.');
    await mismatchPage.evaluate(() => { window.__fakeFailSwitch = false; });
    await mismatchPage.locator('button[data-action="switch-network"]').first().click();
    await mismatchPage.waitForTimeout(100);
    assert(await mismatchPage.locator('button[data-action="switch-network"]').count() === 0, 'Switch network action did not clear the mismatch after provider confirmation.');
    await mismatchContext.close();

    console.log(JSON.stringify({
      ok: true,
      mode: 'wallet-provider-compatibility-smoke',
      passed: ['OKX provider preferred over window.ethereum', 'decimal eth_chainId normalized to 1952', 'auth challenge used canonical chain ID', 'wallet signature session completed', 'wrong-chain state exposed Switch network', 'confirmed switch cleared mismatch'],
      notes: ['The provider is an ephemeral EIP-1193 harness; no wallet extension or blockchain transaction was used.', 'Backend signature verification is covered separately by npm run test:wallet-auth.'],
    }, null, 2));
  } catch (error) {
    if (serverOutput) console.error(serverOutput.slice(-4000));
    throw error;
  } finally {
    await browser.close();
    server.kill('SIGTERM');
    await Promise.all([rm(statePath, { force: true }), rm(authPath, { force: true })]);
  }
}

await run();
