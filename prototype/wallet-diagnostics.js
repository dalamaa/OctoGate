(function installWalletDiagnostics() {
  const query = new URLSearchParams(window.location.search);
  const explicitEnabled = query.get('walletDiagnostics') === '1' || window.location.pathname.includes('wallet-diagnostics');
  let enabled = explicitEnabled;
  try { enabled = explicitEnabled || window.localStorage.getItem('octogate.walletDiagnostics.enabled') === '1'; } catch (_error) { /* diagnostics remain query-gated */ }
  const isolated = window.location.pathname.includes('wallet-diagnostics');
  const storageKey = 'octogate.walletDiagnostics';
  const providerIds = new WeakMap();
  const providerSources = new WeakMap();
  const maxEvents = 100;
  const events = [];
  let nextProviderId = 1;
  let sequence = 0;

  if (explicitEnabled) {
    try { window.localStorage.setItem('octogate.walletDiagnostics.enabled', '1'); } catch (_error) { /* best effort */ }
  }

  function loadEvents() {
    if (!enabled) return;
    try {
      const stored = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(stored)) return;
      stored.slice(-maxEvents).forEach(entry => {
        if (!entry || typeof entry !== 'object' || typeof entry.kind !== 'string') return;
        events.push(entry);
        if (Number.isInteger(entry.sequence)) sequence = Math.max(sequence, entry.sequence);
      });
    } catch (_error) {
      // Diagnostics must never prevent wallet initialization when storage is unavailable.
    }
  }

  function persistEvents() {
    if (!enabled) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(events.slice(-maxEvents)));
    } catch (_error) {
      // Private browsing or a storage quota failure must not affect authentication.
    }
  }

  loadEvents();

  function providerId(provider) {
    if (!provider || (typeof provider !== 'object' && typeof provider !== 'function')) return 'unknown';
    if (!providerIds.has(provider)) providerIds.set(provider, `p${nextProviderId++}`);
    return providerIds.get(provider);
  }

  function redactAddress(value) {
    if (typeof value !== 'string' || !/^0x[0-9a-f]{40}$/i.test(value)) return value == null ? undefined : '[non-address]';
    return `${value.slice(0, 6)}…${value.slice(-4)}`;
  }

  function safeError(error) {
    if (!error) return undefined;
    const message = typeof error.message === 'string' ? error.message : String(error);
    return {
      code: typeof error.code === 'number' || typeof error.code === 'string' ? error.code : undefined,
      message: message.replace(/\s+/g, ' ').slice(0, 240),
    };
  }

  function normalizeChainId(value) {
    if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? value : null;
    if (typeof value === 'bigint') return value >= 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : null;
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (/^0x[0-9a-f]+$/i.test(text)) {
      const parsed = Number.parseInt(text.slice(2), 16);
      return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
    }
    if (/^[0-9]+$/.test(text)) {
      const parsed = Number.parseInt(text, 10);
      return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
    }
    return null;
  }

  function providerInfo(provider, context = {}) {
    const remembered = providerSources.get(provider) || {};
    return {
      providerId: providerId(provider),
      source: context.source || remembered.source || 'unidentified',
      name: context.info?.name || remembered.info?.name || undefined,
      rdns: context.info?.rdns || remembered.info?.rdns || undefined,
    };
  }

  function summarizeParams(method, params) {
    if (!Array.isArray(params)) return params === undefined ? { count: 0 } : { type: typeof params };
    if (method === 'personal_sign') {
      const message = params[0];
      return {
        count: params.length,
        order: ['message', 'address'],
        actualTypes: params.slice(0, 2).map(value => typeof value),
        messageEncoding: typeof message === 'string' && /^0x[0-9a-f]*$/i.test(message) ? 'hex' : 'utf8',
        messageLength: typeof message === 'string' ? message.length : undefined,
        messageChainId: typeof message === 'string' ? message.match(/Chain ID:\s*([0-9]+)/i)?.[1] : undefined,
        address: redactAddress(params[1]),
      };
    }
    if (method === 'eth_sendTransaction') {
      const transaction = params[0] || {};
      return {
        count: params.length,
        from: redactAddress(transaction.from),
        to: redactAddress(transaction.to),
        hasValue: typeof transaction.value === 'string' && transaction.value !== '0x0',
        dataLength: typeof transaction.data === 'string' ? transaction.data.length : undefined,
      };
    }
    if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') {
      const chain = params[0] || {};
      return {
        count: params.length,
        requestedChainId: chain.chainId,
        requestedChainIdNormalized: normalizeChainId(chain.chainId),
        chainName: method === 'wallet_addEthereumChain' ? chain.chainName : undefined,
        rpcHosts: method === 'wallet_addEthereumChain' && Array.isArray(chain.rpcUrls)
          ? chain.rpcUrls.map(url => { try { return new URL(url).host; } catch { return '[invalid-url]'; } })
          : undefined,
      };
    }
    return { count: params.length, types: params.map(value => Array.isArray(value) ? 'array' : typeof value) };
  }

  function summarizeResult(method, result) {
    if (method === 'eth_chainId') return { rawChainId: result, normalizedChainId: normalizeChainId(result) };
    if (method === 'net_version') return { rawNetworkVersion: result, normalizedNetworkVersion: normalizeChainId(result) };
    if (method === 'eth_accounts' || method === 'eth_requestAccounts') {
      return { accountCount: Array.isArray(result) ? result.length : undefined, firstAccount: Array.isArray(result) ? redactAddress(result[0]) : undefined };
    }
    if (method === 'personal_sign') return { signatureReturned: typeof result === 'string', signatureLength: typeof result === 'string' ? result.length : undefined };
    if (method === 'eth_sendTransaction') return { transactionHashReturned: typeof result === 'string' };
    return { resultType: result === null ? 'null' : Array.isArray(result) ? 'array' : typeof result };
  }

  function render() {
    if (!enabled) return;
    window.dispatchEvent(new CustomEvent('octogate:wallet-diagnostic', { detail: events[events.length - 1] }));
  }

  function record(kind, details) {
    if (!enabled) return;
    const entry = { sequence: ++sequence, time: new Date().toISOString(), kind, ...details };
    events.push(entry);
    if (events.length > maxEvents) events.shift();
    persistEvents();
    render();
  }

  const diagnostics = {
    enabled,
    isolated,
    events,
    rememberProvider(provider, source, info = {}) {
      if (!provider || typeof provider.request !== 'function') return;
      providerSources.set(provider, { source, info });
    },
    describeProvider(provider, context) { return providerInfo(provider, context); },
    request(provider, request, context = {}) {
      const method = request?.method || 'unknown';
      const identity = providerInfo(provider, context);
      const params = summarizeParams(method, request?.params);
      record('rpc:start', { ...identity, method, params });
      return Promise.resolve().then(() => provider.request(request)).then(result => {
        record('rpc:result', { ...identity, method, result: summarizeResult(method, result) });
        return result;
      }).catch(error => {
        record('rpc:error', { ...identity, method, error: safeError(error) });
        throw error;
      });
    },
    event(provider, eventName, value, context = {}) {
      const identity = providerInfo(provider, context);
      if (eventName === 'chainChanged') record('provider:event', { ...identity, eventName, rawChainId: value, normalizedChainId: normalizeChainId(value) });
      else if (eventName === 'accountsChanged') record('provider:event', { ...identity, eventName, accountCount: Array.isArray(value) ? value.length : undefined, firstAccount: Array.isArray(value) ? redactAddress(value[0]) : undefined });
      else record('provider:event', { ...identity, eventName });
    },
    api(path, details = {}) {
      record('api', { path, ...details });
    },
    error(error) { return safeError(error); },
    clear() {
      events.length = 0;
      sequence = 0;
      try { window.localStorage.removeItem(storageKey); } catch (_error) { /* best effort */ }
      render();
    },
    snapshot() { return events.slice(); },
  };

  window.OctoGateWalletDiagnostics = diagnostics;
  record('diagnostics-ready', {
    path: window.location.pathname,
    isolated,
    restoredEventCount: events.length,
  });
})();
