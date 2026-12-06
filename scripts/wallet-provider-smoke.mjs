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

async function makeContext(browser, account, { wallets = ['okx'], chainId = '1952', failSwitch = false, unknownSwitchOnce = false, eip6963 = true, nativeOkxAlongsideEip = false, eipNetVersionFailure = false, staleSession = false, staleProviderAvailable = false, signDelayMs = 0, announcementDelayMs = 0, rotateEip6963Identity = false, viewport = { width: 1440, height: 900 } } = {}) {
  const context = await browser.newContext({ viewport });
  await context.exposeFunction('__octogateSignMessage', message => account.signMessage({ message }));
  await context.addInitScript(({ address, initialWallets, initialChainId, failSwitch: initialFailSwitch, unknownSwitchOnce: initialUnknownSwitchOnce, eip6963: initialEip6963, nativeOkxAlongsideEip: initialNativeOkxAlongsideEip, eipNetVersionFailure: initialEipNetVersionFailure, initialStaleSession, initialStaleProviderAvailable, initialSignDelayMs, initialAnnouncementDelayMs, initialRotateEip6963Identity }) => {
    window.__fakeChainId = initialChainId;
    window.__fakeFailSwitch = initialFailSwitch;
    window.__fakeUnknownSwitchOnce = initialUnknownSwitchOnce;
    window.__fakeRequests = [];
    window.__fakeProviderIdentities = [];
    const listenersByProvider = new WeakMap();
    const emit = (provider, event, value) => (listenersByProvider.get(provider)?.get(event) || []).forEach(listener => listener(value));
    const makeProvider = (label, brand, failNetVersion = false) => {
      const listeners = new Map();
      const provider = {
        walletName: brand === 'okx' ? 'OKX Wallet' : 'MetaMask',
        ...(brand === 'okx' ? { isOkxWallet: true } : { isMetaMask: true }),
        request: async ({ method, params }) => {
          window.__fakeRequests.push({ provider: label, method });
          if (method === 'eth_chainId') return window.__fakeChainId;
          if (method === 'net_version' && failNetVersion) throw Object.assign(new Error('JsonRpcEngine: Response has no error or result for request'), { code: -32603 });
          if (method === 'net_version') return window.__fakeChainId === '0xc4' ? '196' : '1952';
          if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [address];
          if (method === 'wallet_switchEthereumChain') {
            if (window.__fakeFailSwitch) throw Object.assign(new Error('User rejected network switch'), { code: 4001 });
            if (window.__fakeUnknownSwitchOnce) { window.__fakeUnknownSwitchOnce = false; throw Object.assign(new Error('Unknown chain'), { code: 4902 }); }
            window.__fakeChainId = params?.[0]?.chainId;
            emit(provider, 'chainChanged', window.__fakeChainId);
            return null;
          }
          if (method === 'wallet_addEthereumChain') { window.__fakeChainId = params?.[0]?.chainId; emit(provider, 'chainChanged', window.__fakeChainId); return null; }
          if (method === 'personal_sign') {
            if (initialSignDelayMs > 0) await new Promise(resolve => setTimeout(resolve, initialSignDelayMs));
            return window.__octogateSignMessage(params?.[0]);
          }
          throw new Error(`unexpected provider method: ${method}`);
        },
        on: (event, listener) => { listeners.set(event, [...(listeners.get(event) || []), listener]); listenersByProvider.set(provider, listeners); },
      };
      return provider;
    };
    for (const [walletIndex, brand] of initialWallets.entries()) {
      const duplicateBrand = initialWallets.filter(candidate => candidate === brand).length > 1;
      const providerLabel = initialEip6963 ? `eip6963-${brand}${duplicateBrand ? `-${walletIndex}` : ''}` : brand === 'okx' ? 'native-okx' : 'legacy-metamask';
      const provider = makeProvider(providerLabel, brand, brand === 'okx' && initialEipNetVersionFailure);
      if (initialEip6963) {
        const uuid = initialRotateEip6963Identity ? crypto.randomUUID() : `00000000-0000-4000-8000-${brand === 'okx' ? '000000000001' : '000000000002'}`;
        const providerInstanceId = crypto.randomUUID();
        window.__fakeProviderIdentities.push({ brand, uuid, providerInstanceId });
        window.addEventListener('eip6963:requestProvider', () => {
          const announce = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info: { uuid, name: brand === 'okx' ? 'OKX Wallet' : 'MetaMask', rdns: brand === 'okx' ? 'com.okex.wallet' : 'io.metamask' }, provider } }));
          if (initialAnnouncementDelayMs > 0) window.setTimeout(announce, initialAnnouncementDelayMs);
          else announce();
        });
      }
      if (initialEip6963 && brand === 'okx' && initialNativeOkxAlongsideEip) window.okxwallet = makeProvider('native-okx', 'okx', false);
      if (!initialEip6963 && brand === 'okx') window.okxwallet = provider;
      if (!initialEip6963 && brand === 'metamask') window.ethereum = provider;
    }
    if (initialEip6963) window.ethereum = { providers: [] };
    if (initialStaleSession) {
      sessionStorage.setItem('octogate.session', 'stale-session-token');
      sessionStorage.setItem('octogate.provider', JSON.stringify({ source: 'eip6963:io.metamask', uuid: initialStaleProviderAvailable ? '00000000-0000-4000-8000-000000000002' : 'missing-wallet', brand: 'metamask' }));
    }
  }, { address: account.address, initialWallets: wallets, initialChainId: chainId, failSwitch, unknownSwitchOnce, eip6963, nativeOkxAlongsideEip, eipNetVersionFailure, initialStaleSession: staleSession, initialStaleProviderAvailable: staleProviderAvailable, initialSignDelayMs: signDelayMs, initialAnnouncementDelayMs: announcementDelayMs, initialRotateEip6963Identity: rotateEip6963Identity });
  return context;
}

async function openWalletPicker(page) {
  await page.getByRole('button', { name: 'Connect wallet', exact: true }).first().click();
  await page.getByRole('dialog', { name: 'Connect a wallet' }).waitFor();
}

async function chooseWallet(page, label) {
  const option = page.locator('[data-action="select-wallet"]').filter({ hasText: label }).first();
  await option.waitFor();
  await option.click();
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

    const noWalletContext = await makeContext(browser, account, { wallets: [], viewport: { width: 390, height: 844 } });
    const noWalletPage = await noWalletContext.newPage();
    await noWalletPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(noWalletPage);
    assert(await noWalletPage.getByText('No compatible wallet detected').count() === 1, 'No-wallet environment did not show the explicit empty state.');
    assert(await noWalletPage.evaluate(() => window.__fakeRequests.length) === 0, 'No-wallet picker requested a provider method.');
    await noWalletPage.getByRole('button', { name: 'Refresh wallets', exact: true }).click();
    assert(await noWalletPage.getByText('No compatible wallet detected').count() === 1, 'No-wallet refresh did not preserve the empty state.');
    await noWalletContext.close();

    const staleContext = await makeContext(browser, account, { wallets: [], staleSession: true });
    const stalePage = await staleContext.newPage();
    await stalePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await stalePage.getByText('Wallet session paused', { exact: false }).waitFor();
    assert(await stalePage.evaluate(() => window.__fakeRequests.length) === 0, 'Unavailable wallet session attempted account discovery during restore.');
    assert(await stalePage.evaluate(() => sessionStorage.getItem('octogate.session') !== null && sessionStorage.getItem('octogate.provider') !== null), 'Temporarily unavailable wallet session was cleared during restore.');
    await staleContext.close();

    const failedRestoreContext = await makeContext(browser, account, { wallets: ['metamask'], staleSession: true, staleProviderAvailable: true });
    const failedRestorePage = await failedRestoreContext.newPage();
    await failedRestorePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await failedRestorePage.locator('.public-nav [data-action="connect-wallet"]').filter({ hasText: 'Connect wallet' }).waitFor();
    assert(await failedRestorePage.evaluate(() => sessionStorage.getItem('octogate.session') === null && sessionStorage.getItem('octogate.provider') === null), 'Failed session restoration did not clear stale browser credentials.');
    await failedRestoreContext.close();

    const nativeContext = await makeContext(browser, account, { wallets: ['okx'], eip6963: false, signDelayMs: 300 });
    const nativePage = await nativeContext.newPage();
    let createPortfolioPrepare;
    await nativePage.route('**/v1/config', async route => {
      const response = await route.fetch();
      const payload = await response.json();
      payload.addresses.factory = '0xdD11F20FB64eeC92A8dEE743eB375Ff46376C177';
      await route.fulfill({ status: response.status(), contentType: 'application/json', body: JSON.stringify(payload) });
    });
    await nativePage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await nativePage.route('**/v1/live/transactions/prepare', async route => {
      createPortfolioPrepare = JSON.parse(route.request().postData() || '{}');
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ transaction: { action: 'createPortfolio', chainId: 1952, from: account.address, to: '0x0000000000000000000000000000000000000001', data: '0x', value: '0x0', broadcast: false, requiresUserConfirmation: true } }) });
    });
    await nativePage.route('**/v1/auth/verify', async route => { await new Promise(resolve => setTimeout(resolve, 250)); await route.continue(); });
    await nativePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(nativePage);
    assert(await nativePage.getByRole('dialog').getByText('OKX Wallet').count() === 1, 'Native OKX provider was not shown in the wallet picker.');
    const nativeChallenge = nativePage.waitForRequest(request => request.url().endsWith('/v1/auth/nonce') && request.method() === 'POST');
    await chooseWallet(nativePage, 'OKX Wallet');
    await nativePage.getByText('Awaiting wallet signature', { exact: false }).waitFor();
    await nativePage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    assert(JSON.parse((await nativeChallenge).postData()).chainId === 1952, 'Native wallet challenge did not use chain 1952.');
    const nativeRequests = await nativePage.evaluate(() => window.__fakeRequests);
    assert(nativeRequests.filter(request => request.method === 'eth_requestAccounts').length === 1, 'Native OKX received duplicate account requests.');
    assert(nativeRequests.filter(request => request.method === 'personal_sign').length === 1, 'Native OKX received duplicate signature requests.');
    assert(nativeRequests.every(request => request.provider === 'native-okx'), 'Native authentication mixed provider instances.');
    const connectedHeader = await nativePage.locator('.wallet-address').first().textContent();
    assert(connectedHeader && connectedHeader.trim() !== 'Connect wallet', 'Authenticated session still rendered Connect wallet in the global header.');
    await nativePage.locator('[data-action="open-portfolio"]').click();
    await nativePage.locator('#app-view').getByText('Wallet connected', { exact: false }).waitFor();
    const createPortfolioButton = nativePage.locator('#app-view').getByRole('button', { name: 'Create portfolio', exact: true }).first();
    await createPortfolioButton.waitFor();
    await createPortfolioButton.click();
    await nativePage.getByRole('dialog', { name: 'Create your portfolio' }).getByRole('button', { name: 'Prepare portfolio creation', exact: true }).evaluate(button => button.click());
    await nativePage.waitForTimeout(100);
    const onboardingRequests = await nativePage.evaluate(() => window.__fakeRequests);
    assert(createPortfolioPrepare?.action === 'createPortfolio', `Create portfolio onboarding did not prepare the factory action while no portfolio was hydrated. Provider requests: ${JSON.stringify(onboardingRequests)}`);
    const beforeReloadRequests = await nativePage.evaluate(() => window.__fakeRequests.length);
    await nativePage.reload({ waitUntil: 'networkidle' });
    await nativePage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const restoredHeader = await nativePage.locator('.wallet-address').first().textContent();
    assert(restoredHeader && restoredHeader.trim() !== 'Connect wallet', 'Persisted authenticated session reverted to Connect wallet after reload.');
    const restoreRequests = await nativePage.evaluate(() => window.__fakeRequests);
    assert(!restoreRequests.some(request => request.method === 'personal_sign' || request.method === 'eth_requestAccounts'), 'Session restoration requested a new wallet prompt.');
    assert(beforeReloadRequests > 0 && restoreRequests.some(request => request.method === 'eth_accounts'), 'Session restoration did not discover the selected account.');
    await nativePage.locator('[data-action="open-portfolio"]').click();
    await nativePage.locator('#app-view').getByText('Wallet connected', { exact: false }).waitFor();
    await nativePage.locator('#app-view').getByRole('button', { name: 'Create portfolio', exact: true }).first().waitFor();
    await nativePage.locator('button[data-action="disconnect-wallet"]').first().click();
    await nativePage.waitForFunction(() => sessionStorage.getItem('octogate.session') === null && sessionStorage.getItem('octogate.provider') === null);
    assert((await nativePage.locator('.wallet-address').first().textContent()).trim() === 'Connect wallet', 'Disconnect did not clear the global wallet state.');
    await nativeContext.close();

    const delayedContext = await makeContext(browser, account, { wallets: ['metamask'], announcementDelayMs: 600 });
    const delayedPage = await delayedContext.newPage();
    await delayedPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in delayed discovery smoke.' } }) }));
    await delayedPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(delayedPage);
    await chooseWallet(delayedPage, 'MetaMask');
    await delayedPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    await delayedPage.reload({ waitUntil: 'networkidle' });
    await delayedPage.waitForFunction(() => {
      const label = document.querySelector('.wallet-address')?.textContent?.trim();
      return Boolean(label && label.includes('…') && !label.includes('Restoring'));
    });
    const delayedRestoreRequests = await delayedPage.evaluate(() => window.__fakeRequests);
    assert(delayedRestoreRequests.some(request => request.method === 'eth_accounts'), 'Delayed EIP-6963 restoration did not discover the account.');
    assert(!delayedRestoreRequests.some(request => request.method === 'eth_requestAccounts' || request.method === 'personal_sign'), 'Delayed EIP-6963 restoration requested a new wallet prompt.');
    assert(await delayedPage.evaluate(() => sessionStorage.getItem('octogate.session') !== null && sessionStorage.getItem('octogate.provider') !== null), 'Delayed provider announcement caused a valid session to be cleared.');
    assert((await delayedPage.locator('.wallet-address').first().textContent())?.includes('…'), 'Delayed provider restoration did not restore the authenticated header.');
    await delayedContext.close();

    const rotatingUuidContext = await makeContext(browser, account, { wallets: ['metamask'], rotateEip6963Identity: true });
    const rotatingUuidPage = await rotatingUuidContext.newPage();
    await rotatingUuidPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in rotating UUID smoke.' } }) }));
    await rotatingUuidPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(rotatingUuidPage);
    await chooseWallet(rotatingUuidPage, 'MetaMask');
    await rotatingUuidPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const firstPageIdentity = await rotatingUuidPage.evaluate(() => window.__fakeProviderIdentities.find(identity => identity.brand === 'metamask'));
    const persistedProvider = await rotatingUuidPage.evaluate(() => JSON.parse(sessionStorage.getItem('octogate.provider') || 'null'));
    assert(firstPageIdentity?.uuid && firstPageIdentity?.providerInstanceId, 'Rotating UUID harness did not expose the first page-scoped provider identity.');
    assert(persistedProvider && !Object.hasOwn(persistedProvider, 'uuid'), 'OctoGate persisted a page-scoped EIP-6963 UUID after authentication.');
    await rotatingUuidPage.evaluate(staleUuid => {
      const metadata = JSON.parse(sessionStorage.getItem('octogate.provider') || 'null');
      metadata.uuid = staleUuid;
      sessionStorage.setItem('octogate.provider', JSON.stringify(metadata));
    }, firstPageIdentity.uuid);
    await rotatingUuidPage.reload({ waitUntil: 'networkidle' });
    await rotatingUuidPage.waitForFunction(() => {
      const label = document.querySelector('.wallet-address')?.textContent?.trim();
      return Boolean(label && label.includes('…') && !label.includes('Restoring'));
    });
    const secondPageIdentity = await rotatingUuidPage.evaluate(() => window.__fakeProviderIdentities.find(identity => identity.brand === 'metamask'));
    assert(secondPageIdentity?.uuid !== firstPageIdentity.uuid, 'Reloaded MetaMask provider reused the previous page UUID in the rotating UUID regression.');
    assert(secondPageIdentity?.providerInstanceId !== firstPageIdentity.providerInstanceId, 'Reloaded MetaMask provider reused the previous page provider object identity in the rotating UUID regression.');
    const rotatingRestoreRequests = await rotatingUuidPage.evaluate(() => window.__fakeRequests);
    assert(rotatingRestoreRequests.some(request => request.method === 'eth_accounts') && rotatingRestoreRequests.some(request => request.method === 'eth_chainId'), 'Rotating UUID restoration did not validate the re-announced provider account and chain.');
    assert(!rotatingRestoreRequests.some(request => request.method === 'eth_requestAccounts' || request.method === 'personal_sign'), 'Rotating UUID restoration opened an account or signature prompt.');
    const migratedProvider = await rotatingUuidPage.evaluate(() => JSON.parse(sessionStorage.getItem('octogate.provider') || '{}'));
    assert(!Object.hasOwn(migratedProvider, 'uuid') && migratedProvider.rdns === 'io.metamask' && migratedProvider.brand === 'metamask', `Successful restoration did not migrate to stable wallet metadata: ${JSON.stringify(migratedProvider)}`);
    await rotatingUuidContext.close();

    const ambiguousContext = await makeContext(browser, account, { wallets: ['metamask', 'metamask'], rotateEip6963Identity: true });
    const ambiguousPage = await ambiguousContext.newPage();
    await ambiguousPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in ambiguous provider smoke.' } }) }));
    await ambiguousPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(ambiguousPage);
    assert(await ambiguousPage.locator('[data-action="select-wallet"]').filter({ hasText: 'MetaMask' }).count() === 2, 'Ambiguous provider harness did not expose two explicit MetaMask choices.');
    await ambiguousPage.locator('[data-action="select-wallet"]').filter({ hasText: 'MetaMask' }).first().click();
    await ambiguousPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    await ambiguousPage.reload({ waitUntil: 'networkidle' });
    await ambiguousPage.getByText('Choose your wallet', { exact: true }).first().waitFor();
    const ambiguousRestoreRequests = await ambiguousPage.evaluate(() => window.__fakeRequests);
    assert(!ambiguousRestoreRequests.some(request => ['eth_accounts', 'eth_chainId', 'eth_requestAccounts', 'personal_sign'].includes(request.method)), 'Ambiguous restoration contacted a provider before explicit selection.');
    assert(await ambiguousPage.evaluate(() => sessionStorage.getItem('octogate.session') !== null && sessionStorage.getItem('octogate.provider') !== null), 'Ambiguous restoration cleared the retained session before explicit selection.');
    await ambiguousContext.close();

    const metaMaskContext = await makeContext(browser, account, { wallets: ['metamask'] });
    const metaMaskPage = await metaMaskContext.newPage();
    await metaMaskPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await metaMaskPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(metaMaskPage);
    assert(await metaMaskPage.getByRole('dialog').getByText('MetaMask').count() === 1, 'MetaMask provider was not shown.');
    assert(await metaMaskPage.getByRole('dialog').getByText('OKX Wallet').count() === 0, 'MetaMask-only environment displayed an unavailable OKX wallet.');
    await chooseWallet(metaMaskPage, 'MetaMask');
    await metaMaskPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const metaMaskRequests = await metaMaskPage.evaluate(() => window.__fakeRequests);
    assert(metaMaskRequests.every(request => request.provider === 'eip6963-metamask'), 'MetaMask authentication used another provider.');
    assert(metaMaskRequests.filter(request => request.method === 'personal_sign').length === 1, 'MetaMask authentication prompted more than once for signing.');
    await metaMaskContext.close();

    const legacyContext = await makeContext(browser, account, { wallets: ['metamask'], eip6963: false });
    const legacyPage = await legacyContext.newPage();
    await legacyPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await legacyPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(legacyPage);
    await chooseWallet(legacyPage, 'MetaMask');
    await legacyPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    assert((await legacyPage.evaluate(() => window.__fakeRequests)).every(request => request.provider === 'legacy-metamask'), 'Legacy injected provider fallback did not stay selected.');
    await legacyContext.close();

    const multiContext = await makeContext(browser, account, { wallets: ['okx', 'metamask'] });
    const multiPage = await multiContext.newPage();
    await multiPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await multiPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(multiPage);
    const pickerNames = await multiPage.locator('[data-action="select-wallet"] strong').allTextContents();
    assert(pickerNames.includes('OKX Wallet') && pickerNames.includes('MetaMask'), `Multiple-wallet picker did not show both wallets: ${pickerNames.join(', ')}`);
    await chooseWallet(multiPage, 'MetaMask');
    await multiPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const multiRequests = await multiPage.evaluate(() => window.__fakeRequests);
    assert(multiRequests.every(request => request.provider === 'eip6963-metamask'), 'Selecting MetaMask silently substituted another provider.');
    assert(multiRequests.filter(request => request.method === 'eth_requestAccounts').length === 1 && multiRequests.filter(request => request.method === 'personal_sign').length === 1, 'Multiple-wallet selection caused duplicate auth prompts.');
    await multiContext.close();

    const eipContext = await makeContext(browser, account, { wallets: ['okx'], eipNetVersionFailure: true, nativeOkxAlongsideEip: true });
    const eipPage = await eipContext.newPage();
    await eipPage.route('**/v1/live/portfolio', route => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'LIVE_PORTFOLIO_NOT_FOUND', message: 'No portfolio in provider compatibility smoke.' } }) }));
    await eipPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await openWalletPicker(eipPage);
    assert(await eipPage.locator('[data-action="select-wallet"]').count() === 1, 'One OKX installation exposed duplicate customer wallet choices.');
    assert(!(await eipPage.getByRole('dialog', { name: 'Connect a wallet' }).innerText()).includes('EIP-6963'), 'Customer wallet picker leaked provider discovery terminology.');
    await chooseWallet(eipPage, 'OKX Wallet');
    await eipPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const eipRequests = await eipPage.evaluate(() => window.__fakeRequests);
    assert(eipRequests.every(request => request.provider === 'eip6963-okx'), 'EIP-6963 authentication mixed native and EIP-6963 provider instances.');
    assert(!eipRequests.some(request => request.method === 'net_version'), 'Application authentication made optional net_version a dependency.');
    assert(eipRequests.filter(request => request.method === 'personal_sign').length === 1, 'EIP-6963 authentication prompted more than once for signing.');
    await eipContext.close();

    const diagnosticContext = await makeContext(browser, account, { wallets: ['okx'], eipNetVersionFailure: true });
    const diagnosticPage = await diagnosticContext.newPage();
    await diagnosticPage.goto(`${baseUrl}/wallet-diagnostics`, { waitUntil: 'networkidle' });
    assert((await diagnosticPage.evaluate(() => window.__fakeRequests.length)) === 0, 'Isolated diagnostic page requested a wallet method before an explicit action.');
    await diagnosticPage.getByRole('button', { name: 'Probe EIP-6963 provider', exact: true }).click();
    await diagnosticPage.getByText('Provider reports X Layer testnet').waitFor();
    const eipProbe = await diagnosticPage.evaluate(() => window.__fakeRequests.filter(request => request.provider === 'eip6963-okx').map(request => request.method));
    assert(JSON.stringify(eipProbe) === JSON.stringify(['eth_chainId', 'net_version', 'eth_accounts']), 'Optional net_version failure did not allow the isolated probe to continue.');
    await diagnosticPage.getByRole('button', { name: 'Sign in with EIP-6963', exact: true }).click();
    await diagnosticPage.getByText('Explicit sign-in probe verified').waitFor();
    assert(!(await diagnosticPage.locator('#diagnostic-trace').innerText()).includes('signature value'), 'Diagnostic trace exposed signature content.');
    await diagnosticContext.close();

    const mainnetDiagnosticContext = await makeContext(browser, account, { wallets: ['okx'], chainId: '0xc4', eipNetVersionFailure: true });
    const mainnetDiagnosticPage = await mainnetDiagnosticContext.newPage();
    await mainnetDiagnosticPage.route('**/v1/config', async route => {
      const response = await route.fetch();
      const payload = await response.json();
      payload.chain = { ...payload.chain, id: 196, name: 'X Layer mainnet', rpcUrl: 'https://rpc.xlayer.tech', explorerUrl: 'https://www.okx.com/web3/explorer/xlayer' };
      await route.fulfill({ status: response.status(), contentType: 'application/json', body: JSON.stringify(payload) });
    });
    await mainnetDiagnosticPage.goto(`${baseUrl}/wallet-diagnostics`, { waitUntil: 'networkidle' });
    await mainnetDiagnosticPage.getByText('Expected network: X Layer mainnet · chain 196 · 0xc4', { exact: true }).waitFor();
    await mainnetDiagnosticPage.getByRole('button', { name: 'Probe EIP-6963 provider', exact: true }).click();
    await mainnetDiagnosticPage.getByText('Provider reports X Layer mainnet').waitFor();
    const mainnetProbe = await mainnetDiagnosticPage.evaluate(() => window.__fakeRequests.filter(request => request.provider === 'eip6963-okx').map(request => request.method));
    assert(JSON.stringify(mainnetProbe) === JSON.stringify(['eth_chainId', 'net_version', 'eth_accounts']), 'Mainnet diagnostic did not use the configured chain or continue after optional net_version failure.');
    await mainnetDiagnosticContext.close();

    const mainnetSwitchContext = await makeContext(browser, account, { wallets: ['okx'], chainId: '0x7a0' });
    const mainnetSwitchPage = await mainnetSwitchContext.newPage();
    await mainnetSwitchPage.route('**/v1/config', async route => {
      const response = await route.fetch();
      const payload = await response.json();
      payload.chain = { ...payload.chain, id: 196, name: 'X Layer mainnet', rpcUrl: 'https://rpc.xlayer.tech', explorerUrl: 'https://www.okx.com/web3/explorer/xlayer' };
      await route.fulfill({ status: response.status(), contentType: 'application/json', body: JSON.stringify(payload) });
    });
    await mainnetSwitchPage.goto(`${baseUrl}/wallet-diagnostics`, { waitUntil: 'networkidle' });
    await mainnetSwitchPage.getByRole('button', { name: 'Switch EIP-6963 OKX to X Layer mainnet' }).click();
    await mainnetSwitchPage.getByText('Network switch confirmed').waitFor();
    const switchRequests = await mainnetSwitchPage.evaluate(() => window.__fakeRequests.filter(request => request.provider === 'eip6963-okx').map(request => request.method));
    assert(JSON.stringify(switchRequests) === JSON.stringify(['eth_chainId', 'wallet_switchEthereumChain', 'eth_chainId']), 'EIP-6963 diagnostic switch did not re-query the selected provider or requested authentication.');
    assert((await mainnetSwitchPage.locator('#diagnostic-trace').innerText()).includes('network-switch-result'), 'Diagnostic trace omitted the network-switch result.');
    await mainnetSwitchContext.close();

    const nativeSwitchContext = await makeContext(browser, account, { wallets: ['okx'], chainId: '0x7a0', eip6963: false, unknownSwitchOnce: true });
    const nativeSwitchPage = await nativeSwitchContext.newPage();
    await nativeSwitchPage.route('**/v1/config', async route => {
      const response = await route.fetch();
      const payload = await response.json();
      payload.chain = { ...payload.chain, id: 196, name: 'X Layer mainnet', rpcUrl: 'https://rpc.xlayer.tech', explorerUrl: 'https://www.okx.com/web3/explorer/xlayer' };
      await route.fulfill({ status: response.status(), contentType: 'application/json', body: JSON.stringify(payload) });
    });
    await nativeSwitchPage.goto(`${baseUrl}/wallet-diagnostics`, { waitUntil: 'networkidle' });
    await nativeSwitchPage.getByRole('button', { name: 'Switch native OKX to X Layer mainnet' }).click();
    await nativeSwitchPage.getByText('Network switch confirmed').waitFor();
    const nativeSwitchRequests = await nativeSwitchPage.evaluate(() => window.__fakeRequests.filter(request => request.provider === 'native-okx').map(request => request.method));
    assert(JSON.stringify(nativeSwitchRequests) === JSON.stringify(['eth_chainId', 'wallet_switchEthereumChain', 'wallet_addEthereumChain', 'eth_chainId']), 'Native diagnostic unknown-chain flow did not add the chain and re-query the same provider.');
    await nativeSwitchContext.close();

    const mismatchContext = await makeContext(browser, account, { wallets: ['okx'], eip6963: false, failSwitch: true });
    const mismatchPage = await mismatchContext.newPage();
    await mismatchPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await mismatchPage.evaluate(() => { window.__fakeChainId = '0xc4'; });
    await openWalletPicker(mismatchPage);
    await chooseWallet(mismatchPage, 'OKX Wallet');
    await mismatchPage.locator('button[data-action="switch-network"]').first().waitFor();
    const beforeManualSwitch = await mismatchPage.evaluate(() => window.__fakeRequests.map(request => request.method));
    assert(!beforeManualSwitch.includes('wallet_switchEthereumChain') && !beforeManualSwitch.includes('eth_requestAccounts') && !beforeManualSwitch.includes('personal_sign'), 'Wallet selection automatically switched network or requested authentication before the explicit switch action.');
    assert(await mismatchPage.locator('button[data-action="switch-network"]').count() >= 1, 'Genuine chain mismatch did not expose a functional Switch network action.');
    await mismatchPage.locator('button[data-action="switch-network"]').first().click();
    await mismatchPage.getByText('Network switch failed').waitFor();
    assert(await mismatchPage.locator('button[data-action="switch-network"]').count() >= 1, 'A rejected switch cleared the mismatch despite no provider confirmation.');
    assert(!(await mismatchPage.evaluate(() => window.__fakeRequests.map(request => request.method))).includes('personal_sign'), 'A rejected switch proceeded to authentication.');
    await mismatchPage.evaluate(() => { window.__fakeFailSwitch = false; });
    await mismatchPage.locator('button[data-action="switch-network"]').first().click();
    await mismatchPage.waitForTimeout(100);
    assert(await mismatchPage.locator('button[data-action="switch-network"]').count() === 0, 'Switch network action did not clear the mismatch after provider confirmation.');
    const afterManualSwitch = await mismatchPage.evaluate(() => window.__fakeRequests.map(request => request.method));
    assert(JSON.stringify(afterManualSwitch.slice(-3)) === JSON.stringify(['eth_chainId', 'wallet_switchEthereumChain', 'eth_chainId']), 'Main app did not switch and re-query the same selected provider.');
    assert(!afterManualSwitch.includes('personal_sign'), 'Network switch unexpectedly requested an authentication signature.');
    await openWalletPicker(mismatchPage);
    await chooseWallet(mismatchPage, 'OKX Wallet');
    await mismatchPage.waitForFunction(() => sessionStorage.getItem('octogate.session') !== null);
    const afterAuth = await mismatchPage.evaluate(() => window.__fakeRequests.map(request => request.method));
    assert(afterAuth.filter(method => method === 'personal_sign').length === 1, 'Authentication did not request exactly one signature after confirmed network switch.');
    await mismatchContext.close();

    console.log(JSON.stringify({
      ok: true,
      mode: 'multi-wallet-provider-compatibility-smoke',
      passed: ['explicit no-wallet state', 'temporarily unavailable wallet session retained', 'expired session cleared after backend 401', 'native OKX selection', 'MetaMask EIP-6963 selection', 'legacy injected fallback', 'multiple-wallet explicit selection', 'one account request and one signature per auth', 'visible awaiting-signature and connected states', 'authenticated header state', 'session restoration without a prompt', 'delayed EIP-6963 restoration without clearing the session', 'rotating EIP-6963 UUID and provider object restoration', 'legacy persisted UUID migration', 'ambiguous stable wallet hints require explicit selection', 'authenticated no-portfolio Create portfolio onboarding', 'explicit disconnect clears session state', 'EIP-6963 optional net_version failure', 'mainnet-configured diagnostic chain', 'explicit EIP-6963 switch and re-query', 'native OKX unknown-chain add and re-query', 'no automatic switch or signature before direct click', 'rejected switch remains blocked', 'selected-provider network switching and one post-switch signature'],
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
