(function installWalletDiagnosticsPage() {
  const diagnostics = window.OctoGateWalletDiagnostics;
  let expectedChainId = null;
  let expectedChainHex = null;
  let expectedChainName = null;
  let expectedRpc = null;
  let expectedExplorer = null;
  const providers = [];
  const bound = new WeakSet();
  let selected;
  let accounts = [];
  const optionalDiagnosticTimeoutMs = 2000;

  function renderExpectedNetwork() {
    const text = expectedChainId === null
      ? 'Expected network: unavailable until the application configuration loads.'
      : `Expected network: ${expectedChainName} · chain ${expectedChainId} · ${expectedChainHex}`;
    const node = document.querySelector('#diagnostic-network');
    if (node) node.textContent = text;
    document.querySelectorAll('[data-diagnostic-action^="switch-"]').forEach(button => {
      const interfaceName = button.dataset.diagnosticAction === 'switch-native' ? 'native OKX' : 'EIP-6963 OKX';
      button.textContent = expectedChainName ? `Switch ${interfaceName} to ${expectedChainName}` : `Switch ${interfaceName}`;
    });
  }

  async function loadApplicationNetwork() {
    try {
      const response = await fetch('/v1/config', { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Configuration request returned ${response.status}.`);
      const config = await response.json();
      const chain = config?.chain;
      if (!chain || !Number.isSafeInteger(Number(chain.id)) || Number(chain.id) < 0 || typeof chain.name !== 'string' || typeof chain.rpcUrl !== 'string') {
        throw new Error('The application returned an invalid wallet network configuration.');
      }
      expectedChainId = Number(chain.id);
      expectedChainHex = `0x${expectedChainId.toString(16)}`;
      expectedChainName = chain.name;
      expectedRpc = chain.rpcUrl;
      expectedExplorer = typeof chain.explorerUrl === 'string' ? chain.explorerUrl : expectedExplorer;
      diagnostics?.api('diagnostic-config', { status: 'loaded', chainId: expectedChainId, chainName: expectedChainName });
    } catch (error) {
      diagnostics?.api('diagnostic-config', { status: 'unavailable', error: diagnostics?.error(error) });
    }
    renderExpectedNetwork();
  }

  function requireApplicationNetwork() {
    if (expectedChainId === null || !expectedChainHex || !expectedChainName || !expectedRpc) {
      throw new Error('OctoGate network configuration is unavailable. Refresh and try again.');
    }
  }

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
    const existing = providers.find(candidate => candidate.provider === provider && candidate.source === source);
    if (existing) existing.info = { ...existing.info, ...info };
    else providers.push({ provider, source, info });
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
    selected = providers.find(candidate => candidate.source.startsWith('eip6963:') && isOkx(candidate)) || providers.find(isOkx) || providers[0];
    updateProvider();
    return selected;
  }

  function candidateFor(kind) {
    discover();
    if (kind === 'eip6963') return providers.find(candidate => candidate.source.startsWith('eip6963:') && isOkx(candidate));
    if (kind === 'native') {
      return providers.find(candidate => !candidate.source.startsWith('eip6963:') && isOkx(candidate) && (candidate.source === 'window.okxwallet' || candidate.source === 'window.okxwallet.ethereum'))
        || providers.find(candidate => !candidate.source.startsWith('eip6963:') && isOkx(candidate));
    }
    return selected;
  }

  function providerKind(candidate) {
    if (candidate.source.startsWith('eip6963:')) return 'EIP-6963';
    if (candidate.source === 'window.okxwallet' || candidate.source === 'window.okxwallet.ethereum') return 'native OKX';
    return 'injected';
  }

  function updateProvider() {
    const node = document.querySelector('#diagnostic-provider');
    if (!node) return;
    if (!selected) { node.textContent = 'No EIP-1193 provider was discovered.'; return; }
    const identity = diagnostics.describeProvider(selected.provider, selected);
    const rows = providers.map(candidate => {
      const candidateIdentity = diagnostics.describeProvider(candidate.provider, candidate);
      const sameObject = candidate.provider === selected.provider ? ' · same provider object as selected' : '';
      return `<li><strong>${escapeHtml(candidateIdentity.providerId)}</strong> · ${escapeHtml(providerKind(candidate))} · ${escapeHtml(candidateIdentity.source)}${candidateIdentity.name ? ` · ${escapeHtml(candidateIdentity.name)}` : ''}${sameObject}</li>`;
    }).join('');
    node.innerHTML = `<p><strong>Selected:</strong> ${escapeHtml(identity.providerId)} · ${escapeHtml(providerKind(selected))} · ${escapeHtml(identity.source)}</p><p><strong>Discovered interfaces:</strong></p><ul>${rows || '<li>none</li>'}</ul>`;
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

  function request(candidate, requestArguments) {
    if (!candidate) throw new Error('No provider was discovered for this interface.');
    return diagnostics.request(candidate.provider, requestArguments, candidate);
  }

  async function optionalNetVersion(candidate) {
    let timeoutId;
    try {
      const networkVersion = await Promise.race([
        request(candidate, { method: 'net_version' }),
        new Promise((_, reject) => {
          timeoutId = window.setTimeout(() => {
            const error = new Error(`Optional net_version diagnostic timed out after ${optionalDiagnosticTimeoutMs}ms.`);
            error.code = 'DIAGNOSTIC_TIMEOUT';
            reject(error);
          }, optionalDiagnosticTimeoutMs);
        }),
      ]);
      return { raw: networkVersion, normalized: normalizeChainId(networkVersion) };
    } catch (error) {
      diagnostics.api('optional-diagnostic', { providerId: diagnostics.describeProvider(candidate.provider, candidate).providerId, source: candidate.source, method: 'net_version', status: 'unavailable', error: diagnostics.error(error), note: 'eth_chainId remains authoritative.' });
      return { error: diagnostics.error(error) };
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
    }
  }

  async function probe(candidate = candidateFor('selected')) {
    await applicationNetworkReady;
    requireApplicationNetwork();
    if (!candidate) { setStatus('No provider found'); return; }
    const chainId = await request(candidate, { method: 'eth_chainId' });
    const networkVersion = await optionalNetVersion(candidate);
    accounts = await request(candidate, { method: 'eth_accounts' });
    const chain = normalizeChainId(chainId);
    const networkText = networkVersion.error ? `unavailable (${networkVersion.error.code || 'error'}; optional)` : String(networkVersion.raw);
    setStatus(chain === expectedChainId ? `Provider reports ${expectedChainName}` : 'Provider reports a chain mismatch', `${providerKind(candidate)} · eth_chainId=${String(chainId)} (authoritative) · net_version=${networkText} · accounts=${accounts.length}`);
  }

  async function requestAccounts(candidate = candidateFor('selected')) {
    await applicationNetworkReady;
    requireApplicationNetwork();
    if (!candidate) { setStatus('No provider found'); return; }
    accounts = await request(candidate, { method: 'eth_requestAccounts' });
    setStatus('Account request completed', `${providerKind(candidate)} · accounts=${accounts.length}; no signature requested`);
  }

  async function switchNetwork(candidate = candidateFor('selected')) {
    await applicationNetworkReady;
    requireApplicationNetwork();
    if (!candidate) { setStatus('No provider found'); return; }
    const identity = diagnostics.describeProvider(candidate.provider, candidate);
    const before = normalizeChainId(await request(candidate, { method: 'eth_chainId' }));
    let switchError;
    try {
      await request(candidate, { method: 'wallet_switchEthereumChain', params: [{ chainId: expectedChainHex }] });
    } catch (error) {
      if (error?.code !== 4902 && error?.data?.originalError?.code !== 4902) switchError = error;
      else {
        try {
          await request(candidate, { method: 'wallet_addEthereumChain', params: [{ chainId: expectedChainHex, chainName: expectedChainName, nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: [expectedRpc], blockExplorerUrls: [expectedExplorer] }] });
        } catch (addError) { switchError = addError; }
      }
    }
    let after;
    try { after = normalizeChainId(await request(candidate, { method: 'eth_chainId' })); }
    catch (readError) { if (!switchError) switchError = readError; }
    diagnostics.api('network-switch-result', { providerId: identity.providerId, source: candidate.source, requestedChainId: expectedChainHex, beforeChainId: before, afterChainId: after, status: switchError ? 'failed' : after === expectedChainId ? 'confirmed' : 'mismatch', error: switchError ? diagnostics.error(switchError) : undefined, note: 'chainChanged events, if emitted, appear separately in this trace.' });
    if (switchError) throw switchError;
    if (after !== expectedChainId) throw new Error(`The wallet did not confirm chain ${expectedChainId} after switching. Authentication remains blocked.`);
    setStatus('Network switch confirmed', `${providerKind(candidate)} · before=${before} · after=${after}; authentication was not requested`);
  }

  async function signInProbe(candidate = candidateFor('selected')) {
    await applicationNetworkReady;
    requireApplicationNetwork();
    if (!candidate) { setStatus('No provider found'); return; }
    const identity = diagnostics.describeProvider(candidate.provider, candidate);
    diagnostics.api('sign-in-provider', { providerId: identity.providerId, source: identity.source, interface: providerKind(candidate), note: 'All sign-in RPC calls below use this exact provider object.' });
    accounts = await request(candidate, { method: 'eth_requestAccounts' });
    if (!accounts?.[0]) throw new Error('The provider returned no account.');
    const chainId = await request(candidate, { method: 'eth_chainId' });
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
    const signature = await request(candidate, { method: 'personal_sign', params: [challenge.message, accounts[0]] });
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
  const applicationNetworkReady = loadApplicationNetwork();
  renderExpectedNetwork();
  window.addEventListener('octogate:wallet-diagnostic', renderTrace);
  renderTrace();

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-diagnostic-action]');
    const action = button?.dataset.diagnosticAction;
    if (!action) return;
    const task = action === 'probe' ? () => probe(candidateFor('selected'))
      : action === 'probe-eip6963' ? () => probe(candidateFor('eip6963'))
        : action === 'probe-native' ? () => probe(candidateFor('native'))
          : action === 'request-accounts' ? () => requestAccounts(candidateFor('selected'))
            : action === 'switch-eip6963' ? () => switchNetwork(candidateFor('eip6963'))
              : action === 'switch-native' ? () => switchNetwork(candidateFor('native'))
              : action === 'sign-in' ? () => signInProbe(candidateFor('selected'))
                : action === 'sign-in-eip6963' ? () => signInProbe(candidateFor('eip6963'))
                  : action === 'sign-in-native' ? () => signInProbe(candidateFor('native')) : null;
    if (action === 'clear') { diagnostics.clear?.(); renderTrace(); setStatus('Trace cleared'); return; }
    if (!task) return;
    button.disabled = true;
    Promise.resolve().then(task).catch(error => { diagnostics.api('diagnostic-action', { action, error: diagnostics.error(error) }); setStatus('Action failed', error.message); }).finally(() => { button.disabled = false; renderTrace(); });
  });
})();
