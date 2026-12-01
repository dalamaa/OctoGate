(function installWalletDiagnosticsPage() {
  const diagnostics = window.OctoGateWalletDiagnostics;
  const expectedChainId = 1952;
  const expectedChainHex = '0x7a0';
  const expectedRpc = 'https://testrpc.xlayer.tech/terigon';
  const providers = [];
  const bound = new WeakSet();
  let selected;
  let accounts = [];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }

  function normalizeChainId(value) {
    if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? value : null;
    if (typeof value === 'bigint') return value >= 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (/^0x[0-9a-f]+$/i.test(text)) return Number.parseInt(text.slice(2), 16);
    if (/^[0-9]+$/.test(text)) return Number.parseInt(text, 10);
    return null;
  }

  function addProvider(provider, source, info = {}) {
    if (!provider || typeof provider.request !== 'function') return;
    if (!providers.some(candidate => candidate.provider === provider)) providers.push({ provider, source, info });
    diagnostics.rememberProvider(provider, source, info);
    if (!bound.has(provider) && provider.on) {
      bound.add(provider);
      provider.on('chainChanged', value => diagnostics.event(provider, 'chainChanged', value, { source, info }));
      provider.on('accountsChanged', value => diagnostics.event(provider, 'accountsChanged', value, { source, info }));
      provider.on('connect', value => diagnostics.event(provider, 'connect', value, { source, info }));
      provider.on('disconnect', value => diagnostics.event(provider, 'disconnect', value, { source, info }));
    }
  }

  function isOkx(candidate) {
    const label = [candidate.info?.name, candidate.info?.rdns, candidate.provider?.name, candidate.provider?.walletName].filter(Boolean).join(' ');
    return Boolean(candidate.provider.isOkxWallet || candidate.provider.isOKXWallet || /okx|okex/i.test(label));
  }

  function discover() {
    addProvider(window.okxwallet, 'window.okxwallet', { name: 'OKX Wallet' });
    addProvider(window.okxwallet?.ethereum, 'window.okxwallet.ethereum', { name: 'OKX Wallet' });
    if (Array.isArray(window.ethereum?.providers)) window.ethereum.providers.forEach((provider, index) => addProvider(provider, `window.ethereum.providers[${index}]`));
    addProvider(window.ethereum, 'window.ethereum');
    selected = providers.find(isOkx) || providers[0];
    updateProvider();
    return selected;
  }

  function updateProvider() {
    const node = document.querySelector('#diagnostic-provider');
    if (!node) return;
    if (!selected) { node.textContent = 'No EIP-1193 provider was discovered.'; return; }
    const identity = diagnostics.describeProvider(selected.provider, selected);
    node.innerHTML = `<strong>${escapeHtml(identity.providerId)}</strong> · ${escapeHtml(identity.source)}${identity.name ? ` · ${escapeHtml(identity.name)}` : ''}`;
  }

  function setStatus(message, detail = '') {
    const node = document.querySelector('#diagnostic-status');
    if (node) node.innerHTML = `<strong>${escapeHtml(message)}</strong>${detail ? ` · ${escapeHtml(detail)}` : ''}`;
  }

  function renderTrace() {
    const trace = diagnostics.snapshot();
    const node = document.querySelector('#diagnostic-trace');
    if (node) node.textContent = trace.length ? JSON.stringify(trace, null, 2) : 'No diagnostic events yet.';
  }

  function request(request) {
    if (!selected) discover();
    if (!selected) throw new Error('No EIP-1193 provider was discovered.');
    return diagnostics.request(selected.provider, request, selected);
  }

  async function probe() {
    discover();
    if (!selected) { setStatus('No provider found'); return; }
    const chainId = await request({ method: 'eth_chainId' });
    const networkVersion = await request({ method: 'net_version' });
    accounts = await request({ method: 'eth_accounts' });
    const chain = normalizeChainId(chainId);
    const network = normalizeChainId(networkVersion);
    setStatus(chain === expectedChainId && network === expectedChainId ? 'Provider reports X Layer testnet' : 'Provider reports a mismatch', `eth_chainId=${String(chainId)} · net_version=${String(networkVersion)} · accounts=${accounts.length}`);
  }

  async function requestAccounts() {
    discover();
    accounts = await request({ method: 'eth_requestAccounts' });
    setStatus('Account request completed', `accounts=${accounts.length}; no signature requested`);
  }

  async function switchNetwork() {
    discover();
    try {
      await request({ method: 'wallet_switchEthereumChain', params: [{ chainId: expectedChainHex }] });
    } catch (error) {
      if (error?.code !== 4902) throw error;
      await request({ method: 'wallet_addEthereumChain', params: [{ chainId: expectedChainHex, chainName: 'X Layer testnet', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: [expectedRpc], blockExplorerUrls: ['https://www.okx.com/web3/explorer/xlayer-test'] }] });
    }
    await probe();
  }

  async function signInProbe() {
    discover();
    accounts = await request({ method: 'eth_requestAccounts' });
    if (!accounts?.[0]) throw new Error('The provider returned no account.');
    const chainId = await request({ method: 'eth_chainId' });
    if (normalizeChainId(chainId) !== expectedChainId) throw new Error(`Switch to chain ${expectedChainId} before the explicit sign-in probe.`);
    let challenge;
    try {
      const response = await fetch('/v1/auth/nonce', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: accounts[0], chainId }) });
      challenge = await response.json();
      diagnostics.api('/v1/auth/nonce', { status: response.status, requestChainId: normalizeChainId(chainId), responseChainId: challenge.chainId, messageChainId: typeof challenge.message === 'string' ? challenge.message.match(/Chain ID:\s*([0-9]+)/i)?.[1] : undefined, error: response.ok ? undefined : challenge.error?.message });
      if (!response.ok) throw new Error(challenge.error?.message || 'Nonce request failed.');
    } catch (error) {
      setStatus('Nonce request failed', error.message);
      throw error;
    }
    const signature = await request({ method: 'personal_sign', params: [challenge.message, accounts[0]] });
    let session;
    try {
      const response = await fetch('/v1/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: accounts[0], chainId, nonce: challenge.nonce, signature }) });
      session = await response.json();
      diagnostics.api('/v1/auth/verify', { status: response.status, requestChainId: normalizeChainId(chainId), error: response.ok ? undefined : session.error?.message });
      if (!response.ok) throw new Error(session.error?.message || 'Signature verification failed.');
    } finally {
      if (session?.token) {
        await fetch('/v1/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${session.token}` } }).catch(() => undefined);
        diagnostics.api('/v1/auth/logout', { status: 'completed', sessionToken: 'not recorded' });
      }
    }
    setStatus('Explicit sign-in probe verified', 'signature value and session token were not recorded; session was immediately revoked');
  }

  window.addEventListener('eip6963:announceProvider', event => {
    const detail = event.detail || {};
    addProvider(detail.provider, `eip6963:${detail.info?.rdns || detail.info?.name || 'provider'}`, detail.info || {});
    discover();
  });
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  discover();
  window.addEventListener('octogate:wallet-diagnostic', renderTrace);
  renderTrace();

  document.addEventListener('click', event => {
    const action = event.target.closest('[data-diagnostic-action]')?.dataset.diagnosticAction;
    if (!action) return;
    const task = action === 'probe' ? probe : action === 'request-accounts' ? requestAccounts : action === 'switch' ? switchNetwork : action === 'sign-in' ? signInProbe : null;
    if (action === 'clear') { diagnostics.events.length = 0; renderTrace(); setStatus('Trace cleared'); return; }
    if (!task) return;
    event.target.disabled = true;
    Promise.resolve().then(task).catch(error => { diagnostics.api('diagnostic-action', { action, error: diagnostics.error(error) }); setStatus('Action failed', error.message); }).finally(() => { event.target.disabled = false; renderTrace(); });
  });
})();
