const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect>',
  bot: '<rect x="4" y="7" width="16" height="13" rx="3"></rect><path d="M12 3v4M8 13h.01M16 13h.01M8 17h8"></path>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4"></path>',
  wallet: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 17.5z"></path><path d="M4 7h15M16 13h4"></path><circle cx="16" cy="13" r=".7" fill="currentColor" stroke="none"></circle>',
  activity: '<path d="M3 12h4l2-7 4 14 2-7h6"></path>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"></path>',
  shield: '<path d="M12 3 5 6v5c0 4.5 2.8 8 7 10 4.2-2 7-5.5 7-10V6z"></path><path d="m9 12 2 2 4-4"></path>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"></path>',
  chevron: '<path d="m7 9 5 5 5-5"></path>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"></path>',
  more: '<circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"></circle><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"></circle><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"></circle>',
  close: '<path d="m6 6 12 12M18 6 6 18"></path>',
  check: '<path d="m5 12 4 4L19 6"></path>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path>'
  ,moon: '<path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5z"></path>'
  ,sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>'
};

let robots = [
  { id: 'atlas', name: 'Atlas', initials: 'AT', className: '', method: 'Momentum reference · Simulated', equity: '$4,280.40', allocation: '$4,000.00', pnl: '+$280.40', pnlPct: '+7.01%', status: 'Active', health: 'No live heartbeat', limit: 'Demo trade limit', color: 'amber' },
  { id: 'kestrel', name: 'Nova', initials: 'NO', className: 'violet', method: 'Mean-reversion reference · Simulated', equity: '$2,915.70', allocation: '$3,000.00', pnl: '-$84.30', pnlPct: '-2.81%', status: 'Active', health: 'No live heartbeat', limit: 'Demo conflict rule', color: 'violet' },
  { id: 'northstar', name: 'Orion', initials: 'OR', className: 'teal', method: 'Periodic-buy reference · Simulated', equity: '$1,860.20', allocation: '$2,000.00', pnl: '-$139.80', pnlPct: '-6.99%', status: 'Paused', health: 'No live heartbeat', limit: 'Manual pause', color: 'teal' }
];

const routeLabels = { landing: 'Landing', portfolio: 'Portfolio', robots: 'Robots', robot: 'Robot details', controls: 'Controls', funds: 'Funds', activity: 'Activity', developers: 'Developers' };
let currentRoute = 'landing';
let workspaceMode = 'account';
let lastFocused;
let dashboardSnapshot;
let selectedRobotId = 'atlas';
let liveConfig = null;
let livePortfolio = null;
let livePortfolioError = null;
let liveActivityError = null;
const WALLET_SESSION_KEY = 'octogate.session';
const WALLET_PROVIDER_KEY = 'octogate.provider';
const WALLET_PROVIDER_DISCOVERY_TIMEOUT_MS = 2500;
let walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken: sessionStorage.getItem(WALLET_SESSION_KEY) || null };
let walletAuthStage = walletState.sessionToken ? 'restoring' : 'idle';
let walletRestoreInFlight = null;
let walletAuthError = null;
let walletRestoreReason = null;
let walletConnectionInFlight = null;
let walletPickerCandidates = [];
let walletPickerRefreshTimer = null;
let walletDiscoveryRequestInFlight = false;
let activeModalKind = null;
let pendingSandboxFunds = null;
const DEMO_OWNER_KEY = 'demo_owner_key';
const DEMO_ROBOT_KEYS = {
  atlas: 'demo_atlas_key',
  kestrel: 'demo_kestrel_key',
  northstar: 'demo_northstar_key'
};
// These are simulated sandbox credentials only. Never use browser storage for live robot or wallet secrets.
const sandboxCredentialStorageKey = id => `octogate.sandboxCredential.v1:${id}`;
function sandboxRobotCredential(id) {
  if (DEMO_ROBOT_KEYS[id]) return DEMO_ROBOT_KEYS[id];
  try { return localStorage.getItem(sandboxCredentialStorageKey(id)) || ''; } catch { return ''; }
}
const API_ORIGIN = String(window.__OCTOGATE_API_ORIGIN__ || '').replace(/\/$/, '');
function apiUrl(path) { return /^https?:\/\//i.test(path) ? path : `${API_ORIGIN}${path}`; }
function apiFetch(path, options) { return fetch(apiUrl(path), options); }
const walletDiagnostics = window.OctoGateWalletDiagnostics || {
  enabled: false,
  rememberProvider() {},
  describeProvider() { return {}; },
  request(provider, request) { return provider.request(request); },
  event() {},
  api() {},
  error(error) { return { message: error?.message || String(error) }; },
  snapshot() { return []; },
};
function walletRequest(provider, request, context) { return walletDiagnostics.request(provider, request, context); }

walletDiagnostics.api('app-init', {
  pagePath: window.location.pathname,
  hasSessionToken: Boolean(sessionStorage.getItem(WALLET_SESSION_KEY)),
  hasProviderMetadata: Boolean(sessionStorage.getItem(WALLET_PROVIDER_KEY)),
});

async function readOptionalNetworkVersion(provider, rawChainId, chainId) {
  let timeoutId;
  try {
    const networkVersion = await Promise.race([
      walletRequest(provider, { method: 'net_version' }),
      new Promise((_, reject) => {
        timeoutId = window.setTimeout(() => {
          const error = new Error('Optional net_version diagnostic timed out.');
          error.code = 'DIAGNOSTIC_TIMEOUT';
          reject(error);
        }, 1500);
      }),
    ]);
    walletDiagnostics.api('provider-network-cross-check', { rawChainId, normalizedChainId: chainId, rawNetworkVersion: networkVersion, normalizedNetworkVersion: normalizeChainId(networkVersion), authoritativeMethod: 'eth_chainId' });
  } catch (error) {
    walletDiagnostics.api('provider-network-cross-check', { rawChainId, normalizedChainId: chainId, error: walletDiagnostics.error(error), authoritativeMethod: 'eth_chainId', note: 'net_version is optional diagnostic data; it does not affect network validation or authentication.' });
  } finally {
    if (timeoutId) window.clearTimeout(timeoutId);
  }
}

function icon(name) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.grid}</svg>`; }
function money(value) { return value; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])); }
function hasWalletSession() { return Boolean(walletState.address && walletState.sessionToken); }
function isLiveMode() { return Boolean(hasWalletSession() && !walletState.networkMismatch && livePortfolio); }
function isSandboxMode() { return workspaceMode === 'sandbox' && !hasWalletSession(); }
function shortAddress(address) { return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : 'Not connected'; }
function walletHeaders() { return walletState.sessionToken ? { Authorization: `Bearer ${walletState.sessionToken}` } : {}; }
function recordWalletSessionStorage(stage, details = {}) {
  walletDiagnostics.api('session-storage', {
    stage,
    hasSessionToken: Boolean(sessionStorage.getItem(WALLET_SESSION_KEY)),
    hasProviderMetadata: Boolean(sessionStorage.getItem(WALLET_PROVIDER_KEY)),
    ...details,
  });
}
function walletHeaderLabel() {
  if (hasWalletSession()) return shortAddress(walletState.address);
  if (walletAuthStage === 'connecting') return 'Connecting…';
  if (walletAuthStage === 'awaiting-signature') return 'Sign in wallet';
  if (walletAuthStage === 'verifying') return 'Verifying…';
  if (walletAuthStage === 'restoring') return 'Restoring…';
  if (walletAuthStage === 'restore-deferred') return 'Reconnect wallet';
  return 'Connect wallet';
}
function walletAuthStatusMarkup() {
  if (walletAuthStage === 'idle' || walletAuthStage === 'connected') return '';
  const restoreDeferredStatus = walletRestoreReason === 'wallet-provider-ambiguous'
    ? ['Choose your wallet', 'More than one installed wallet matches the previous selection. Choose one explicitly before OctoGate validates the account and session.']
    : ['Wallet session paused', 'The selected wallet is temporarily unavailable. Your session was retained; retry or choose a wallet explicitly.'];
  const status = {
    restoring: ['Restoring wallet session', 'Checking the selected wallet without requesting a new signature.'],
    connecting: ['Connecting wallet', 'Approve account access in the selected wallet.'],
    'awaiting-signature': ['Awaiting wallet signature', 'Sign the one-time authentication message. It does not authorize a blockchain transaction.'],
    verifying: ['Verifying wallet', 'OctoGate is checking the nonce, message, chain, and recovered signer.'],
    'restore-deferred': restoreDeferredStatus,
    error: ['Wallet connection failed', walletAuthError || 'The wallet connection could not be completed. Try again.'],
  }[walletAuthStage];
  if (!status) return '';
  const isError = walletAuthStage === 'error';
  const action = walletAuthStage === 'restore-deferred'
    ? `${walletRestoreReason === 'wallet-provider-ambiguous' ? '' : '<button class="text-button" data-action="retry-wallet-restore">Retry restore</button>'}<button class="text-button" data-action="connect-wallet">Choose wallet</button>`
    : isError ? '<button class="text-button" data-action="connect-wallet">Try again</button>' : '';
  return `<div class="mvp-status ${isError ? 'auth-error' : 'auth-status'}" role="${isError ? 'alert' : 'status'}" aria-live="polite"><span class="status-dot${isError ? '' : ' teal'}"></span><strong>${escapeHtml(status[0])}</strong><span>${escapeHtml(status[1])}</span>${action}</div>`;
}
function setWalletAuthStage(stage, { render = true, error = null, ...details } = {}) {
  walletAuthStage = stage;
  walletAuthError = stage === 'error' ? (error?.message || details.message || 'The wallet connection could not be completed.') : null;
  walletRestoreReason = stage === 'restore-deferred' ? (details.reason || null) : null;
  walletDiagnostics.api('auth-stage', {
    stage,
    ...details,
    ...(error ? { error: walletDiagnostics.error(error) } : {}),
  });
  if (render && document.querySelector('#app-view')) renderRoute();
  else setWalletHeader();
}
function setWalletHeader() {
  const label = walletHeaderLabel();
  const authenticated = hasWalletSession();
  document.querySelectorAll('.wallet-address').forEach(node => { node.textContent = label; });
  document.querySelectorAll('.wallet-avatar').forEach(node => { node.textContent = walletState.address ? walletState.address.slice(2, 4).toUpperCase() : '◎'; });
  document.querySelectorAll('.account-chip strong').forEach(node => { node.textContent = authenticated ? 'Connected wallet' : isSandboxMode() ? 'Sandbox workspace' : 'No wallet connected'; });
  document.querySelectorAll('.account-chip small').forEach(node => { node.textContent = walletState.address ? shortAddress(walletState.address) : isSandboxMode() ? 'Sample data only' : 'Connect to get started'; });
  document.querySelectorAll('.simulation-badge').forEach(node => { node.innerHTML = isLiveMode() ? '<span class="status-dot teal"></span> Live wallet' : authenticated ? '<span class="status-dot amber"></span> Wallet connected' : isSandboxMode() ? '<span class="status-dot amber"></span> Sandbox' : '<span class="status-dot"></span> Disconnected'; });
  document.querySelectorAll('.network-pill .chain-id').forEach(node => { node.textContent = String(liveConfig?.chain?.id || 1952); });
  document.querySelectorAll('.theme-toggle').forEach(node => {
    const dark = document.documentElement.dataset.theme === 'dark';
    node.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    node.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    const iconNode = node.querySelector('[data-icon]');
    if (iconNode) iconNode.innerHTML = icon(dark ? 'sun' : 'moon');
  });
}
function portfolioNeedsCreation() {
  return !livePortfolioError || livePortfolioError.code === 'PORTFOLIO_OWNER_MISMATCH' || livePortfolioError.code === 'LIVE_PORTFOLIO_NOT_FOUND';
}
function demoStatus() {
  if (walletState.networkMismatch) {
    const expected = liveConfig?.chain?.id || 1952;
    const actual = walletState.providerChainId == null ? 'unknown' : `chain ${walletState.providerChainId}`;
    return `<div class="mvp-status network-status" role="alert"><span class="status-dot" style="background:var(--coral)"></span><strong>Switch network</strong><span>Your wallet is on ${escapeHtml(actual)}. OctoGate requires ${escapeHtml(liveConfig?.chain?.name || 'X Layer testnet')} (chain ${expected}).</span><button class="text-button" data-action="switch-network">Switch to ${escapeHtml(liveConfig?.chain?.name || 'X Layer testnet')}</button><button class="text-button" data-action="disconnect-wallet">Disconnect</button></div>`;
  }
  if (!hasWalletSession() && walletAuthStage !== 'idle' && walletAuthStage !== 'restoring') return walletAuthStatusMarkup();
  if (isLiveMode()) {
    return `<div class="mvp-status live-status" role="status"><span class="status-dot teal"></span><strong>Live wallet mode</strong><span>On-chain reads come from ${escapeHtml(liveConfig.chain.name)} · server never broadcasts</span><button class="text-button" data-action="disconnect-wallet">Disconnect</button></div>`;
  }
  if (hasWalletSession()) {
    const portfolioAction = portfolioNeedsCreation() ? '<button class="text-button" data-action="connect-robot">Create portfolio</button>' : '<button class="text-button" data-action="retry-live-portfolio">Retry portfolio</button>';
    const portfolioMessage = portfolioNeedsCreation() ? 'No portfolio owned by this wallet was found. Sample data is hidden.' : 'The authenticated session is retained, but the live portfolio could not be read. Sample data is hidden.';
    return `<div class="mvp-status live-status" role="status"><span class="status-dot amber"></span><strong>Wallet connected</strong><span>${portfolioMessage}</span>${portfolioAction}<button class="text-button" data-action="disconnect-wallet">Disconnect</button></div>`;
  }
  if (isSandboxMode()) return `<div class="mvp-status sandbox-status" role="status"><span class="status-dot amber"></span><strong>Sandbox workspace</strong><span>Simulated operations only. No wallet, real funds, or blockchain transaction is connected.</span><button class="text-button" data-action="exit-sandbox">Exit sandbox</button></div>`;
  return `<div class="mvp-status" role="status"><span class="status-dot"></span><strong>Account not connected</strong><span>Connect a wallet to discover your portfolio. No sample account is being shown.</span></div>`;
}
function shell(page, content) {
  document.querySelector('#page-kicker').textContent = routeLabels[page] || 'Portfolio';
  return `${demoStatus()}${content}`;
}
function publicShell(content) {
  return `<div class="public-site"><header class="public-header"><button class="brand-button" data-route="landing" aria-label="OctoGate home"><span class="brand-mark"><span></span><span></span><span></span></span><span class="brand-name">OctoGate</span></button><nav class="public-nav" aria-label="Public navigation"><button class="text-button" data-route="landing">Product</button><button class="text-button" data-route="developers">Developers</button><a class="button secondary small" href="/demo">Interactive demo</a><a class="text-button" href="/evidence">Mainnet evidence</a><button class="button primary small" data-action="connect-wallet">${escapeHtml(walletHeaderLabel())}</button></nav></header>${walletAuthStatusMarkup()}${content}<footer class="public-footer"><span>OctoGate · More strategies. More freedom. One platform.</span><span><a href="/evaluation">Evaluation guide</a> · Execution infrastructure, not a strategy marketplace.</span></footer></div>`;
}
function button(label, action, kind = 'secondary', extra = '') {
  return `<button class="button ${kind} ${extra}" data-action="${action}">${label}</button>`;
}
function robotIdentityKey(robotId) { return `octogate.robotIdentity.v1:${(walletState.address || 'sandbox').toLowerCase()}:${robotId}`; }
function robotIdentity(robotId) {
  try { const value = JSON.parse(localStorage.getItem(robotIdentityKey(robotId)) || 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; }
}
function applyRobotIdentity(robot) {
  const identity = robotIdentity(robot.id);
  if (!identity) return robot;
  return { ...robot, name: String(identity.name || robot.name).slice(0, 80), initials: String(identity.name || robot.name).slice(0, 2).toUpperCase(), identityDescription: String(identity.description || '').slice(0, 100), identityTags: Array.isArray(identity.tags) ? identity.tags.map(tag => String(tag).slice(0, 30)).slice(0, 5) : [], identityAvatar: Number(identity.avatar) || 1 };
}
function robotAvatar(robot) {
  const seed = [...String(robot.id || robot.name || 'robot')].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const style = Number.isInteger(robot.identityAvatar) && robot.identityAvatar >= 1 && robot.identityAvatar <= 5 ? robot.identityAvatar : seed % 5 + 1;
  const antenna = ['M24 12V5m-4 0h8', 'M24 12V4m0 0 5 4', 'M24 12V5m0 0-5 4', 'M18 12 15 5m15 7 3-7', 'M24 12V4m-5 3 5-3 5 3'][style - 1];
  const eyes = ['<circle cx="17" cy="25" r="2"/><circle cx="31" cy="25" r="2"/>', '<path d="M14 25h7m6 0h7"/>', '<circle cx="17" cy="25" r="3"/><circle cx="31" cy="25" r="3"/>', '<path d="m14 26 4-3 4 3m4 0 4-3 4 3"/>', '<rect x="14" y="22" width="8" height="6" rx="2"/><rect x="26" y="22" width="8" height="6" rx="2"/>'][style - 1];
  return `<span class="robot-avatar robot-identity-${style}" aria-hidden="true"><svg class="robot-illustration" viewBox="0 0 48 48" fill="none" focusable="false"><path d="${antenna}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="5" y="17" width="38" height="27" rx="9" fill="currentColor" opacity=".18"/><rect x="7" y="14" width="34" height="26" rx="8" fill="white" stroke="currentColor" stroke-width="2"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round">${eyes}<path d="M19 33h10"/></g><path d="M3 23v8m42-8v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></span>`;
}
function robotIdentityInline(robotId) {
  const normalizedId = String(robotId || '').replace(/^robot_/, '').toLowerCase();
  const robot = robots.find(candidate => candidate.id.toLowerCase() === normalizedId);
  return robot ? `<span class="robot-identity-inline">${robotAvatar(robot)}<strong>${escapeHtml(robot.name)}</strong></span>` : `<strong>${escapeHtml(robotName(robotId))}</strong>`;
}
function robotCard(robot) {
  const negative = robot.pnl.startsWith('-');
  const active = robot.active ?? robot.status === 'Active';
  return `<article class="robot-card">
    <div class="robot-card-header"><div class="robot-name">${robotAvatar(robot)}<div><h3>${escapeHtml(robot.name)}</h3><span class="robot-method">${escapeHtml(robot.identityDescription || robot.method)}</span>${robot.identityTags?.length ? `<span class="robot-method">${robot.identityTags.map(escapeHtml).join(' · ')}</span>` : ''}</div></div><span class="robot-status ${active ? 'active' : 'paused'}"><span class="status-dot ${active ? 'teal' : ''}"></span>${active ? 'Entries enabled' : 'Paused'}</span></div>
    <div class="robot-metric"><div><small class="kpi-label">Current equity</small><strong class="robot-equity">${robot.equity}</strong></div><span class="robot-pnl ${negative ? 'change-negative' : ''}">${robot.pnlPct}</span></div>
    <div class="robot-details"><div class="detail-line"><span>Initial allocation</span><strong>${robot.allocation}</strong></div><div class="detail-line"><span>Connection evidence</span><strong>${robot.health}</strong></div><div class="detail-line"><span>Restriction</span><strong>${robot.limit}</strong></div></div>
    <div class="robot-actions"><button class="button small secondary" data-route="robot" data-robot="${escapeHtml(robot.id)}">View details</button><button class="button small ghost" data-action="edit-robot-identity" data-robot="${escapeHtml(robot.id)}">Edit identity</button>${active ? '<button class="button small ghost" data-action="pause-robot" data-robot="' + escapeHtml(robot.id) + '">Pause</button>' : '<button class="button small ghost" data-action="resume-robot" data-robot="' + escapeHtml(robot.id) + '">Resume</button>'}</div>
  </article>`;
}

function renderLanding() {
  return publicShell(`<section class="hero">
    <div class="hero-copy-block"><p class="eyebrow">Sophisticated control. Simple experience.</p><h1>More strategies.<br><span>More freedom.</span><br>One platform.</h1><p class="hero-copy">Try compatible automated strategies without juggling separate balances and dashboards. Choose each robot’s capital, supported permissions and coordination rules. Yours is to define the rules. Ours is to make it happen.</p><div class="button-row"><a class="button primary" href="/demo">Explore interactive demo</a>${hasWalletSession() ? button('Open portfolio', 'open-portfolio', 'secondary') : button('Connect wallet', 'connect-wallet', 'secondary')}<a class="button secondary" href="/evidence">View verified mainnet evidence</a></div><div class="hero-proof"><span><span class="status-dot teal"></span> Wallet-owned accounts</span><span><span class="status-dot teal"></span> Scoped robot access</span><span><span class="status-dot"></span> X Layer</span></div></div>
    <div class="hero-preview" aria-label="OctoGate operating model"><div class="preview-top"><strong>How OctoGate works</strong><span>Control stays with you</span></div><div class="preview-balance"><small>One portfolio boundary</small><strong>Clear ownership</strong><span>Every robot operates inside its own account.</span></div><div class="preview-rows"><div class="preview-row"><span class="preview-step">01</span><div><strong>Connect your wallet</strong><span>Discover or create a portfolio you own.</span></div><span class="preview-state">Owner</span></div><div class="preview-row"><span class="preview-step">02</span><div><strong>Register a robot</strong><span>Give one executor one scoped credential.</span></div><span class="preview-state">Isolated</span></div><div class="preview-row"><span class="preview-step">03</span><div><strong>Set the rules</strong><span>Choose approved assets, trade limits, and robot conflicts.</span></div><span class="preview-state">Explicit</span></div><div class="preview-row"><span class="preview-step">04</span><div><strong>Review activity</strong><span>Follow requests from preparation to receipt.</span></div><span class="preview-state">Traceable</span></div></div></div>
  </section><section class="split-section"><article class="proposition"><p class="eyebrow">For traders</p><h2>Try more strategies without juggling more accounts.</h2><p>Manage independent robot capital and permissions from one place. Pause one robot without interrupting the rest, and withdraw without asking the robot.</p><a class="text-button" href="/demo">Explore Alex’s interactive demo <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></a></article><article class="proposition"><p class="eyebrow">For developers</p><h2>Build the strategy. We'll handle the infrastructure.</h2><p>Use a scoped API for order preparation, transaction attachment, and execution status. Your robot keeps its strategy and signer while OctoGate enforces the owner's boundaries.</p><button class="text-button" data-route="developers">Open quick start <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></article></section><section class="landing-footnote"><strong>Explore freely. Automate confidently. Stay in control.</strong><span>TapeOut coordinates a supported entry decision; independent vault rules limit robot authority and exposure. Your robots keep their strategies.</span><a class="text-button" href="/evidence">Review verified mainnet evidence</a></section>`);
}

function renderPortfolio() {
  return shell('portfolio', `<div class="page-header"><div><p class="eyebrow">Monday, 28 November 2026</p><h1>Good evening, Michael.</h1><p class="page-description">Your portfolio is balanced across three robot accounts. Atlas is leading the week while Northstar stays paused.</p><div class="simulation-note"><span class="status-dot"></span> Representative data — no live funds connected</div></div><div class="button-row">${button('Manage funds', 'open-funds', 'secondary')}${button('Connect robot', 'connect-robot', 'primary')}</div></div>
    <section class="kpi-grid" aria-label="Portfolio summary"><article class="kpi-card"><div class="kpi-label">Total equity <span class="icon">${icon('activity')}</span></div><div class="kpi-value">$12,486.30</div><div class="kpi-foot"><span class="change-positive">+$612.80</span><span>+5.16% this week</span></div></article><article class="kpi-card"><div class="kpi-label">Allocated capital <span class="icon">${icon('grid')}</span></div><div class="kpi-value">$9,000.00</div><div class="kpi-foot"><span>72.1% of equity</span></div></article><article class="kpi-card"><div class="kpi-label">Available reserve <span class="icon">${icon('wallet')}</span></div><div class="kpi-value">$3,486.30</div><div class="kpi-foot"><span>Protected reserve on</span></div></article><article class="kpi-card"><div class="kpi-label">Policy decisions <span class="icon">${icon('shield')}</span></div><div class="kpi-value">42</div><div class="kpi-foot"><span class="change-positive">40 approved</span><span>2 rejected</span></div></article></section>
    <section class="dashboard-grid"><article class="panel"><div class="panel-header"><div><h2>Equity history</h2><p class="panel-subtitle">Portfolio value · last 7 days · simulated snapshot</p></div><select class="select" aria-label="Equity history range"><option>7 days</option><option>30 days</option><option>90 days</option></select></div><div class="chart-wrap"><svg viewBox="0 0 700 230" role="img" aria-labelledby="equity-chart-title equity-chart-desc"><title id="equity-chart-title">Portfolio equity history</title><desc id="equity-chart-desc">Simulated equity rises from 11,690 dollars to 12,486 dollars over seven days.</desc><defs><linearGradient id="equity-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f59e0b" stop-opacity=".2"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></linearGradient></defs><line class="chart-grid-line" x1="0" x2="700" y1="30" y2="30"/><line class="chart-grid-line" x1="0" x2="700" y1="90" y2="90"/><line class="chart-grid-line" x1="0" x2="700" y1="150" y2="150"/><path class="chart-area" d="M0 184 C45 177 70 167 112 172 S190 143 228 150 S295 120 338 129 S405 100 450 108 S510 70 557 83 S620 56 700 34 V220H0Z"/><path class="chart-line" d="M0 184 C45 177 70 167 112 172 S190 143 228 150 S295 120 338 129 S405 100 450 108 S510 70 557 83 S620 56 700 34"/><circle class="chart-point" cx="700" cy="34" r="5"/><text class="chart-label" x="0" y="224">Nov 22</text><text class="chart-label" x="224" y="224">Nov 24</text><text class="chart-label" x="450" y="224">Nov 26</text><text class="chart-label" x="660" y="224">Today</text></svg><div class="chart-legend"><span class="legend-line"></span><span>Portfolio equity</span><span class="legend-value">$12,486.30</span></div></div></article><article class="panel"><div class="panel-header"><div><h2>Policy events</h2><p class="panel-subtitle">Latest decisions affecting your robots</p></div><button class="text-button" data-route="controls">View controls</button></div><div class="policy-list"><div class="policy-event"><div><strong>Atlas order approved</strong><span>WOKB → USDC · within its trade limit</span></div><time>2m</time></div><div class="policy-event warning"><div><strong>Northstar remains paused</strong><span>Manual pause · no new orders accepted</span></div><time>1h</time></div><div class="policy-event rejected"><div><strong>Kestrel order rejected</strong><span>Cross-robot conflict · no swap attempted</span></div><time>3h</time></div><div class="policy-event"><div><strong>Reserve remains isolated</strong><span>Unallocated capital is outside robot vaults</span></div><time>Yesterday</time></div></div></article></section>
    <div class="section-heading"><h2>Robot accounts</h2><button class="text-button" data-route="robots">View all robots <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="robot-grid">${robots.map(robotCard).join('')}</section>
    <div class="section-heading"><h2>Recent orders</h2><button class="text-button" data-route="activity">Open activity <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="panel"><table class="order-table"><thead><tr><th>Order</th><th>Robot</th><th>Pair</th><th>Amount</th><th>Policy</th><th>Status</th></tr></thead><tbody><tr><td class="mono">ord_8F3A2</td><td><strong>Atlas</strong></td><td>WOKB / USDC</td><td>$84.20</td><td>Approved</td><td><span class="pill-status change-positive"><span class="status-dot teal"></span>Confirmed</span></td></tr><tr><td class="mono">ord_8F39C</td><td><strong>Kestrel</strong></td><td>USDC / xETH</td><td>$156.00</td><td>Weekly loss limit</td><td><span class="pill-status change-negative"><span class="status-dot" style="background:var(--coral)"></span>Rejected</span></td></tr><tr><td class="mono">ord_8F38A</td><td><strong>Atlas</strong></td><td>xBTC / USDC</td><td>$210.50</td><td>Approved</td><td><span class="pill-status" style="color:#fbd38d"><span class="status-dot"></span>Pending</span></td></tr></tbody></table></section>`);
}

function renderRobots() {
  return shell('robots', `<div class="page-header"><div><p class="eyebrow">Capital stays independent</p><h1>Robot accounts</h1><p class="page-description">Each robot has its own allocation, controls, credentials, and operating state. The dashboard is simulated until a wallet is connected.</p></div><div class="button-row">${button('Connect robot', 'connect-robot', 'primary')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Connected robots <span class="icon">${icon('bot')}</span></div><div class="kpi-value">3</div><div class="kpi-foot"><span>2 active · 1 paused</span></div></article><article class="kpi-card"><div class="kpi-label">Robot equity <span class="icon">${icon('activity')}</span></div><div class="kpi-value">$9,056.30</div><div class="kpi-foot"><span>72.5% of portfolio</span></div></article><article class="kpi-card"><div class="kpi-label">Healthy connections <span class="icon">${icon('shield')}</span></div><div class="kpi-value">2 / 3</div><div class="kpi-foot"><span class="change-negative">1 needs attention</span></div></article><article class="kpi-card"><div class="kpi-label">Scoped credentials <span class="icon">${icon('code')}</span></div><div class="kpi-value">3</div><div class="kpi-foot"><span>Last rotated 4d ago</span></div></article></section><div class="section-heading"><h2>All robots</h2><span class="panel-subtitle">Connection method and control state are always visible</span></div><section class="robot-grid">${robots.map(robotCard).join('')}</section>`);
}

function renderRobotLegacy() {
  const robot = robots.find(candidate => candidate.id === selectedRobotId) || robots[0];
  const robotActive = robot.active ?? robot.status === 'Active';
  return shell('robot', `<div class="page-header"><div><button class="text-button" data-route="robots"><span class="icon" style="display:inline-flex;vertical-align:middle;transform:rotate(90deg)">${icon('chevron')}</span> Back to robots</button><div class="detail-hero" style="margin-top:18px">${robotAvatar(robot)}<div><h1>${robot.name}</h1><p>${robot.method} · local demo state</p></div><span class="robot-status ${robotActive ? 'active' : 'paused'}"><span class="status-dot ${robotActive ? 'teal' : ''}"></span>${robotActive ? 'Entries enabled' : 'Paused'}</span></div></div><div class="button-row">${button(robotActive ? 'Pause robot' : 'Resume robot', robotActive ? 'pause-robot' : 'resume-robot', 'secondary', 'small')}${button('Move funds', 'open-funds', 'primary', 'small')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Current equity</div><div class="kpi-value">${robot.equity}</div><div class="kpi-foot"><span class="${robot.pnl.startsWith('-') ? 'change-negative' : 'change-positive'}">${robot.pnl}</span><span>simulated snapshot</span></div></article><article class="kpi-card"><div class="kpi-label">Available balance</div><div class="kpi-value">${robot.equity}</div><div class="kpi-foot"><span>Demo API snapshot</span></div></article><article class="kpi-card"><div class="kpi-label">Initial allocation</div><div class="kpi-value">${robot.allocation}</div><div class="kpi-foot"><span>Reference: demo equity</span></div></article><article class="kpi-card"><div class="kpi-label">Max trade amount</div><div class="kpi-value">$${robot.controls?.maxTradeUsd?.toFixed(2) || '0.00'}</div><div class="kpi-foot"><span>0 means unlimited</span></div></article></section><section class="detail-layout" style="margin-top:14px"><article class="panel"><div class="panel-header"><div><h2>Holdings</h2><p class="panel-subtitle">No live balances are connected in demo mode.</p></div><span class="tag neutral">Simulated snapshot</span></div><table class="asset-table"><thead><tr><th>Asset</th><th>Balance</th><th>Value</th><th>Weight</th></tr></thead><tbody><tr><td><strong>USDC</strong></td><td>Demo balance</td><td>${robot.equity}</td><td>100%</td></tr></tbody></table></article><aside class="panel"><div class="panel-header"><div><h2>Account controls</h2><p class="panel-subtitle">Applied to ${robot.name} only</p></div></div><div class="metric-stack"><div class="mini-stat"><span>Allowed assets</span><strong>${robot.controls?.allowedAssets?.join(', ') || 'Not configured'}</strong></div><div class="mini-stat"><span>Exit mode</span><strong class="${robot.controls?.exitOnly ? 'change-negative' : 'change-positive'}">${robot.controls?.exitOnly ? 'Exit-only' : 'Normal'}</strong></div><div class="mini-stat"><span>Credential</span><strong class="mono">${robot.credentialId || 'demo scoped'}</strong></div></div><div class="button-row" style="margin-top:18px"><button class="button secondary" data-action="manage-controls">Manage controls</button><button class="button danger" data-action="revoke-robot" data-robot="${robot.id}">Revoke credential</button></div></aside></section><div class="section-heading"><h2>Recent order activity</h2><button class="text-button" data-route="activity">View all</button></div><section class="panel"><p class="panel-subtitle">Order history is available from the Activity page; rejection codes are shown there when present.</p></section>`);
}

function renderControlsLegacy() {
  return shell('controls', `<div class="page-header"><div><p class="eyebrow">Plain-English financial policies</p><h1>Controls</h1><p class="page-description">Set boundaries for one robot, coordinate several, or protect the whole portfolio. Policies narrow permission; they never grant the executor more authority.</p></div><div class="button-row">${button('Add policy', 'add-policy', 'primary')}</div></div><section class="control-grid"><div class="control-column"><p class="eyebrow">Individual robot</p><article class="policy-card"><div class="policy-card-header"><div><h3>Atlas order size</h3><p>Keep every new order below 2% of current robot equity.</p></div><span class="tag positive">Active</span></div><div class="detail-line"><span>Reference value</span><strong>Current equity</strong></div><div class="detail-line"><span>Last evaluated</span><strong>2m ago</strong></div></article><article class="policy-card"><div class="policy-card-header"><div><h3>Kestrel loss guard</h3><p>When weekly losses reach 5%, allow exits and suspend new purchases.</p></div><span class="tag warning">Triggered</span></div><div class="detail-line"><span>Current state</span><strong class="change-negative">Exit-only</strong></div><div class="detail-line"><span>Week to date</span><strong>5.4% loss</strong></div></article></div><div class="control-column"><p class="eyebrow">Cross-robot</p><article class="policy-card priority"><div class="policy-card-header"><div><h3>Loss rotation</h3><p>When Atlas reaches its weekly loss limit, suspend new purchases and activate Kestrel.</p></div><span class="tag positive">Watching</span></div><div class="policy-flow"><span class="step">Atlas limit</span><span class="arrow">→</span><span class="step">Pause entries</span><span class="arrow">→</span><span class="step">Kestrel active</span></div></article><article class="policy-card"><div class="policy-card-header"><div><h3>Shared WOKB exposure</h3><p>Keep combined WOKB exposure under 35% across Atlas and Northstar.</p></div><span class="tag positive">Active</span></div><div class="detail-line"><span>Current exposure</span><strong>18.4%</strong></div><div class="detail-line"><span>Remaining headroom</span><strong class="change-positive">16.6%</strong></div></article></div><div class="control-column"><p class="eyebrow">Portfolio</p><article class="policy-card"><div class="policy-card-header"><div><h3>Protected reserve</h3><p>Keep at least 20% of total equity unallocated and withdrawable.</p></div><span class="tag positive">Active</span></div><div class="detail-line"><span>Current reserve</span><strong>$3,486.30 · 27.9%</strong></div><div class="detail-line"><span>Policy priority</span><strong>Global</strong></div></article><article class="policy-card"><div class="policy-card-header"><div><h3>Emergency pause</h3><p>Stop new entries across every robot. Risk-reducing exits remain available.</p></div><span class="tag neutral">Off</span></div><button class="button danger small" data-action="emergency-pause" style="margin-top:14px">Pause all entries</button></article></div></section><section class="panel" style="margin-top:34px"><div class="panel-header"><div><h2>How a decision is made</h2><p class="panel-subtitle">Security and global restrictions sit above robot preferences</p></div><span class="tag neutral">Priority order</span></div><div class="policy-flow" style="font-size:12px"><span class="step">Security</span><span class="arrow">→</span><span class="step">Portfolio</span><span class="arrow">→</span><span class="step">Cross-robot</span><span class="arrow">→</span><span class="step">Robot</span><span class="arrow">→</span><span class="step">Execution</span></div></section>`);
}

function renderFunds() {
  return shell('funds', `<div class="page-header"><div><p class="eyebrow">Capital movement</p><h1>Funds</h1><p class="page-description">Keep a reserve, allocate independently, and see the consequence of every change before your wallet is asked to confirm.</p></div><div class="button-row">${button('Deposit', 'deposit-funds', 'secondary')}${button('Withdraw', 'withdraw-funds', 'primary')}</div></div><section class="funds-layout"><article class="reserve-card"><div><p class="eyebrow">Protected reserve</p><div class="kpi-value">$3,486.30</div><p>27.9% of portfolio equity is unallocated and available for future allocation or withdrawal.</p></div><div class="button-row">${button('Allocate capital', 'allocate-funds', 'primary', 'small')}${button('Move between robots', 'transfer-funds', 'ghost', 'small')}</div></article><article class="panel"><div class="panel-header"><div><h2>Allocation map</h2><p class="panel-subtitle">$9,000.00 allocated across three independent vaults</p></div><span class="tag positive">Within reserve policy</span></div><div class="allocation-list"><div class="allocation-row"><div>${robotAvatar(robots[0])}<div><label>Atlas</label><small>Active · $4,000 allocation</small></div></div><strong>44.4%</strong><div class="allocation-bar"><span style="width:44.4%"></span></div></div><div class="allocation-row"><div>${robotAvatar(robots[1])}<div><label>Kestrel</label><small>Active · $3,000 allocation</small></div></div><strong>33.3%</strong><div class="allocation-bar"><span style="width:33.3%;background:var(--violet)"></span></div></div><div class="allocation-row"><div>${robotAvatar(robots[2])}<div><label>Northstar</label><small>Paused · $2,000 allocation</small></div></div><strong>22.2%</strong><div class="allocation-bar"><span style="width:22.2%;background:var(--teal)"></span></div></div></div></article></section><div class="section-heading"><h2>Recent capital events</h2></div><section class="panel"><table class="order-table"><thead><tr><th>Event</th><th>Amount</th><th>From</th><th>To</th><th>State</th></tr></thead><tbody><tr><td><strong>Allocation</strong><br><span class="mono">Nov 27 · 09:42</span></td><td>$500.00</td><td>Reserve</td><td>Atlas</td><td><span class="pill-status change-positive"><span class="status-dot teal"></span>Confirmed</span></td></tr><tr><td><strong>Withdrawal</strong><br><span class="mono">Nov 24 · 16:18</span></td><td>$250.00</td><td>Reserve</td><td>Wallet</td><td><span class="pill-status change-positive"><span class="status-dot teal"></span>Confirmed</span></td></tr></tbody></table></section>`);
}

function renderActivityLegacy() {
  const orders = dashboardSnapshot?.orders || [];
  const rows = orders.length ? orders.map(order => {
    const robot = robots.find(candidate => `robot_${candidate.id}` === order.robotId);
    const rejected = order.status === 'rejected';
    const description = rejected ? `Request rejected${order.rejectionCode ? ` · ${order.rejectionCode}` : ''}` : `${order.side} ${order.asset} request accepted in demo mode`;
    return `<tr><td>${new Date(order.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td><span class="tag ${rejected ? '' : 'positive'}">Order</span></td><td><strong>${robot?.name || order.robotId}</strong></td><td>${description}</td><td><span class="pill-status ${rejected ? 'change-negative' : 'change-positive'}"><span class="status-dot ${rejected ? '' : 'teal'}"></span>${order.status}</span></td><td class="mono">${order.id}</td></tr>`;
  }).join('') : '<tr><td colspan="6">No demo orders yet. Run one of the explicitly labelled demo requests above or use the developer example.</td></tr>';
  return shell('activity', `<div class="page-header"><div><p class="eyebrow">One audit trail</p><h1>Activity</h1><p class="page-description">Orders and policy decisions from the local demo snapshot. Rejected orders show their machine-readable reason.</p></div><div class="simulation-note" style="margin-top:0"><span class="status-dot"></span> Simulated only · no blockchain transaction status</div></div><section class="panel"><div class="activity-filters"><button class="filter-button active">All activity</button><button class="filter-button">Orders</button><button class="filter-button">Rejected</button><button class="filter-button">Policy events</button><button class="filter-button">Capital</button><button class="filter-button">Pending</button></div><table class="order-table"><thead><tr><th>Time</th><th>Type</th><th>Robot / scope</th><th>What happened</th><th>Status</th><th>Reference</th></tr></thead><tbody>${rows}</tbody></table></section>`);
}

function renderDevelopersLegacy() {
  return shell('developers', `<div class="page-header"><div><p class="eyebrow">Infrastructure for strategy builders</p><h1>Developers</h1><p class="page-description">One scoped API for account data, policy-aware order execution, status, and webhooks. Your robot should not need to know Solidity, TapeOut, or X Layer RPC details.</p></div><div class="button-row">${button('Create sandbox key', 'create-key', 'primary')}</div></div><section class="developer-grid"><article class="panel"><div class="panel-header"><div><h2>Quick start</h2><p class="panel-subtitle">From first request to confirmed order</p></div><span class="tag neutral">Sandbox</span></div><div class="step-list"><div class="step"><span class="step-number">1</span><div><strong>Create a scoped credential</strong><p>One credential maps to one robot account. Rotate or revoke it at any time.</p></div></div><div class="step"><span class="step-number">2</span><div><strong>Read account equity</strong><p>Use the account endpoints to size orders from the correct robot equity.</p></div></div><div class="step"><span class="step-number">3</span><div><strong>Submit with an idempotency key</strong><p>Send asset, side, amount, slippage, expiry, and your external reference.</p></div></div><div class="step"><span class="step-number">4</span><div><strong>Receive the final result</strong><p>Poll status or listen for a signed webhook. Confirmation is never implied by acknowledgement.</p></div></div></div></article><article class="panel"><div class="panel-header"><div><h2>Core endpoints</h2><p class="panel-subtitle">Base URL · <span class="mono">https://api.octogate.dev/v1</span></p></div><button class="copy-button" data-action="copy-base-url">Copy base URL</button></div><div class="endpoint-list"><div class="endpoint-card"><span class="method">GET</span><div><strong>/account</strong><span>Robot identity, equity, permissions, and status</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="GET /v1/account">Copy</button></div><div class="endpoint-card"><span class="method">GET</span><div><strong>/account/balances</strong><span>Available cash and token balances</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="GET /v1/account/balances">Copy</button></div><div class="endpoint-card"><span class="method" style="color:var(--amber)">POST</span><div><strong>/orders</strong><span>Submit a validated, policy-aware order</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="POST /v1/orders">Copy</button></div><div class="endpoint-card"><span class="method">GET</span><div><strong>/orders/:orderId</strong><span>Track the durable order lifecycle</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="GET /v1/orders/:orderId">Copy</button></div></div><pre class="code-block"><span class="comment"># simulated sandbox request</span>
curl "$BASE_URL/orders" \
  -H <span class="string">"Authorization: Bearer $OCTOGATE_KEY"</span> \
  -H <span class="string">"Idempotency-Key: robot-$(date +%s)"</span> \
  -d '{
    <span class="key">"asset"</span>: <span class="string">"WOKB"</span>, <span class="key">"side"</span>: <span class="string">"buy"</span>,
    <span class="key">"quoteAmount"</span>: <span class="string">"84.20"</span>, <span class="key">"slippageBps"</span>: <span class="string">"50"</span>,
    <span class="key">"expiry"</span>: <span class="string">"$EXPIRY"</span>
  }'</pre></article></section>`);
}

function renderDevelopers() {
  const apiBaseUrl = `${API_ORIGIN || window.location.origin}/v1`;
  const example = [
    '# A robot uses its own scoped credential',
    `BASE_URL="${apiBaseUrl}"`,
    'curl "$BASE_URL/live/orders/prepare" -H "Authorization: Bearer $OCTOGATE_KEY"',
    '  -H "Idempotency-Key: robot-$(date +%s)" -H "Content-Type: application/json"',
    '  -d @order.json'
  ].join('\\n');
  return shell('developers', `<div class="page-header"><div><p class="eyebrow">Infrastructure for strategy builders</p><h1>Developers</h1><p class="page-description">Build the strategy. We'll handle authorization, isolated capital, transaction preparation, and reconciliation.</p></div><div class="button-row"><a class="button primary" href="/v1/openapi.json" target="_blank" rel="noreferrer">Open API specification</a></div></div><section class="developer-grid"><article class="panel"><div class="panel-header"><div><h2>Quick start</h2><p class="panel-subtitle">From credential to reconciled result</p></div><span class="tag neutral">Live robot API</span></div><div class="step-list"><div class="step"><span class="step-number">1</span><div><strong>Receive a scoped credential</strong><p>The portfolio owner creates one robot vault and gives your process its one-time credential.</p></div></div><div class="step"><span class="step-number">2</span><div><strong>Prepare an order</strong><p>Submit the exact router, assets, amounts, deadline, request ID, and exit intent with an idempotency key.</p></div></div><div class="step"><span class="step-number">3</span><div><strong>Sign independently</strong><p>Your configured executor reviews and broadcasts the prepared transaction. OctoGate never receives its private key.</p></div></div><div class="step"><span class="step-number">4</span><div><strong>Attach and reconcile</strong><p>Attach the transaction hash, then read the durable pending, confirmed, failed, or unknown state.</p></div></div></div></article><article class="panel"><div class="panel-header"><div><h2>Core endpoints</h2><p class="panel-subtitle">Base URL · <span class="mono">${escapeHtml(apiBaseUrl)}</span></p></div><button class="copy-button" data-action="copy-base-url">Copy base URL</button></div><div class="endpoint-list"><div class="endpoint-card"><span class="method">POST</span><div><strong>/live/orders/prepare</strong><span>Validate controls and prepare the executor transaction</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="POST /v1/live/orders/prepare">Copy</button></div><div class="endpoint-card"><span class="method">GET</span><div><strong>/live/orders/:orderId</strong><span>Read this robot's durable order state</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="GET /v1/live/orders/:orderId">Copy</button></div><div class="endpoint-card"><span class="method">POST</span><div><strong>/live/orders/:orderId/transaction</strong><span>Attach the executor's submitted transaction hash</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="POST /v1/live/orders/:orderId/transaction">Copy</button></div><div class="endpoint-card"><span class="method">GET</span><div><strong>/openapi.json</strong><span>Inspect the complete API surface</span></div><button class="copy-button" data-action="copy-endpoint" data-copy="GET /v1/openapi.json">Copy</button></div></div><pre class="code-block">${escapeHtml(example)}</pre></article></section><section class="developer-lower"><article class="panel"><div class="panel-header"><div><h2>Execution boundary</h2><p class="panel-subtitle">Your robot keeps its strategy and signer</p></div></div><p class="panel-copy">OctoGate validates the request, applies owner controls, and records the lifecycle. Your process decides when to trade and its executor signs independently.</p></article><article class="panel"><div class="panel-header"><div><h2>Credential management</h2><p class="panel-subtitle">Rotate or revoke one robot at a time</p></div></div><p class="panel-copy">Credentials are scoped to one robot account. Store the one-time secret outside application logs and revoke it immediately if the executor is compromised.</p></article></section>`);
}

// Functional demo control editor. Values are persisted by the local API and
// deliberately marked demo-only; production authentication will be wallet/user scoped.
function renderControlsInlineLegacy() {
  const snapshot = dashboardSnapshot || { controls: { portfolio: { maxTradeUsd: 0, reserveFloorUsd: 0 }, robots: [], crossRobot: [] } };
  const configured = snapshot.controls || { portfolio: { maxTradeUsd: 0, reserveFloorUsd: 0 }, robots: [], crossRobot: [] };
  const robotForms = configured.robots.map(robot => `<article class="policy-card">
    <div class="policy-card-header"><div><h3>${robot.name} · individual controls</h3><p>Only ${robot.name}'s scoped account is affected.</p></div><span class="tag positive">Persistent demo state</span></div>
    <form class="control-form" data-control-form="robot" data-robot-id="${robot.id}">
      <div class="form-grid"><label>Max trade USD<input name="maxTradeUsd" type="number" min="0" step="0.01" value="${robot.controls.maxTradeUsd}"></label><label>Reserve floor USD<input name="reserveFloorUsd" type="number" min="0" step="0.01" value="${robot.controls.reserveFloorUsd}"></label><label>Daily loss cap USD<input name="maxDailyLossUsd" type="number" min="0" step="0.01" value="${robot.controls.maxDailyLossUsd}"></label></div>
      <label class="check-row"><input name="exitOnly" type="checkbox" ${robot.controls.exitOnly ? 'checked' : ''}> Exit-only mode</label>
      <label>Allowed assets (comma separated)<input name="allowedAssets" value="${robot.controls.allowedAssets.join(', ')}"></label><button class="button small secondary" type="submit">Save ${robot.name} controls</button>
    </form></article>`).join('');
  const cross = configured.crossRobot[0] || { sourceRobotId: configured.robots[0]?.id || '', targetRobotId: configured.robots[1]?.id || '', enabled: false, reason: '' };
  const robotOptions = configured.robots.map(robot => `<option value="${robot.id}">${robot.name}</option>`).join('');
  return shell('controls', `<div class="page-header"><div><p class="eyebrow">Plain-English financial policies</p><h1>Controls</h1><p class="page-description">Define individual, cross-robot, and portfolio-wide financial boundaries. Every save below is durable demo state and never broadcasts a transaction.</p></div><span class="tag neutral">Demo owner controls</span></div>
    <section class="control-grid"><div class="control-column"><p class="eyebrow">Portfolio-wide</p><article class="policy-card priority"><div class="policy-card-header"><div><h3>Protected reserve and order ceiling</h3><p>These constraints apply before a robot-specific permission is considered.</p></div><span class="tag positive">Active</span></div><form class="control-form" data-control-form="portfolio"><label>Max trade USD (0 = unlimited)<input name="maxTradeUsd" type="number" min="0" step="0.01" value="${configured.portfolio.maxTradeUsd}"></label><label>Protected reserve USD<input name="reserveFloorUsd" type="number" min="0" step="0.01" value="${configured.portfolio.reserveFloorUsd}"></label><button class="button small primary" type="submit">Save portfolio controls</button></form></article></div><div class="control-column"><p class="eyebrow">Cross-robot</p><article class="policy-card"><div class="policy-card-header"><div><h3>Independent robot coordination</h3><p>An active source robot can deny new entries for the selected target without changing any other robot.</p></div><span class="tag positive">Configurable</span></div><form class="control-form" data-control-form="cross"><label>Source robot<select name="sourceRobotId">${robotOptions}</select></label><label>Target robot<select name="targetRobotId">${robotOptions}</select></label><label>Reason<input name="reason" maxlength="240" value="${escapeHtml(cross.reason || '')}"></label><label class="check-row"><input name="enabled" type="checkbox" ${cross.enabled ? 'checked' : ''}> Enforce while source is active</label><button class="button small secondary" type="submit">Save cross-robot rule</button></form></article></div></section><section class="control-grid">${robotForms}</section><section class="panel" style="margin-top:34px"><div class="panel-header"><div><h2>Decision order</h2><p class="panel-subtitle">Security and portfolio restrictions remain above robot preferences</p></div><span class="tag neutral">No broadcast</span></div><div class="policy-flow" style="font-size:12px"><span class="step">Security</span><span class="arrow">→</span><span class="step">Portfolio</span><span class="arrow">→</span><span class="step">Cross-robot</span><span class="arrow">→</span><span class="step">Robot</span><span class="arrow">→</span><span class="step">Execution</span></div></section>`);
}

// The controls page is intentionally summary-first. Editors open only when the
// owner chooses one scope, keeping the three financial boundaries readable on
// desktop and usable on narrow screens.
function renderControls() {
  const configured = dashboardSnapshot?.controls || { portfolio: { maxTradeUsd: 0, reserveFloorUsd: 0 }, robots: [], crossRobot: [] };
  const portfolio = configured.portfolio || { maxTradeUsd: 0, reserveFloorUsd: 0 };
  const rules = configured.crossRobot || [];
  const robotSummaries = configured.robots?.length ? configured.robots.map(robot => `<div class="control-summary-row"><div>${robotIdentityInline(robot.id)}<span>Maximum trade size ${robot.controls.maxTradeUsd > 0 ? usd(robot.controls.maxTradeUsd) : 'off'} · minimum capital ${usd(robot.controls.reserveFloorUsd)}${robot.controls.minCapitalPercent ? ` or ${robot.controls.minCapitalPercent}%` : ''} · ${robot.controls.exitOnly ? 'exit-only' : 'entries allowed'}</span></div><button class="button small secondary" data-action="edit-robot-controls" data-robot="${escapeHtml(robot.id)}">Edit settings</button></div>`).join('') : '<p class="empty-state compact">No sandbox robots registered yet.</p>';
  const ruleSummaries = rules.length ? rules.map(rule => `<div class="control-summary-row"><div><span class="robot-coordination">${robotIdentityInline(rule.sourceRobotId)} <span aria-label="restricts">→</span> ${robotIdentityInline(rule.targetRobotId)}</span><span>${escapeHtml(rule.reason || 'No reason provided')} · ${rule.enabled ? 'enforced' : 'off'}</span></div><button class="button small secondary" data-action="edit-cross-rule" data-source="${escapeHtml(rule.sourceRobotId)}" data-target="${escapeHtml(rule.targetRobotId)}">Edit</button></div>`).join('') : '<p class="empty-state compact">No cross-robot rules configured.</p>';
  const automation = dashboardSnapshot?.automation || { rules: [], scenario: {} };
  const automationRows = automation.rules.length ? automation.rules.map(rule => `<div class="control-summary-row"><div><strong>${escapeHtml(rule.name)}</strong><span>${rule.targets.length ? rule.targets.map(id => escapeHtml(configured.robots.find(robot => robot.id === id)?.name || id)).join(', ') : 'All robots'} · ${escapeHtml(rule.effect)} · ${rule.match === 'all' ? 'AND' : 'OR'} · ${rule.enabled ? 'on' : 'off'}</span></div><div class="button-row"><button class="button small secondary" data-action="edit-automation-rule" data-rule-id="${escapeHtml(rule.id)}">Edit</button><button class="button small danger" data-action="delete-automation-rule" data-rule-id="${escapeHtml(rule.id)}">Remove</button></div></div>`).join('') : '<p class="empty-state compact">No global automation rules yet. Individual robot settings still apply.</p>';
  return shell('controls', `<div class="page-header"><div><p class="eyebrow">Sandbox policy controls</p><h1>Controls</h1><p class="page-description">Review each boundary at a glance. Open one editor at a time to change a persisted simulated policy.</p></div><span class="tag neutral">Owner scope · simulated</span></div>
    <section class="control-sections" aria-label="Control scopes"><article class="panel control-section"><div class="panel-header"><div><p class="eyebrow">01 · Portfolio controls</p><h2>Protect the whole sandbox</h2><p class="panel-subtitle">Applies before robot-specific permissions.</p></div><span class="tag positive">Global</span></div><div class="control-summary"><div><span>Max trade</span><strong>${portfolio.maxTradeUsd > 0 ? usd(portfolio.maxTradeUsd) : 'Unlimited'}</strong></div><div><span>Protected reserve</span><strong>${usd(portfolio.reserveFloorUsd)}</strong></div></div><button class="button secondary" data-action="edit-portfolio-controls">Edit portfolio controls</button></article>
      <article class="panel control-section"><div class="panel-header"><div><p class="eyebrow">02 · Individual robot controls</p><h2>Keep accounts independent</h2><p class="panel-subtitle">Each robot has its own limits and allowed assets.</p></div><button class="button secondary small" data-action="register-sandbox-robot">Register robot</button></div><div class="control-summary-list">${robotSummaries}</div></article>
      <article class="panel control-section"><div class="panel-header"><div><p class="eyebrow">03 · Global automation</p><h2>Coordinate the portfolio</h2><p class="panel-subtitle">Choose one, several or all robots. Sandbox rules affect simulated order decisions; they do not protect live direct contract calls.</p></div><button class="button secondary small" data-action="add-automation-rule">Add automation rule</button></div><div class="control-summary-list">${automationRows}</div><div class="button-row"><button class="button secondary small" data-action="edit-automation-scenario">Set test conditions</button><button class="button secondary small" data-action="record-sandbox-outcome">Record simulated result</button></div><p class="field-help">Market and performance inputs are owner-set scenarios, never a live price feed. A closure or notification is a request, not a completed action.</p><div class="panel-header"><div><h3>Robot active-state coordination</h3><p class="panel-subtitle">A source can restrict a different target robot.</p></div><button class="button secondary small" data-action="add-cross-rule">Add rule</button></div><div class="control-summary-list">${ruleSummaries}</div></article></section>
    <section class="panel decision-order"><div class="panel-header"><div><h2>Decision order</h2><p class="panel-subtitle">Global rules never override individual protections.</p></div><span class="tag neutral">Sandbox only</span></div><div class="policy-flow"><span class="flow-item"><span class="step">Security</span><span class="arrow" aria-hidden="true">→</span></span><span class="flow-item"><span class="step">Portfolio</span><span class="arrow" aria-hidden="true">→</span></span><span class="flow-item"><span class="step">Robot</span><span class="arrow" aria-hidden="true">→</span></span><span class="flow-item"><span class="step">Automation</span><span class="arrow" aria-hidden="true">→</span></span><span class="step">Request</span></div></section>`);
}

function usd(value) { return `$${Number(value || 0).toFixed(2)}`; }
function robotName(robotId) { return robots.find(robot => robot.id === String(robotId).replace('robot_', ''))?.name || robotId; }
function liveOrderRows(orders) {
  if (!orders.length) return '<tr><td colspan="6">No orders recorded yet.</td></tr>';
  return orders.map(order => {
    const rejected = order.status === 'rejected';
    const reason = order.rejectionCode ? `Rejected · ${order.rejectionCode}` : 'Allowed · simulated';
    return `<tr><td class="mono">${order.id}</td><td><strong>${robotName(order.robotId)}</strong></td><td>${order.asset}</td><td>${usd(order.quoteAmount ?? order.quantity)}</td><td>${reason}</td><td><span class="pill-status ${rejected ? 'change-negative' : 'change-positive'}"><span class="status-dot ${rejected ? '' : 'teal'}"></span>${rejected ? 'Rejected · simulated' : 'Confirmed · simulated'}</span></td></tr>`;
  }).join('');
}
function renderPortfolioLiveLegacy() {
  const account = dashboardSnapshot?.account || { equityUsd: 0, availableUsd: 0, pnlUsd: 0, robotCount: robots.length };
  const orders = dashboardSnapshot?.orders || [];
  const activeCount = robots.filter(robot => robot.active ?? robot.status === 'Active').length;
  return shell('portfolio', `<div class="page-header"><div><p class="eyebrow">Local demo snapshot</p><h1>Portfolio overview</h1><p class="page-description">${account.robotCount} isolated robot accounts with independent credentials and policy controls.</p><div class="simulation-note"><span class="status-dot"></span> Simulated data · no live funds connected · no broadcast</div></div><div class="button-row">${button('Preview funds', 'open-funds', 'secondary')}${button('Preview robot connection', 'connect-robot', 'primary')}</div></div><section class="kpi-grid" aria-label="Portfolio summary"><article class="kpi-card"><div class="kpi-label">Robot equity</div><div class="kpi-value">${usd(account.equityUsd)}</div><div class="kpi-foot"><span>${account.robotCount} isolated accounts</span></div></article><article class="kpi-card"><div class="kpi-label">Available demo reserve</div><div class="kpi-value">${usd(account.availableUsd)}</div><div class="kpi-foot"><span>No wallet balance connected</span></div></article><article class="kpi-card"><div class="kpi-label">P&amp;L snapshot</div><div class="kpi-value">${usd(account.pnlUsd)}</div><div class="kpi-foot"><span>Reference: local demo state</span></div></article><article class="kpi-card"><div class="kpi-label">Operating robots</div><div class="kpi-value">${activeCount} / ${robots.length}</div><div class="kpi-foot"><span>Pause state is owner-scoped</span></div></article></section><section class="dashboard-grid"><article class="panel"><div class="panel-header"><div><h2>Equity history</h2><p class="panel-subtitle">Unavailable in the local demo snapshot</p></div><span class="tag neutral">No fabricated chart</span></div><p class="empty-state">The MVP API stores the current account snapshot and order history. A production PostgreSQL equity series will populate this chart after reconciled balances are available.</p></article><article class="panel"><div class="panel-header"><div><h2>Policy state</h2><p class="panel-subtitle">Current operating boundary</p></div><span class="tag positive">${dashboardSnapshot?.policy?.circuit ? `Circuit ${dashboardSnapshot.policy.circuitId}` : 'Demo controls'}</span></div><div class="policy-list"><div class="policy-event"><div><strong>Scoped credentials</strong><span>Each robot can read and submit only within its own account.</span></div></div><div class="policy-event warning"><div><strong>Cross-robot rule</strong><span>Configured rules can change the target robot's entry permission.</span></div></div><div class="policy-event rejected"><div><strong>Testnet boundary</strong><span>Testnet policy is synthetic; live TapeOut is proven only on the mainnet fork.</span></div></div></div></article></section><div class="section-heading"><h2>Robot accounts</h2><button class="text-button" data-route="robots">View all robots <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="robot-grid">${robots.map(robotCard).join('')}</section><div class="section-heading"><h2>Recent orders</h2><button class="text-button" data-route="activity">Open activity <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="panel"><table class="order-table"><thead><tr><th>Order</th><th>Robot</th><th>Asset</th><th>Amount</th><th>Decision</th><th>Status</th></tr></thead><tbody>${liveOrderRows(orders)}</tbody></table></section>`);
}
function renderRobotsLiveLegacy() {
  const activeCount = robots.filter(robot => robot.active ?? robot.status === 'Active').length;
  const equity = robots.reduce((sum, robot) => sum + Number(String(robot.equity).replace(/[$,]/g, '') || 0), 0);
  return shell('robots', `<div class="page-header"><div><p class="eyebrow">Capital stays independent</p><h1>Robot accounts</h1><p class="page-description">Each robot has its own allocation, controls, credential scope, and operating state.</p><div class="simulation-note"><span class="status-dot"></span> Demo API snapshot · no live funds connected</div></div><div class="button-row">${button('Preview robot connection', 'connect-robot', 'primary')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Connected robots</div><div class="kpi-value">${robots.length}</div><div class="kpi-foot"><span>${activeCount} operating · ${robots.length - activeCount} paused</span></div></article><article class="kpi-card"><div class="kpi-label">Robot equity</div><div class="kpi-value">${usd(equity)}</div><div class="kpi-foot"><span>Simulated account snapshots</span></div></article><article class="kpi-card"><div class="kpi-label">Connection health</div><div class="kpi-value">${robots.filter(robot => robot.health === 'Healthy').length} / ${robots.length}</div><div class="kpi-foot"><span>Demo adapter status</span></div></article><article class="kpi-card"><div class="kpi-label">Scoped credentials</div><div class="kpi-value">${robots.length}</div><div class="kpi-foot"><span>Revoke per robot</span></div></article></section><div class="section-heading"><h2>All robots</h2><span class="panel-subtitle">Operating state and restriction are always visible</span></div><section class="robot-grid">${robots.map(robotCard).join('')}</section>`);
}

function renderLivePortfolio() {
  const state = livePortfolio?.state;
  const liveRobots = state?.robots || [];
  return shell('portfolio', `<div class="page-header"><div><p class="eyebrow">Authenticated on-chain account</p><h1>Portfolio overview</h1><p class="page-description">This view is owned by ${escapeHtml(shortAddress(walletState.address))}. Vault state is read from the configured ${escapeHtml(liveConfig.chain.name)} controller.</p><div class="live-note"><span class="status-dot teal"></span> Live chain reads · ${escapeHtml(state?.controllerAddress || 'controller not configured')} · block ${escapeHtml(state?.blockNumber || 'unknown')}</div></div><div class="button-row">${button('Manage funds', 'open-funds', 'secondary')}${button('Connect robot', 'connect-robot', 'primary')}</div></div><section class="kpi-grid" aria-label="Live portfolio summary"><article class="kpi-card"><div class="kpi-label">Portfolio owner</div><div class="kpi-value mono">${escapeHtml(shortAddress(state?.owner))}</div><div class="kpi-foot"><span>Verified against controller.owner()</span></div></article><article class="kpi-card"><div class="kpi-label">Connected robots</div><div class="kpi-value">${liveRobots.length}</div><div class="kpi-foot"><span>Read from robotIds()</span></div></article><article class="kpi-card"><div class="kpi-label">Global entries</div><div class="kpi-value">${state?.globalPaused ? 'Paused' : 'Open'}</div><div class="kpi-foot"><span>Owner-controlled contract state</span></div></article><article class="kpi-card"><div class="kpi-label">Policy circuit</div><div class="kpi-value">#${escapeHtml(state?.policyCircuitId || '—')}</div><div class="kpi-foot"><span>Live processor only where deployed</span></div></article></section><section class="panel"><div class="panel-header"><div><h2>Connected robot vaults</h2><p class="panel-subtitle">Balances and permissions are not inferred from demo data.</p></div><span class="tag positive">Live read</span></div><table class="order-table"><thead><tr><th>Robot</th><th>Vault</th><th>Executor</th><th>State</th><th>Limit</th></tr></thead><tbody>${liveRobots.length ? liveRobots.map(robot => `<tr><td><strong>${escapeHtml(liveRobotName(robot.robotId))}</strong><br><span class="mono">${escapeHtml(robot.robotId.slice(0, 10))}…</span></td><td class="mono">${escapeHtml(shortAddress(robot.vault))}</td><td class="mono">${escapeHtml(shortAddress(robot.executor))}</td><td>${robot.paused ? 'Paused' : robot.exitOnly ? 'Exit-only' : 'Open'}</td><td class="mono">${escapeHtml(robot.maxTradeAmount)}</td></tr>`).join('') : '<tr><td colspan="5">No vaults exist yet. Connect a wallet and create the first vault.</td></tr>'}</tbody></table></section>`);
}

function renderLiveRobots() {
  const liveRobots = livePortfolio?.state?.robots || [];
  const cards = robots.map(robotCard).join('');
  return shell('robots', `<div class="page-header"><div><p class="eyebrow">User-owned vault registry</p><h1>Robot accounts</h1><p class="page-description">Each vault is a separate on-chain account. Robot credentials and executor addresses must be configured independently.</p><div class="live-note"><span class="status-dot teal"></span> Live controller state · ${liveRobots.length} vault${liveRobots.length === 1 ? '' : 's'}</div></div><div class="button-row">${button('Create robot vault', 'connect-robot', 'primary')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Vaults</div><div class="kpi-value">${liveRobots.length}</div><div class="kpi-foot"><span>Controller registry</span></div></article><article class="kpi-card"><div class="kpi-label">Open entries</div><div class="kpi-value">${liveRobots.filter(robot => !robot.paused && !robot.exitOnly).length}</div><div class="kpi-foot"><span>Paused and exit-only shown separately</span></div></article><article class="kpi-card"><div class="kpi-label">Policy circuit</div><div class="kpi-value">#${escapeHtml(livePortfolio?.state?.policyCircuitId || '—')}</div><div class="kpi-foot"><span>Configured controller value</span></div></article><article class="kpi-card"><div class="kpi-label">Executor scope</div><div class="kpi-value">One / vault</div><div class="kpi-foot"><span>Never shared by default</span></div></article></section><section class="robot-grid">${cards || '<p class="empty-state">No on-chain robot vaults yet.</p>'}</section>`);
}

function renderLiveRobot() {
  const robot = robots.find(candidate => candidate.id === selectedRobotId) || robots[0];
  if (!robot) return shell('robot', '<p class="empty-state">Create a robot vault first.</p>');
  const state = livePortfolio.state.robots.find(candidate => candidate.robotId === robot.id);
  return shell('robot', `<div class="page-header"><div><button class="text-button" data-route="robots"><span class="icon" style="display:inline-flex;vertical-align:middle;transform:rotate(90deg)">${icon('chevron')}</span> Back to robots</button><div class="detail-hero" style="margin-top:18px">${robotAvatar(robot)}<div><h1>${escapeHtml(robot.name)}</h1><p>Registered on-chain vault · ${escapeHtml(shortAddress(state?.vault))}</p></div><span class="robot-status ${state?.paused ? 'paused' : 'active'}"><span class="status-dot ${state?.paused ? '' : 'teal'}"></span>${state?.paused ? 'Paused' : state?.exitOnly ? 'Exit-only' : 'Entries enabled'}</span></div></div><div class="button-row">${button(state?.paused ? 'Resume entries' : 'Pause entries', 'pause-robot', 'secondary', 'small')}${button('Manage funds', 'open-funds', 'primary', 'small')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Vault address</div><div class="kpi-value mono">${escapeHtml(shortAddress(state?.vault))}</div><div class="kpi-foot"><span>Read from controller.vaultOf</span></div></article><article class="kpi-card"><div class="kpi-label">Executor</div><div class="kpi-value mono">${escapeHtml(shortAddress(state?.executor))}</div><div class="kpi-foot"><span>Configured caller; not a heartbeat</span></div></article><article class="kpi-card"><div class="kpi-label">Max trade amount</div><div class="kpi-value mono">${escapeHtml(state?.maxTradeAmount || '0')}</div><div class="kpi-foot"><span>Contract units, token-specific</span></div></article><article class="kpi-card"><div class="kpi-label">Breaker state</div><div class="kpi-value mono">${escapeHtml(state?.policyState || '0x00')}</div><div class="kpi-foot"><span>Latest committed policy state</span></div></article></section><section class="panel"><div class="panel-header"><div><h2>Live permissions</h2><p class="panel-subtitle">API access and on-chain execution authority can be removed independently.</p></div><span class="tag positive">Owner controlled</span></div><div class="metric-stack"><div class="mini-stat"><span>Conflicting robot</span><strong class="mono">${escapeHtml(state?.conflictingRobot || 'None')}</strong></div><div class="mini-stat"><span>Entry policy</span><strong>${state?.paused ? 'Paused' : state?.exitOnly ? 'Exit-only' : 'Open'}</strong></div><div class="mini-stat"><span>Owner</span><strong class="mono">${escapeHtml(shortAddress(state?.user))}</strong></div></div><div class="button-row" style="margin-top:18px"><button class="button secondary" data-action="rotate-live-credential" data-robot="${escapeHtml(robot.id)}">Rotate API credential</button><button class="button danger" data-action="revoke-live-credential" data-robot="${escapeHtml(robot.id)}">Revoke API credential</button><button class="button danger" data-action="revoke-live-executor" data-robot="${escapeHtml(robot.id)}">Revoke executor</button></div></section>`);
}

function renderLiveFunds() {
  const liveRobots = livePortfolio?.state?.robots || [];
  return shell('funds', `<div class="page-header"><div><p class="eyebrow">Wallet-authorized capital movement</p><h1>Funds</h1><p class="page-description">Deposits and withdrawals target the selected on-chain vault. Every transaction opens in your wallet and remains pending until its receipt is read.</p><div class="live-note"><span class="status-dot teal"></span> Live transaction preparation · server broadcast disabled</div></div><div class="button-row">${button('Deposit token', 'deposit-funds', 'secondary')}${button('Withdraw token', 'withdraw-funds', 'primary')}</div></div><section class="funds-layout"><article class="reserve-card"><div><p class="eyebrow">Connected owner</p><div class="kpi-value mono">${escapeHtml(shortAddress(walletState.address))}</div><p>OctoGate never receives or stores this wallet's private key. Token balances are read from chain state after a controller is configured.</p></div><div class="button-row">${button('Create robot vault', 'connect-robot', 'primary', 'small')}</div></article><article class="panel"><div class="panel-header"><div><h2>Vault destinations</h2><p class="panel-subtitle">Choose a robot before preparing a deposit or withdrawal.</p></div><span class="tag positive">Owner-authorized</span></div><div class="allocation-list">${liveRobots.length ? liveRobots.map((robot, index) => `<div class="allocation-row"><div>${robotAvatar(robots[index] || { initials: 'R', className: '' })}<div><label>${escapeHtml(robots[index]?.name || `Robot ${index + 1}`)}</label><small class="mono">${escapeHtml(robot.vault)}</small></div></div><strong>${robot.paused ? 'Paused' : 'Open'}</strong><div class="allocation-bar"><span style="width:${robot.paused ? '28' : '100'}%"></span></div></div>`).join('') : '<p class="empty-state">No vaults are configured yet.</p>'}</div></article></section><section class="panel"><div class="panel-header"><div><h2>Transaction safety</h2><p class="panel-subtitle">The UI shows submitted, pending, confirmed, failed, and rejected outcomes separately.</p></div></div><p class="empty-state">No browser transaction has been submitted in this session. Use a deposit or withdrawal action only after reviewing the target, token, amount, and wallet prompt.</p></section>`);
}

function liveRobotName(robotId) {
  return robots.find(robot => robot.id.toLowerCase() === String(robotId || '').toLowerCase())?.name || shortAddress(robotId);
}

function renderLivePolicyEvidence(liveRobots) {
  const emptyConflict = /^0x0{64}$/i;
  const target = liveRobots.find(robot => robot.conflictingRobot && !emptyConflict.test(robot.conflictingRobot));
  const source = target ? liveRobots.find(robot => robot.robotId.toLowerCase() === target.conflictingRobot.toLowerCase()) : null;
  const targetName = target ? liveRobotName(target.robotId) : 'No target configured';
  const sourceName = source ? liveRobotName(source.robotId) : target ? shortAddress(target.conflictingRobot) : 'No source configured';
  const expected = !target ? 'No cross-robot condition configured' : source?.active ? `${targetName} should be denied on its next entry` : `${targetName} is eligible for its next entry`;
  const genuineTapeOut = Number(liveConfig?.chain?.id) === 196;
  const processor = liveConfig?.policy?.processor || 'Not configured';
  return `<section class="panel policy-evidence"><div class="panel-header"><div><p class="eyebrow">Strategy coordination</p><h2>${target ? `${escapeHtml(targetName)} only enters while ${escapeHtml(sourceName)} is inactive` : 'Coordinate how strategies operate'}</h2><p class="panel-subtitle">A simple customer condition is translated into the configured circuit input and repeated by an independent contract check.</p></div><span class="tag ${genuineTapeOut ? 'positive' : 'neutral'}">${genuineTapeOut ? 'Genuine TapeOut path' : 'Synthetic testnet policy'}</span></div><div class="control-summary"><div><span>Current condition</span><strong>${escapeHtml(expected)}</strong></div><div><span>Circuit</span><strong>Breaker #${escapeHtml(livePortfolio?.state?.policyCircuitId || liveConfig?.policy?.circuitId || '—')}</strong></div></div><details class="evidence-details"><summary>Technical evidence and decision boundaries</summary><div class="metric-stack"><div class="mini-stat"><span>Processor</span><strong class="mono">${escapeHtml(processor)}</strong></div><div class="mini-stat"><span>State source</span><strong>Controller block ${escapeHtml(livePortfolio?.state?.blockNumber || 'unknown')}</strong></div><div class="mini-stat"><span>Preflight rejection</span><strong>No transaction and no circuit evaluation</strong></div><div class="mini-stat"><span>Circuit denial</span><strong>Requires a reverted transaction trace for proof</strong></div><div class="mini-stat"><span>Independent contract rejection</span><strong>Contract revert remains authoritative if TapeOut is permissive</strong></div><div class="mini-stat"><span>Successful execution</span><strong>A confirmed swap proves the circuit path returned allow before the router call</strong></div></div><p class="field-help">A configured condition is not itself an evaluation result. Confirmed receipts and reverted traces are shown in Activity when they exist.</p></details></section>`;
}

function renderLiveControls() {
  const liveRobots = livePortfolio?.state?.robots || [];
  const robotOptions = liveRobots.map((robot, index) => `<option value="${escapeHtml(robot.robotId)}">${escapeHtml(robots[index]?.name || `Robot ${index + 1}`)}</option>`).join('');
  const assetOptions = (liveConfig?.assets || []).map(asset => `<option value="${asset.address}">${asset.symbol}</option>`).join('');
  return shell('controls', `<div class="page-header"><div><p class="eyebrow">Sophisticated control. Simple experience.</p><h1>Controls</h1><p class="page-description">Coordinate your strategies and set each account's operating boundaries. Every change is prepared for owner review in the wallet.</p><div class="live-note"><span class="status-dot teal"></span> Live transaction preparation · review each wallet prompt</div></div><div class="button-row">${button(livePortfolio?.state?.globalPaused ? 'Resume portfolio entries' : 'Pause portfolio entries', 'emergency-pause', livePortfolio?.state?.globalPaused ? 'secondary' : 'danger')}</div></div>${renderLivePolicyEvidence(liveRobots)}<div class="section-heading"><h2>Individual robot controls</h2><span class="panel-subtitle">Owner-signed and enforced per vault</span></div><section class="control-grid">${liveRobots.map((robot, index) => `<div class="control-column"><p class="eyebrow">${escapeHtml(robots[index]?.name || `Robot ${index + 1}`)}</p><article class="policy-card"><div class="policy-card-header"><div><h3>Entry boundary</h3><p>Pause or resume entries while preserving owner withdrawals and risk-reducing exit paths.</p></div><span class="tag positive">On-chain</span></div><form class="live-limit-form" data-robot-id="${escapeHtml(robot.robotId)}"><label>Max trade amount<input name="maxTradeAmount" inputmode="numeric" value="${escapeHtml(robot.maxTradeAmount)}"></label><label class="check-row"><input name="paused" type="checkbox" ${robot.paused ? 'checked' : ''}> Pause new entries</label><label class="check-row"><input name="exitOnly" type="checkbox" ${robot.exitOnly ? 'checked' : ''}> Exit-only mode</label><button class="button small secondary" type="submit">Prepare wallet update</button></form></article></div>`).join('') || '<p class="empty-state">Create a vault before setting on-chain controls.</p>'}</section><section class="control-grid"><div class="control-column"><p class="eyebrow">Cross-robot</p><article class="policy-card"><div class="policy-card-header"><div><h3>Strategy condition</h3><p>Choose which strategy must be inactive before the target can enter.</p></div><span class="tag positive">On-chain</span></div><form class="live-conflict-form"><label>Target robot<select name="robotId">${robotOptions}</select></label><label>Must wait for<select name="conflictingRobot"><option value="">No dependency</option>${robotOptions}</select></label><button class="button small secondary" type="submit">Prepare condition update</button></form></article></div><div class="control-column"><p class="eyebrow">Vault permissions</p><article class="policy-card"><div class="policy-card-header"><div><h3>Allowed token</h3><p>Only configured assets can be enabled for this vault's swap path.</p></div><span class="tag positive">On-chain</span></div><form class="live-permission-form"><label>Robot<select name="robotId">${robotOptions}</select></label><label>Token<select name="token">${assetOptions}</select></label><label class="check-row"><input name="permitted" type="checkbox" checked> Permit token</label><button class="button small secondary" type="submit">Prepare token update</button></form></article></div></section>`);
}
function renderLiveUnavailable() {
  const configured = liveConfig?.addresses?.factory || liveConfig?.addresses?.controller;
  const noPortfolioForWallet = portfolioNeedsCreation();
  const canCreate = Boolean(liveConfig?.addresses?.factory) && noPortfolioForWallet;
  const action = canCreate ? button('Create portfolio', 'connect-robot', 'primary') : button('Disconnect wallet', 'disconnect-wallet', 'secondary');
  const title = canCreate ? 'Create your portfolio' : 'Configuration required';
  const body = canCreate ? 'No portfolio owned by this wallet was found. Create a controller through the factory, then register your robot accounts inside your own portfolio. A configured controller belonging to another wallet is never used as a fallback.' : configured ? 'The live portfolio could not be loaded for this wallet. OctoGate will not show another owner’s controller or offer synthetic data. Try again after the configured network is available.' : 'Set OCTOGATE_FACTORY_ADDRESS or OCTOGATE_CONTROLLER_ADDRESS, then reconnect. No wallet transaction or demo fallback has occurred.';
  return shell(currentRoute, `<div class="page-header"><div><p class="eyebrow">Wallet session active</p><h1>Live portfolio unavailable</h1><p class="page-description">The connected wallet is authenticated, but no controller owned by this wallet was found on ${escapeHtml(liveConfig?.chain?.name || 'the configured X Layer network')}.</p><div class="simulation-note"><span class="status-dot"></span> Demo data is intentionally hidden while a wallet session is active</div></div><div class="button-row">${action}</div></div><section class="panel"><div class="panel-header"><div><h2>${title}</h2><p class="panel-subtitle">Live reads use this wallet’s factory mapping or an owner-verified controller.</p></div><span class="tag neutral">No transaction sent</span></div><p class="empty-state">${body}</p></section>`);
}
function renderFundsLiveLegacy() {
  const available = dashboardSnapshot?.account?.availableUsd || 0;
  return shell('funds', `<div class="page-header"><div><p class="eyebrow">Capital movement</p><h1>Funds</h1><p class="page-description">Review the source, destination, and consequence of a capital movement. Wallet actions are not connected in this demo.</p><div class="simulation-note"><span class="status-dot"></span> Preview only · no wallet request or balance change</div></div><div class="button-row">${button('Preview deposit', 'deposit-funds', 'secondary')}${button('Preview withdrawal', 'withdraw-funds', 'primary')}</div></div><section class="funds-layout"><article class="reserve-card"><div><p class="eyebrow">Available demo reserve</p><div class="kpi-value">${usd(available)}</div><p>Shown from the local API snapshot. This is not a wallet balance and cannot be withdrawn from this screen.</p></div><div class="button-row">${button('Preview allocation', 'allocate-funds', 'primary', 'small')}${button('Preview transfer', 'transfer-funds', 'ghost', 'small')}</div></article><article class="panel"><div class="panel-header"><div><h2>Allocation map</h2><p class="panel-subtitle">Independent demo account snapshots</p></div><span class="tag neutral">No on-chain balances</span></div><div class="allocation-list">${robots.map(robot => `<div class="allocation-row"><div>${robotAvatar(robot)}<div><label>${robot.name}</label><small>${robot.active ? 'Operating' : 'Paused'} · ${robot.equity} demo equity</small></div></div><strong>${robot.equity}</strong><div class="allocation-bar"><span style="width:100%"></span></div></div>`).join('')}</div></article></section><div class="section-heading"><h2>Capital events</h2></div><section class="panel"><p class="empty-state">No deposit, allocation, transfer, or withdrawal has been broadcast. The preview modal explains what a future wallet confirmation must contain.</p></section>`);
}

function renderDisconnected(page) {
  const copy = {
    portfolio: ['Portfolio', 'Connect a wallet to discover your portfolio.', 'Your balances, robot accounts, and recorded performance will appear here after authentication.'],
    robots: ['Robot accounts', 'No robot accounts yet.', 'Connect a wallet to create your portfolio, then register each robot with its own executor scope.'],
    robot: ['Robot details', 'Select a robot after connecting your portfolio.', 'Robot performance, permissions, activity, and recovery controls are kept inside the connected account.'],
    controls: ['Controls', 'Your financial rules will live here.', 'Connect a wallet to define portfolio, robot, and cross-robot controls.'],
    funds: ['Funds', 'No funds connected.', 'Connect a wallet to review balances, allocate capital, protect reserves, and confirm withdrawals.'],
    activity: ['Activity', 'No activity to show.', 'Orders, policy decisions, and capital movements will appear after a wallet-owned portfolio is connected.']
  }[page] || ['Portfolio', 'Connect a wallet to get started.', 'OctoGate does not create a sample account in the main app.'];
  return shell(page, `<div class="page-header"><div><p class="eyebrow">Personal workspace</p><h1>${copy[0]}</h1><p class="page-description">${copy[2]}</p></div></div><section class="empty-state-panel"><div class="empty-icon"><span class="icon">${icon(page === 'funds' ? 'wallet' : page === 'controls' ? 'sliders' : page === 'robots' || page === 'robot' ? 'bot' : page === 'activity' ? 'activity' : 'grid')}</span></div><h2>${copy[1]}</h2><p>Use your wallet to authenticate on ${escapeHtml(liveConfig?.chain?.name || 'X Layer')}. If you want to explore the interface first, open the clearly separated sandbox.</p><div class="empty-state-actions">${button('Connect wallet', 'connect-wallet', 'primary')}${button('Open sandbox', 'open-sandbox', 'ghost')}</div></section>`);
}

function renderEquityHistory() {
  const snapshots = dashboardSnapshot?.sandbox?.equitySnapshots || [];
  if (snapshots.length < 2) return `<article class="panel"><div class="panel-header"><div><h2>Equity history</h2><p class="panel-subtitle">Recorded after sandbox balance changes</p></div><span class="tag neutral">Waiting for history</span></div><p class="empty-state compact">Make at least two capital or order changes to see recorded equity history.</p></article>`;
  const values = snapshots.map(snapshot => Number(snapshot.equityUsd));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 700},${190 - ((value - min) / span) * 150}`).join(' ');
  const latest = values[values.length - 1];
  return `<article class="panel"><div class="panel-header"><div><h2>Equity history</h2><p class="panel-subtitle">Recorded sandbox snapshots · ${snapshots.length} points</p></div><strong class="history-value">${usd(latest)}</strong></div><div class="chart-wrap"><svg viewBox="0 0 700 230" role="img" aria-label="Recorded sandbox equity history"><line class="chart-grid-line" x1="0" x2="700" y1="40" y2="40"></line><line class="chart-grid-line" x1="0" x2="700" y1="115" y2="115"></line><line class="chart-grid-line" x1="0" x2="700" y1="190" y2="190"></line><polyline class="chart-line" points="${points}"></polyline><circle class="chart-point" cx="700" cy="${190 - ((latest - min) / span) * 150}" r="5"></circle></svg><div class="chart-legend"><span class="legend-line"></span><span>Recorded virtual equity</span><span class="legend-value">${usd(latest)}</span></div></div></article>`;
}

function renderSandboxActivity() {
  const activities = dashboardSnapshot?.sandbox?.activities || [];
  if (!activities.length) return '<p class="empty-state compact">No sandbox activity yet. Register a robot, move virtual capital, or submit an order.</p>';
  return `<div class="activity-list">${activities.slice(0, 6).map(activity => `<div class="activity-row"><div><strong>${escapeHtml(activity.detail)}</strong><span>${activity.robotId ? escapeHtml(robotName(activity.robotId)) : 'Sandbox reserve'} · ${new Date(activity.createdAt).toLocaleString()}</span></div><span class="tag ${activity.status === 'confirmed' ? 'positive' : 'warning'}">${activity.status}</span></div>`).join('')}</div>`;
}

function renderPortfolioLive() {
  const account = dashboardSnapshot?.account || { equityUsd: 0, availableUsd: 0, pnlUsd: 0, robotCount: robots.length };
  const sandbox = dashboardSnapshot?.sandbox || { reserveUsd: 0, activities: [], equitySnapshots: [] };
  const allocated = robots.reduce((sum, robot) => sum + Number(String(robot.equity).replace(/[$,]/g, '') || 0), 0);
  const orders = dashboardSnapshot?.orders || [];
  return shell('portfolio', `<div class="page-header"><div><p class="eyebrow">Sandbox portfolio</p><h1>Portfolio overview</h1><p class="page-description">Manage isolated virtual robot accounts, capital, policies, and simulated orders from one persisted workspace.</p></div><div class="button-row">${button('Add virtual capital', 'deposit-funds', 'secondary')}${button('Register robot', 'register-sandbox-robot', 'primary')}</div></div><section class="kpi-grid" aria-label="Sandbox portfolio summary"><article class="kpi-card"><div class="kpi-label">Total virtual equity</div><div class="kpi-value">${usd(account.equityUsd)}</div><div class="kpi-foot"><span>${account.robotCount} robot accounts</span></div></article><article class="kpi-card"><div class="kpi-label">Allocated to robots</div><div class="kpi-value">${usd(allocated)}</div><div class="kpi-foot"><span>Independent balances</span></div></article><article class="kpi-card"><div class="kpi-label">Sandbox reserve</div><div class="kpi-value">${usd(sandbox.reserveUsd)}</div><div class="kpi-foot"><span>Available to allocate</span></div></article><article class="kpi-card"><div class="kpi-label">Orders recorded</div><div class="kpi-value">${orders.length}</div><div class="kpi-foot"><span>Confirmed and rejected</span></div></article></section><section class="dashboard-grid">${renderEquityHistory()}<article class="panel"><div class="panel-header"><div><h2>Next action</h2><p class="panel-subtitle">Use the sandbox as a complete workflow.</p></div><span class="tag positive">Ready</span></div><div class="button-stack"><button class="button secondary" data-action="register-sandbox-robot">Register a sample robot</button><button class="button secondary" data-action="allocate-funds">Allocate virtual capital</button><button class="button secondary" data-action="submit-sandbox-order">Submit a simulated order</button><button class="button secondary" data-route="controls">Configure permissions</button></div></article></section><div class="section-heading"><h2>Robot accounts</h2><button class="text-button" data-route="robots">View all robots <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="robot-grid">${robots.map(robotCard).join('')}</section><div class="section-heading"><h2>Recent sandbox activity</h2><button class="text-button" data-route="activity">Open activity <span class="icon" style="display:inline-flex;vertical-align:middle">${icon('arrow')}</span></button></div><section class="panel">${renderSandboxActivity()}</section>`);
}

function renderRobotsLive() {
  const activeCount = robots.filter(robot => robot.active ?? robot.status === 'Active').length;
  const equity = robots.reduce((sum, robot) => sum + Number(String(robot.equity).replace(/[$,]/g, '') || 0), 0);
  return shell('robots', `<div class="page-header"><div><p class="eyebrow">Independent virtual accounts</p><h1>Robot accounts</h1><p class="page-description">Register a robot, allocate its balance, and keep its permissions separate from every other account.</p></div><div class="button-row">${button('Register robot', 'register-sandbox-robot', 'primary')}${button('Allocate capital', 'allocate-funds', 'secondary')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Robot accounts</div><div class="kpi-value">${robots.length}</div><div class="kpi-foot"><span>${activeCount} with entries enabled · ${robots.length - activeCount} paused</span></div></article><article class="kpi-card"><div class="kpi-label">Allocated equity</div><div class="kpi-value">${usd(equity)}</div><div class="kpi-foot"><span>Per-account balances</span></div></article><article class="kpi-card"><div class="kpi-label">Entries enabled</div><div class="kpi-value">${activeCount} / ${robots.length}</div><div class="kpi-foot"><span>This is not process connectivity</span></div></article><article class="kpi-card"><div class="kpi-label">Scoped credentials</div><div class="kpi-value">${robots.length}</div><div class="kpi-foot"><span>One per robot</span></div></article></section><div class="section-heading"><h2>All robots</h2><span class="panel-subtitle">Balance, status, and restriction stay visible</span></div><section class="robot-grid">${robots.map(robotCard).join('')}</section>`);
}

function renderFundsLive() {
  const sandbox = dashboardSnapshot?.sandbox || { reserveUsd: 0 };
  return shell('funds', `<div class="page-header"><div><p class="eyebrow">Virtual capital movement</p><h1>Funds</h1><p class="page-description">Add to the sandbox reserve, allocate to one robot, or return virtual capital from a robot balance.</p></div><div class="button-row">${button('Add virtual capital', 'deposit-funds', 'secondary')}${button('Withdraw capital', 'withdraw-funds', 'primary')}</div></div><section class="funds-layout"><article class="reserve-card"><div><p class="eyebrow">Sandbox reserve</p><div class="kpi-value">${usd(sandbox.reserveUsd)}</div><p>Virtual USD available for new robot allocations. This ledger never touches a wallet.</p></div><div class="button-row">${button('Allocate to robot', 'allocate-funds', 'primary', 'small')}${button('Register robot', 'register-sandbox-robot', 'ghost', 'small')}</div></article><article class="panel"><div class="panel-header"><div><h2>Allocation map</h2><p class="panel-subtitle">Independent robot balances</p></div><span class="tag positive">Persisted</span></div><div class="allocation-list">${robots.map(robot => `<div class="allocation-row"><div>${robotAvatar(robot)}<div><label>${escapeHtml(robot.name)}</label><small>${robot.active ? 'Entries enabled' : 'Paused'} · ${robot.equity}</small></div></div><strong>${robot.equity}</strong><div class="allocation-bar"><span style="width:${Math.min(100, Math.max(0, Number(String(robot.equity).replace(/[$,]/g, '') || 0)))}%"></span></div></div>`).join('')}</div></article></section><div class="section-heading"><h2>Recent capital activity</h2></div><section class="panel">${renderSandboxActivity()}</section>`);
}

function renderActivity() {
  const orders = dashboardSnapshot?.orders || [];
  const activities = dashboardSnapshot?.sandbox?.activities || [];
  const rows = activities.length ? activities.map(activity => `<tr><td>${new Date(activity.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td><span class="tag ${activity.type === 'order' ? 'neutral' : 'positive'}">${activity.type}</span></td><td>${activity.robotId ? robotIdentityInline(activity.robotId) : '<strong>Available funds</strong>'}</td><td>${escapeHtml(activity.detail)}</td><td><span class="pill-status ${activity.status === 'confirmed' ? 'change-positive' : 'change-negative'}">${activity.status}</span></td><td class="mono">${escapeHtml(activity.id)}</td></tr>`).join('') : '<tr><td colspan="6">No sandbox activity yet.</td></tr>';
  return shell('activity', `<div class="page-header"><div><p class="eyebrow">Sandbox audit trail</p><h1>Activity</h1><p class="page-description">Capital movements, simulated orders, and policy outcomes recorded by the local sandbox.</p></div></div><section class="panel"><table class="order-table"><thead><tr><th>Time</th><th>Type</th><th>Robot / scope</th><th>What happened</th><th>Status</th><th>Reference</th></tr></thead><tbody>${rows}</tbody></table></section><div class="section-heading"><h2>Orders</h2></div><section class="panel"><table class="order-table"><thead><tr><th>Order</th><th>Robot</th><th>Asset</th><th>Amount</th><th>Decision</th><th>Status</th></tr></thead><tbody>${liveOrderRows(orders)}</tbody></table></section>`);
}

function renderLiveActivity() {
  const orders = dashboardSnapshot?.orders || [];
  if (liveActivityError) {
    return shell('activity', `<div class="page-header"><div><p class="eyebrow">Portfolio activity</p><h1>Activity</h1><p class="page-description">Review independent robot requests and their reconciled transaction state.</p></div><div class="button-row"><button class="button primary" data-action="retry-live-portfolio">Retry activity</button></div></div><section class="empty-state-panel"><div class="empty-icon"><span class="icon">${icon('activity')}</span></div><h2>Activity is temporarily unavailable</h2><p>${escapeHtml(liveActivityError.message || 'OctoGate could not load the owner-scoped activity record.')}</p></section>`);
  }
  const rows = orders.length ? orders.map(order => {
    const robot = robots.find(candidate => candidate.id.toLowerCase() === String(order.robotId).toLowerCase());
    const statusClass = order.status === 'confirmed' ? 'change-positive' : order.status === 'failed' ? 'change-negative' : '';
    const reference = order.transactionHash ? `${order.transactionHash.slice(0, 10)}…${order.transactionHash.slice(-6)}` : order.id;
    const explorerReference = order.transactionHash && liveConfig?.chain?.explorerUrl ? `<a class="text-button mono" href="${escapeHtml(liveConfig.chain.explorerUrl)}/tx/${escapeHtml(order.transactionHash)}" target="_blank" rel="noreferrer">${escapeHtml(reference)}</a>` : `<span class="mono">${escapeHtml(reference)}</span>`;
    const mainnetTapeOut = Number(liveConfig?.chain?.id) === 196 && String(livePortfolio?.state?.policyCircuitId) === '17';
    const evidence = order.status === 'confirmed'
      ? mainnetTapeOut ? `Breaker #17 allowed · receipt block ${order.receipt?.blockNumber || 'recorded'}` : 'Configured testnet policy passed · not genuine TapeOut mainnet'
      : order.status === 'failed' ? 'On-chain failure · inspect the transaction trace for the exact rejection source'
      : order.status === 'prepared' ? 'Preflight accepted · circuit not evaluated yet'
      : order.status === 'submitted' || order.status === 'pending' ? 'Submitted · final authorization result pending'
      : 'Outcome unknown · do not infer authorization';
    return `<tr><td>${new Date(order.createdAt).toLocaleString()}</td><td>${robot ? robotIdentityInline(robot.id) : '<strong>Robot</strong>'}</td><td>${escapeHtml(order.transaction?.action || 'Swap request')}</td><td><span class="pill-status ${statusClass}">${escapeHtml(order.status)}</span></td><td>${escapeHtml(evidence)}</td><td>${explorerReference}</td></tr>`;
  }).join('') : '<tr><td colspan="6">No robot orders have been prepared for this portfolio yet.</td></tr>';
  return shell('activity', `<div class="page-header"><div><p class="eyebrow">Portfolio activity</p><h1>Activity</h1><p class="page-description">Owner-scoped robot requests, submitted transactions, reconciled outcomes and the evidence available for each authorization stage.</p><div class="live-note"><span class="status-dot teal"></span> Live records for ${escapeHtml(shortAddress(walletState.address))}</div></div></div><section class="panel"><div class="panel-header"><div><h2>Robot order history</h2><p class="panel-subtitle">Prepared requests remain distinct from circuit evaluation and confirmed execution.</p></div><span class="tag positive">Owner scoped</span></div><table class="order-table"><thead><tr><th>Time</th><th>Robot</th><th>Action</th><th>State</th><th>Authorization evidence</th><th>Reference</th></tr></thead><tbody>${rows}</tbody></table></section>`);
}

function renderRobot() {
  const robot = robots.find(candidate => candidate.id === selectedRobotId) || robots[0];
  if (!robot) return shell('robot', '<p class="empty-state compact">Register a robot to get started.</p>');
  const active = robot.active ?? robot.status === 'Active';
  const orderRows = (dashboardSnapshot?.orders || []).filter(order => order.robotId === `robot_${robot.id}`).slice(0, 5);
  return shell('robot', `<div class="page-header"><div><button class="text-button" data-route="robots"><span class="icon" style="display:inline-flex;vertical-align:middle;transform:rotate(90deg)">${icon('chevron')}</span> Back to robots</button><div class="detail-hero" style="margin-top:18px">${robotAvatar(robot)}<div><h1>${escapeHtml(robot.name)}</h1><p>${escapeHtml(robot.method)}</p></div><span class="robot-status ${active ? 'active' : 'paused'}"><span class="status-dot ${active ? 'teal' : ''}"></span>${active ? 'Entries enabled' : 'Paused'}</span></div></div><div class="button-row">${button('Submit order', 'submit-sandbox-order', 'secondary', 'small')}${button('Move funds', 'open-funds', 'primary', 'small')}</div></div><section class="kpi-grid"><article class="kpi-card"><div class="kpi-label">Current equity</div><div class="kpi-value">${escapeHtml(robot.equity)}</div><div class="kpi-foot"><span class="${robot.pnl.startsWith('-') ? 'change-negative' : 'change-positive'}">${escapeHtml(robot.pnl)}</span><span>Net change</span></div></article><article class="kpi-card"><div class="kpi-label">Available balance</div><div class="kpi-value">${escapeHtml(robot.equity)}</div><div class="kpi-foot"><span>Ready for a simulated order</span></div></article><article class="kpi-card"><div class="kpi-label">Trade limit</div><div class="kpi-value">${robot.controls?.maxTradeUsd ? usd(robot.controls.maxTradeUsd) : 'Open'}</div><div class="kpi-foot"><span>Robot-specific boundary</span></div></article><article class="kpi-card"><div class="kpi-label">Entry permission</div><div class="kpi-value">${robot.controls?.exitOnly ? 'Exit-only' : active ? 'Allowed' : 'Paused'}</div><div class="kpi-foot"><span>Risk-reducing exits remain available</span></div></article></section><section class="detail-layout" style="margin-top:14px"><article class="panel"><div class="panel-header"><div><h2>Permissions</h2><p class="panel-subtitle">Settings for ${escapeHtml(robot.name)} only</p></div><button class="button secondary small" data-action="edit-robot-controls" data-robot="robot_${escapeHtml(robot.id)}">Edit</button></div><div class="metric-stack"><div class="mini-stat"><span>Allowed assets</span><strong>${escapeHtml(robot.controls?.allowedAssets?.join(', ') || 'None')}</strong></div><div class="mini-stat"><span>Exit mode</span><strong>${robot.controls?.exitOnly ? 'Exit-only' : 'Normal entries'}</strong></div><div class="mini-stat"><span>Credential</span><strong class="mono">${escapeHtml(robot.credentialId || 'Scoped')}</strong></div></div></article><article class="panel"><div class="panel-header"><div><h2>Recent orders</h2><p class="panel-subtitle">Recorded for this robot</p></div></div>${orderRows.length ? `<div class="activity-list">${orderRows.map(order => `<div class="activity-row"><div><strong>${escapeHtml(order.side)} ${escapeHtml(order.asset)}</strong><span>${usd(order.quoteAmount ?? order.quantity)} · ${escapeHtml(order.id)}</span></div><span class="tag ${order.status === 'confirmed' ? 'positive' : 'warning'}">${order.status}</span></div>`).join('')}</div>` : '<p class="empty-state compact">No orders recorded for this robot.</p>'}</article></section>`);
}

function renderRoute() {
  document.body.classList.toggle('public-route', currentRoute === 'landing');
  const disconnected = !hasWalletSession() && !isSandboxMode() && currentRoute !== 'landing' && currentRoute !== 'developers';
  const walletUnavailable = hasWalletSession() && !isLiveMode() && currentRoute !== 'landing' && currentRoute !== 'developers';
  const views = {
    landing: renderLanding,
    portfolio: walletState.networkMismatch ? renderNetworkMismatch : disconnected ? () => renderDisconnected('portfolio') : walletUnavailable ? renderLiveUnavailable : isLiveMode() ? renderLivePortfolio : renderPortfolioLive,
    robots: walletState.networkMismatch ? renderNetworkMismatch : disconnected ? () => renderDisconnected('robots') : walletUnavailable ? renderLiveUnavailable : isLiveMode() ? renderLiveRobots : renderRobotsLive,
    robot: walletState.networkMismatch ? renderNetworkMismatch : disconnected ? () => renderDisconnected('robot') : walletUnavailable ? renderLiveUnavailable : isLiveMode() ? renderLiveRobot : renderRobot,
    controls: walletState.networkMismatch ? renderNetworkMismatch : disconnected ? () => renderDisconnected('controls') : walletUnavailable ? renderLiveUnavailable : isLiveMode() ? renderLiveControls : renderControls,
    funds: walletState.networkMismatch ? renderNetworkMismatch : disconnected ? () => renderDisconnected('funds') : walletUnavailable ? renderLiveUnavailable : isLiveMode() ? renderLiveFunds : renderFundsLive,
    activity: disconnected ? () => renderDisconnected('activity') : isLiveMode() ? renderLiveActivity : renderActivity,
    developers: renderDevelopers,
  };
  document.querySelector('#app-view').innerHTML = views[currentRoute]();
  document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
  updateNav();
  setWalletHeader();
  document.querySelector('#app-view').focus({ preventScroll: true });
}

function renderNetworkMismatch() {
  const expected = liveConfig?.chain?.id || 1952;
  const actual = walletState.providerChainId == null ? 'unknown' : `chain ${walletState.providerChainId}`;
  return shell(currentRoute, `<div class="page-header"><div><p class="eyebrow">Wallet session paused</p><h1>Switch to ${escapeHtml(liveConfig?.chain?.name || 'X Layer testnet')}</h1><p class="page-description">OctoGate has paused wallet-owned reads and actions because the selected wallet network does not match the application network.</p></div><div class="button-row"><button class="button primary" data-action="switch-network">Switch to ${escapeHtml(liveConfig?.chain?.name || 'X Layer testnet')}</button><button class="button secondary" data-action="disconnect-wallet">Disconnect</button></div></div><section class="empty-state-panel"><div class="empty-icon"><span class="icon">${icon('shield')}</span></div><h2>Network mismatch</h2><p>Wallet reports ${escapeHtml(actual)}. OctoGate requires ${escapeHtml(liveConfig?.chain?.name || 'X Layer testnet')} with chain ID ${expected} (0x${expected.toString(16)}). Approve the switch in the selected wallet, then connect again to authenticate.</p></section>`);
}

function updateNav() {
  document.querySelectorAll('[data-route]').forEach(node => node.classList.toggle('active', node.dataset.route === currentRoute || (currentRoute === 'robot' && node.dataset.route === 'robots')));
  document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(node => { if (node.dataset.route === currentRoute || (currentRoute === 'robot' && node.dataset.route === 'robots')) node.setAttribute('aria-current', 'page'); else node.removeAttribute('aria-current'); });
}

function navigate(route) { currentRoute = route; renderRoute(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

function openModal({ title, description = '', body = '', actions = '', kind = null, onOpen } = {}) {
  if (!document.querySelector('#modal-root .modal')) lastFocused = document.activeElement;
  activeModalKind = kind;
  const root = document.querySelector('#modal-root');
  root.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"${description ? ' aria-describedby="modal-description"' : ''}><div class="modal-header"><div><h2 id="modal-title">${title}</h2>${description ? `<p id="modal-description">${description}</p>` : ''}</div><button class="close-button" data-action="close-modal" aria-label="Close dialog"><span class="icon">${icon('close')}</span></button></div>${body}${actions ? `<div class="modal-actions">${actions}</div>` : ''}</section></div>`;
  document.body.classList.add('modal-open');
  root.querySelector('[data-action="close-modal"]').focus();
  root.onclick = modalClick;
  if (onOpen) onOpen(root);
}
function closeModal() { activeModalKind = null; document.querySelector('#modal-root').innerHTML = ''; document.body.classList.remove('modal-open'); if (lastFocused && document.body.contains(lastFocused)) lastFocused.focus(); }
function modalClick(event) { if (event.target.classList.contains('modal-backdrop')) closeModal(); }
async function apiJson(url, options = {}) {
  const response = await apiFetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(payload.error?.message || 'Request failed'); error.code = payload.error?.code; error.status = response.status; throw error; }
  return payload;
}
async function authApi(path, options, details = {}) {
  try {
    const payload = await apiJson(path, options);
    walletDiagnostics.api(path, { ...details, status: 'ok' });
    return payload;
  } catch (error) {
    walletDiagnostics.api(path, { ...details, status: error.status || 'error', error: walletDiagnostics.error(error) });
    throw error;
  }
}
const discoveredWalletProviders = [];
const boundWalletProviders = new WeakSet();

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

function rememberWalletProvider(info, provider, source = 'unidentified') {
  if (!provider || typeof provider.request !== 'function') return;
  walletDiagnostics.rememberProvider(provider, source, info || {});
  const existing = discoveredWalletProviders.find(candidate => candidate.provider === provider && candidate.source === source);
  if (existing) {
    existing.info = { ...existing.info, ...(info || {}) };
    return;
  }
  discoveredWalletProviders.push({ info: info || {}, provider, source });
}

function isOkxProvider(entry) {
  const provider = entry.provider;
  const info = entry.info || {};
  const label = [info.name, info.rdns, provider.name, provider.walletName].filter(Boolean).join(' ');
  return Boolean(provider.isOkxWallet || provider.isOKXWallet || provider.isOKExWallet || /okx|okex/i.test(label));
}

function isMetaMaskProvider(entry) {
  const provider = entry.provider;
  const info = entry.info || {};
  const label = [info.name, info.rdns, provider.name, provider.walletName].filter(Boolean).join(' ');
  return Boolean(provider.isMetaMask || /metamask/i.test(label));
}

function providerBrand(entry) {
  if (isOkxProvider(entry)) return 'okx';
  if (isMetaMaskProvider(entry)) return 'metamask';
  const info = entry.info || {};
  return String(info.rdns || info.name || entry.source || 'evm-wallet').toLowerCase();
}

function providerDisplayName(entry) {
  if (isOkxProvider(entry)) return 'OKX Wallet';
  if (isMetaMaskProvider(entry)) return 'MetaMask';
  const info = entry.info || {};
  return String(info.name || entry.provider.walletName || entry.provider.name || 'EVM wallet');
}

function providerSourceLabel(entry) {
  if (entry.source.startsWith('eip6963:')) return 'EIP-6963 provider';
  if (entry.source === 'window.ethereum') return 'Browser injection';
  if (entry.source.startsWith('window.ethereum.providers')) return 'Browser provider list';
  if (entry.source.startsWith('window.okxwallet')) return 'OKX browser provider';
  return 'Browser wallet provider';
}

function providerSelectionMeta(entry) {
  const info = entry.info || {};
  return {
    source: entry.source,
    kind: entry.source.startsWith('eip6963:') ? 'eip6963' : 'injected',
    rdns: info.rdns || null,
    name: providerDisplayName(entry),
    brand: providerBrand(entry),
  };
}

function clearStoredWalletSession(reason = 'unspecified') {
  recordWalletSessionStorage('clear-request', { reason });
  sessionStorage.removeItem(WALLET_SESSION_KEY);
  sessionStorage.removeItem(WALLET_PROVIDER_KEY);
  recordWalletSessionStorage('cleared', { reason });
}

function readStoredWalletProvider() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(WALLET_PROVIDER_KEY) || 'null');
    return stored && typeof stored === 'object' ? stored : null;
  } catch (_error) {
    return null;
  }
}

function injectedWalletProviders() {
  const candidates = [...discoveredWalletProviders];
  const add = (provider, source, info = {}) => {
    if (provider && typeof provider.request === 'function' && !candidates.some(candidate => candidate.provider === provider && candidate.source === source)) {
      walletDiagnostics.rememberProvider(provider, source, info);
      candidates.push({ info, provider, source });
    }
  };
  add(window.okxwallet, 'window.okxwallet', { name: 'OKX Wallet' });
  add(window.okxwallet?.ethereum, 'window.okxwallet.ethereum', { name: 'OKX Wallet' });
  if (Array.isArray(window.ethereum?.providers)) window.ethereum.providers.forEach((provider, index) => add(provider, `window.ethereum.providers[${index}]`));
  add(window.ethereum, 'window.ethereum');
  return candidates;
}

function walletCandidatesForRestoration() {
  const seenProviders = new WeakSet();
  return injectedWalletProviders().filter(candidate => {
    if (!candidate.provider || seenProviders.has(candidate.provider)) return false;
    seenProviders.add(candidate.provider);
    return true;
  });
}

function walletCandidatesForSelection() {
  const candidates = walletCandidatesForRestoration();
  return candidates.filter(candidate => {
    const brand = providerBrand(candidate);
    if (brand !== 'okx' && brand !== 'metamask') return true;
    const announced = candidates.filter(other => providerBrand(other) === brand && other.source.startsWith('eip6963:'));
    // An unambiguous announcement is the customer-facing choice; keep all interfaces
    // available for exact restoration and diagnostics. Never combine two announcements.
    return announced.length !== 1 || candidate === announced[0];
  });
}

function activeWalletProvider() {
  return walletState.provider && typeof walletState.provider.request === 'function' ? walletState.provider : null;
}

function normalizedProviderHint(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function storedProviderRdns(stored) {
  const explicit = normalizedProviderHint(stored?.rdns);
  if (explicit) return explicit;
  const source = normalizedProviderHint(stored?.source);
  return source.startsWith('eip6963:') ? source.slice('eip6963:'.length) : '';
}

function assessStoredWalletCandidate(stored, candidate, index) {
  const source = candidate.source || 'unknown';
  const kind = source.startsWith('eip6963:') ? 'eip6963' : 'injected';
  const rdns = normalizedProviderHint(candidate.info?.rdns);
  const brand = providerBrand(candidate);
  const storedKind = stored?.kind || (String(stored?.source || '').startsWith('eip6963:') ? 'eip6963' : 'injected');
  const storedRdns = storedProviderRdns(stored);
  let matchMethod = null;
  let rejectionReason = null;

  if (storedKind === 'eip6963') {
    if (kind !== 'eip6963') rejectionReason = 'provider-kind-mismatch';
    else if (storedRdns && rdns !== storedRdns) rejectionReason = 'rdns-mismatch';
    else if (!storedRdns && source !== stored.source) rejectionReason = 'source-mismatch';
    else if (stored?.brand && brand !== stored.brand) rejectionReason = 'brand-mismatch';
    else matchMethod = storedRdns ? 'stable-rdns-brand' : 'stable-source-brand';
  } else if (source !== stored?.source) rejectionReason = 'source-mismatch';
  else if (stored?.brand && brand !== stored.brand) rejectionReason = 'brand-mismatch';
  else matchMethod = 'legacy-source-brand';

  return {
    candidate,
    summary: {
      index,
      source,
      kind,
      rdns: rdns || null,
      name: providerDisplayName(candidate),
      brand,
      hasPageUuid: Boolean(candidate.info?.uuid),
      matchMethod,
      rejectionReason,
    },
    matches: Boolean(matchMethod),
    matchMethod,
  };
}

function evaluateStoredWalletCandidates(stored) {
  const assessments = walletCandidatesForRestoration().map((candidate, index) => assessStoredWalletCandidate(stored, candidate, index));
  const matches = assessments.filter(assessment => assessment.matches);
  return {
    status: matches.length === 1 ? 'matched' : matches.length > 1 ? 'ambiguous' : 'unavailable',
    candidate: matches.length === 1 ? matches[0].candidate : null,
    matchMethod: matches.length === 1 ? matches[0].matchMethod : null,
    assessments,
  };
}

function recordStoredWalletCandidateEvaluation(stored, evaluation, stage) {
  walletDiagnostics.api('provider-discovery:candidates', {
    stage,
    outcome: evaluation.status,
    storedSource: stored?.source || 'unknown',
    storedRdns: storedProviderRdns(stored) || null,
    storedBrand: stored?.brand || null,
    ignoredPersistedUuid: Boolean(stored?.uuid),
    candidateCount: evaluation.assessments.length,
    candidates: evaluation.assessments.map(assessment => assessment.summary),
    matchMethod: evaluation.matchMethod,
  });
}

function waitForStoredWalletCandidate(stored) {
  const immediate = evaluateStoredWalletCandidates(stored);
  recordStoredWalletCandidateEvaluation(stored, immediate, 'initial');
  if (immediate.status !== 'unavailable') return Promise.resolve(immediate);
  walletDiagnostics.api('provider-discovery:restore', { status: 'waiting', storedSource: stored?.source || 'unknown', ignoredPersistedUuid: Boolean(stored?.uuid) });
  return new Promise(resolve => {
    let intervalId;
    let timeoutId;
    let settled = false;
    const finish = (evaluation, stage) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('eip6963:announceProvider', onAnnouncement);
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
      recordStoredWalletCandidateEvaluation(stored, evaluation, stage);
      walletDiagnostics.api('provider-discovery:restore', { status: evaluation.status === 'unavailable' ? 'timeout' : evaluation.status, storedSource: stored?.source || 'unknown', matchMethod: evaluation.matchMethod });
      resolve(evaluation);
    };
    const check = stage => {
      const evaluation = evaluateStoredWalletCandidates(stored);
      if (evaluation.status !== 'unavailable') finish(evaluation, stage);
    };
    const onAnnouncement = () => check('announcement');
    window.addEventListener('eip6963:announceProvider', onAnnouncement);
    intervalId = window.setInterval(() => check('poll'), 50);
    timeoutId = window.setTimeout(() => finish(evaluateStoredWalletCandidates(stored), 'timeout'), WALLET_PROVIDER_DISCOVERY_TIMEOUT_MS);
    requestEip6963Providers();
  });
}

function walletPickerMarkup(candidates) {
  if (!candidates.length) {
    return `<div class="wallet-provider-empty"><div class="empty-icon"><span class="icon">${icon('wallet')}</span></div><h3>No compatible wallet detected</h3><p>Enable an EIP-1193 wallet such as MetaMask or OKX Wallet, then refresh this list.</p></div>`;
  }
  return `<div class="wallet-provider-list" role="list" aria-label="Available wallets">${candidates.map((candidate, index) => {
    const name = providerDisplayName(candidate);
    const initials = name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
    const sameNameCount = candidates.filter(other => providerDisplayName(other) === name).length;
    const friendlyLabel = sameNameCount > 1 ? `${name} ${index + 1}` : name;
    return `<button type="button" class="wallet-provider-option" data-action="select-wallet" data-provider-index="${index}"><span class="wallet-provider-icon" aria-hidden="true">${escapeHtml(initials)}</span><span class="wallet-provider-copy"><strong>${escapeHtml(friendlyLabel)}</strong><small>Installed wallet</small></span><span class="wallet-provider-arrow" aria-hidden="true">${icon('arrow')}</span></button>`;
  }).join('')}</div><p class="wallet-picker-note">Choose the wallet you want to use. OctoGate will not switch to another wallet automatically. <a href="/wallet-diagnostics">Wallet diagnostics</a></p>`;
}

function requestEip6963Providers() {
  walletDiscoveryRequestInFlight = true;
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  walletDiscoveryRequestInFlight = false;
}

function openWalletSelectionModal({ requestAnnouncements = true } = {}) {
  if (requestAnnouncements) requestEip6963Providers();
  walletPickerCandidates = walletCandidatesForSelection();
  openModal({
    kind: 'wallet-selection',
    title: 'Connect a wallet',
    description: 'Choose which installed wallet will authenticate this browser session.',
    body: walletPickerMarkup(walletPickerCandidates),
    actions: `<button type="button" class="button secondary" data-action="close-modal">Cancel</button><button type="button" class="button ghost" data-action="refresh-wallets">Refresh wallets</button>`,
    onOpen: root => root.querySelector('[data-action="select-wallet"], [data-action="refresh-wallets"], [data-action="close-modal"]')?.focus(),
  });
}

function chainMismatchError(actual) {
  const expected = liveConfig?.chain?.id || 1952;
  const error = new Error(`Wallet is on chain ${actual}; switch to ${liveConfig?.chain?.name || 'X Layer testnet'} (chain ${expected}).`);
  error.code = 'CHAIN_MISMATCH';
  error.actualChainId = actual;
  return error;
}

async function readProviderChainId(provider) {
  const raw = await walletRequest(provider, { method: 'eth_chainId' });
  const chainId = normalizeChainId(raw);
  if (chainId === null) throw new Error('The wallet returned an invalid chain ID. Connection stopped for safety.');
  if (walletDiagnostics.enabled && walletDiagnostics.isolated) await readOptionalNetworkVersion(provider, raw, chainId);
  walletState.providerChainId = chainId;
  return chainId;
}

async function switchToConfiguredChain(provider, { requestSwitch = true } = {}) {
  if (!provider || !liveConfig?.chain) throw new Error('Install or unlock an EIP-1193 wallet first.');
  const targetId = normalizeChainId(liveConfig.chain.id);
  if (targetId === null) throw new Error('The application returned an invalid configured chain ID.');
  const targetHex = `0x${targetId.toString(16)}`;
  let current = await readProviderChainId(provider);
  walletState.networkMismatch = current !== targetId;
  if (current === targetId) return current;
  if (!requestSwitch) return current;
  try {
    await walletRequest(provider, { method: 'wallet_switchEthereumChain', params: [{ chainId: targetHex }] });
  } catch (error) {
    if (error?.code !== 4902) throw error;
    await walletRequest(provider, { method: 'wallet_addEthereumChain', params: [{ chainId: targetHex, chainName: liveConfig.chain.name, nativeCurrency: liveConfig.chain.nativeCurrency, rpcUrls: [liveConfig.chain.rpcUrl], blockExplorerUrls: [liveConfig.chain.explorerUrl] }] });
  }
  current = await readProviderChainId(provider);
  walletState.networkMismatch = current !== targetId;
  if (walletState.networkMismatch) throw chainMismatchError(current);
  return current;
}

async function handleWalletAccountsChanged(provider, accounts) {
  if (walletState.provider && provider !== walletState.provider) return;
  walletDiagnostics.event(provider, 'accountsChanged', accounts);
  if (!walletState.sessionToken) return;
  const nextAddress = accounts?.[0];
  if (!walletState.address && (walletAuthStage === 'restoring' || walletAuthStage === 'restore-deferred')) {
    walletDiagnostics.api('accounts-change-during-restore', { accountCount: Array.isArray(accounts) ? accounts.length : undefined, action: 'retain-session-and-await-validation' });
    if (nextAddress && walletAuthStage === 'restore-deferred') {
      restoreWalletSession().then(restored => { if (!restored) renderRoute(); }).catch(error => { walletDiagnostics.api('restore-error', { error: walletDiagnostics.error(error) }); renderRoute(); });
    }
    return;
  }
  if (nextAddress && walletState.address && nextAddress.toLowerCase() === walletState.address.toLowerCase()) return;
  await disconnectWallet({ message: nextAddress ? 'The connected account changed; sign in again to continue.' : 'The wallet no longer exposes an account to this site.' });
}

function handleWalletChainChanged(provider, rawChainId) {
  if (walletState.provider && provider !== walletState.provider) return;
  walletDiagnostics.event(provider, 'chainChanged', rawChainId);
  const chainId = normalizeChainId(rawChainId);
  walletState.providerChainId = chainId;
  walletState.networkMismatch = chainId === null || chainId !== (liveConfig?.chain?.id || 1952);
  if (!walletState.sessionToken) {
    if (walletState.networkMismatch || walletAuthStage === 'error') renderRoute();
    return;
  }
  livePortfolio = null;
  livePortfolioError = walletState.networkMismatch ? chainMismatchError(chainId ?? 'unknown') : null;
  if (walletState.networkMismatch && (currentRoute === 'landing' || currentRoute === 'developers')) currentRoute = 'portfolio';
  renderRoute();
  if (walletState.networkMismatch) showToast('Wrong network', `Switch to ${liveConfig?.chain?.name || 'X Layer testnet'} before using wallet-owned data.`);
  else hydrateLivePortfolio().catch(error => { livePortfolioError = error; renderRoute(); });
}

function bindWalletProvider(provider) {
  if (!provider?.on || boundWalletProviders.has(provider)) return;
  boundWalletProviders.add(provider);
  provider.on('accountsChanged', accounts => { void handleWalletAccountsChanged(provider, accounts); });
  provider.on('chainChanged', chainId => { handleWalletChainChanged(provider, chainId); });
  provider.on('connect', info => { walletDiagnostics.event(provider, 'connect', info); });
  provider.on('disconnect', error => { walletDiagnostics.event(provider, 'disconnect', error); });
}

window.addEventListener('eip6963:announceProvider', event => {
  const detail = event.detail || {};
  rememberWalletProvider(detail.info, detail.provider, `eip6963:${detail.info?.rdns || detail.info?.name || 'provider'}`);
  if (activeModalKind === 'wallet-selection' && !walletDiscoveryRequestInFlight) {
    window.clearTimeout(walletPickerRefreshTimer);
    walletPickerRefreshTimer = window.setTimeout(() => {
      if (activeModalKind === 'wallet-selection') openWalletSelectionModal({ requestAnnouncements: false });
    }, 0);
  }
  if (walletState.sessionToken && !walletState.provider && walletAuthStage === 'restore-deferred' && walletRestoreReason !== 'wallet-provider-ambiguous') {
    walletDiagnostics.api('provider-discovery:restore', { status: 'announcement-retry' });
    window.setTimeout(() => {
      restoreWalletSession().then(restored => { if (!restored) renderRoute(); }).catch(error => { walletDiagnostics.api('restore-error', { error: walletDiagnostics.error(error) }); renderRoute(); });
    }, 0);
  }
});
walletDiagnostics.api('provider-discovery:lifecycle', { status: 'listener-ready', listenerScope: 'page-lifetime' });
requestEip6963Providers();

async function connectWalletWithCandidate(candidate) {
  const provider = candidate?.provider;
  if (!provider || typeof provider.request !== 'function') throw new Error('That wallet is no longer available. Refresh the wallet list and try again.');
  const providerMeta = providerSelectionMeta(candidate);
  walletState.provider = provider;
  walletState.providerMeta = providerMeta;
  bindWalletProvider(provider);
  walletDiagnostics.api('provider-selection', { ...walletDiagnostics.describeProvider(provider, candidate), selected: true, source: candidate.source, wallet: providerMeta.name });
  setWalletAuthStage('connecting', { wallet: providerMeta.name });
  try {
    try {
      const currentChainId = await switchToConfiguredChain(provider, { requestSwitch: false });
      if (walletState.networkMismatch) throw chainMismatchError(currentChainId);
    } catch (error) {
      if (walletState.networkMismatch) {
        if (currentRoute === 'landing' || currentRoute === 'developers') currentRoute = 'portfolio';
        renderRoute();
      }
      throw error;
    }
    const accounts = await walletRequest(provider, { method: 'eth_requestAccounts' });
    const address = accounts?.[0];
    if (!address) throw new Error('The wallet did not return an account.');
    const chainId = await readProviderChainId(provider);
    if (chainId !== liveConfig.chain.id) throw chainMismatchError(chainId);
    const challenge = await authApi('/v1/auth/nonce', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address, chainId }) }, { requestChainId: chainId, provider: providerMeta.name });
    walletDiagnostics.api('/v1/auth/nonce:message', { status: 'received', responseChainId: challenge.chainId, messageChainId: typeof challenge.message === 'string' ? challenge.message.match(/Chain ID:\s*([0-9]+)/i)?.[1] : undefined });
    const signingChainId = await readProviderChainId(provider);
    if (signingChainId !== liveConfig.chain.id) throw chainMismatchError(signingChainId);
    setWalletAuthStage('awaiting-signature', { wallet: providerMeta.name, chainId });
    const signature = await walletRequest(provider, { method: 'personal_sign', params: [challenge.message, address] });
    const verifiedChainId = await readProviderChainId(provider);
    if (verifiedChainId !== liveConfig.chain.id) throw chainMismatchError(verifiedChainId);
    setWalletAuthStage('verifying', { wallet: providerMeta.name, chainId });
    const session = await authApi('/v1/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address, chainId, nonce: challenge.nonce, signature }) }, { requestChainId: chainId, signature: 'not recorded', provider: providerMeta.name });
    workspaceMode = 'account';
    walletState = { provider, providerMeta, address, chainId, providerChainId: chainId, networkMismatch: false, sessionToken: session.token };
    sessionStorage.setItem(WALLET_SESSION_KEY, session.token);
    sessionStorage.setItem(WALLET_PROVIDER_KEY, JSON.stringify(providerMeta));
    recordWalletSessionStorage('authenticated', { provider: providerMeta.name, chainId });
    setWalletAuthStage('connected', { wallet: providerMeta.name, chainId });
    try {
      await hydrateLivePortfolio();
      showToast('Wallet connected', `${shortAddress(address)} is authenticated for owner-authorized actions.`);
    } catch (error) {
      livePortfolio = null;
      livePortfolioError = error;
      renderRoute();
      showToast('Wallet connected', error.message);
    }
  } catch (error) {
    if (!walletState.sessionToken) {
      walletState.address = null;
      walletState.chainId = null;
    }
    setWalletAuthStage('error', { wallet: providerMeta.name, error });
    throw error;
  }
}

function connectWallet(candidate) {
  if (!candidate) {
    openWalletSelectionModal();
    return Promise.resolve();
  }
  if (walletConnectionInFlight) return walletConnectionInFlight;
  walletConnectionInFlight = connectWalletWithCandidate(candidate).finally(() => { walletConnectionInFlight = null; });
  return walletConnectionInFlight;
}
async function disconnectWallet({ message = 'Live wallet state is no longer shown.' } = {}) {
  if (walletState.sessionToken) await authApi('/v1/auth/logout', { method: 'POST', headers: walletHeaders() }, { status: 'logout' }).catch(() => undefined);
  clearStoredWalletSession('explicit-logout');
  walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken: null };
  setWalletAuthStage('idle', { render: false });
  livePortfolio = null;
  livePortfolioError = null;
  workspaceMode = 'account';
  dashboardSnapshot = null;
  renderRoute();
  showToast('Wallet disconnected', message);
}

async function switchNetwork() {
  const provider = activeWalletProvider();
  if (!provider) throw new Error('Select a wallet before switching networks.');
  bindWalletProvider(provider);
  await switchToConfiguredChain(provider);
  if (walletState.sessionToken && walletState.address) {
    try {
      await hydrateLivePortfolio();
    } catch (error) {
      livePortfolio = null;
      livePortfolioError = error;
      renderRoute();
      throw error;
    }
  } else {
    walletState.networkMismatch = false;
    setWalletAuthStage('idle', { render: false });
    renderRoute();
  }
  showToast('Network switched', `${liveConfig.chain.name} (chain ${liveConfig.chain.id}) is selected. Choose Connect wallet to authenticate with the same wallet.`);
}
async function hydrateLivePortfolio() {
  const payload = await apiJson('/v1/live/portfolio', { headers: walletHeaders() });
  const [registrationsResult, activityResult] = await Promise.allSettled([
    apiJson('/v1/live/robots', { headers: walletHeaders() }),
    apiJson('/v1/live/activity', { headers: walletHeaders() }),
  ]);
  livePortfolioError = null;
  liveActivityError = activityResult.status === 'rejected' ? activityResult.reason : null;
  livePortfolio = payload;
  const state = payload.state;
  const registrations = registrationsResult.status === 'fulfilled' ? registrationsResult.value.robots || [] : [];
  robots = state.robots.map((robot, index) => ({
    id: robot.robotId,
    name: registrations.find(candidate => candidate.robotId.toLowerCase() === robot.robotId.toLowerCase())?.name || `Robot ${index + 1}`,
    initials: `R${index + 1}`,
    className: index === 1 ? 'violet' : index === 2 ? 'teal' : '',
    method: `On-chain vault · ${shortAddress(robot.vault)}`,
    equity: '—', allocation: '—', pnl: '—', pnlPct: '—',
    active: !robot.paused,
    status: robot.paused ? 'Paused' : 'Active', health: 'Registered on-chain',
    limit: robot.exitOnly ? 'Exit-only' : `Max input: ${robot.maxTradeAmount}`,
    color: index === 1 ? 'violet' : index === 2 ? 'teal' : 'amber',
    controls: { maxTradeUsd: 0, reserveFloorUsd: 0, maxDailyLossUsd: 0, allowedAssets: [], allowedVenues: [], exitOnly: robot.exitOnly },
  }));
  robots = robots.map(applyRobotIdentity);
  if (!robots.some(robot => robot.id === selectedRobotId)) selectedRobotId = robots[0]?.id || '';
  dashboardSnapshot = { mode: 'live', simulated: false, account: { robotCount: robots.length }, robots, orders: activityResult.status === 'fulfilled' ? activityResult.value.orders || [] : [], policy: { circuit: 'Breaker', circuitId: state.policyCircuitId } };
  renderRoute();
}
async function restoreWalletSessionAttempt() {
  const sessionToken = sessionStorage.getItem(WALLET_SESSION_KEY);
  const storedProvider = readStoredWalletProvider();
  recordWalletSessionStorage('restore-start', { hasSessionToken: Boolean(sessionToken), hasProviderMetadata: Boolean(storedProvider) });
  if (!sessionToken) {
    clearStoredWalletSession('incomplete-session-storage');
    walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken: null };
    setWalletAuthStage('idle', { render: false });
    return false;
  }
  if (!storedProvider) {
    walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken };
    recordWalletSessionStorage('restore-deferred', { reason: 'provider-metadata-unavailable' });
    setWalletAuthStage('restore-deferred', { render: false, reason: 'provider-metadata-unavailable' });
    return false;
  }
  const providerMatch = await waitForStoredWalletCandidate(storedProvider);
  if (providerMatch.status !== 'matched') {
    const reason = providerMatch.status === 'ambiguous' ? 'wallet-provider-ambiguous' : 'wallet-provider-unavailable';
    walletState = { provider: null, providerMeta: storedProvider, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken };
    recordWalletSessionStorage('restore-deferred', { reason, storedSource: storedProvider.source || 'unknown', candidateCount: providerMatch.assessments.length });
    setWalletAuthStage('restore-deferred', { render: false, reason });
    return false;
  }
  const candidate = providerMatch.candidate;
  const provider = candidate.provider;
  const providerMeta = providerSelectionMeta(candidate);
  walletState = { provider, providerMeta, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken };
  setWalletAuthStage('restoring', { render: false, wallet: providerMeta.name });
  try {
    bindWalletProvider(provider);
    const accounts = await walletRequest(provider, { method: 'eth_accounts' });
    if (!accounts?.[0]) {
      walletState = { provider, providerMeta, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken };
      recordWalletSessionStorage('restore-deferred', { reason: 'wallet-account-unavailable' });
      setWalletAuthStage('restore-deferred', { render: false, reason: 'wallet-account-unavailable' });
      return false;
    }
    const session = await authApi('/v1/auth/session', { headers: walletHeaders() }, { status: 'restore-check' });
    const providerChainId = await readProviderChainId(provider);
    if (accounts[0].toLowerCase() !== session.session.address.toLowerCase() || session.session.chainId !== liveConfig.chain.id) {
      clearStoredWalletSession('session-wallet-or-chain-mismatch');
      walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId, networkMismatch: false, sessionToken: null };
      setWalletAuthStage('idle', { render: false });
      return false;
    }
    sessionStorage.setItem(WALLET_PROVIDER_KEY, JSON.stringify(providerMeta));
    recordWalletSessionStorage('restore-validated', { provider: providerMeta.name, chainId: providerChainId, matchMethod: providerMatch.matchMethod, providerMetadataRefreshed: true });
    walletState = { provider, providerMeta, address: session.session.address, chainId: session.session.chainId, providerChainId, networkMismatch: providerChainId !== liveConfig.chain.id, sessionToken };
    setWalletAuthStage('connected', { render: false, wallet: providerMeta.name, chainId: session.session.chainId, restored: true });
    if (walletState.networkMismatch) {
      livePortfolio = null;
      livePortfolioError = chainMismatchError(providerChainId);
      renderRoute();
      return true;
    }
    try {
      await hydrateLivePortfolio();
    } catch (_error) {
      livePortfolio = null;
      livePortfolioError = _error;
      renderRoute();
    }
    return true;
  } catch (_error) {
    if (_error?.status === 401) {
      clearStoredWalletSession('session-expired-or-revoked');
      walletState = { provider: null, providerMeta: null, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken: null };
      setWalletAuthStage('idle', { render: false, reason: 'session-expired-or-revoked' });
    } else {
      walletState = { provider, providerMeta, address: null, chainId: null, providerChainId: null, networkMismatch: false, sessionToken };
      recordWalletSessionStorage('restore-deferred', { reason: 'provider-or-api-error', error: walletDiagnostics.error(_error) });
      setWalletAuthStage('restore-deferred', { render: false, reason: 'provider-or-api-error', error: _error });
    }
    return false;
  }
}
function restoreWalletSession() {
  if (walletRestoreInFlight) return walletRestoreInFlight;
  walletRestoreInFlight = restoreWalletSessionAttempt().finally(() => { walletRestoreInFlight = null; });
  return walletRestoreInFlight;
}
async function sendLiveTransaction(action, input) {
  const provider = activeWalletProvider();
  const canPrepare = action === 'createPortfolio' ? hasWalletSession() : isLiveMode();
  walletDiagnostics.api('live-transaction:prepare', { action, authenticated: hasWalletSession(), providerSelected: Boolean(provider), canPrepare });
  if (!canPrepare || !provider) throw new Error('Connect and authenticate the portfolio wallet first.');
  const payload = await apiJson('/v1/live/transactions/prepare', { method: 'POST', headers: { ...walletHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ action, input }) });
  const transaction = payload.transaction;
  closeModal();
  showToast('Wallet confirmation required', `Review ${action} in your wallet. OctoGate has not broadcast it.`);
  let hash;
  try {
    hash = await walletRequest(provider, { method: 'eth_sendTransaction', params: [{ from: transaction.from, to: transaction.to, data: transaction.data, value: transaction.value }] });
  } catch (error) {
    if (error?.code === 4001) throw new Error('Wallet rejected the transaction. No state changed.');
    throw new Error(error?.message || 'Wallet could not submit the transaction.');
  }
  showToast('Transaction submitted', `${String(hash).slice(0, 10)}… is pending. Waiting for a receipt.`);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    try {
      const result = await apiJson(`/v1/live/transactions/${hash}`, { headers: walletHeaders() });
      if (result.receipt.status === 'success') { await hydrateLivePortfolio(); showToast('Transaction confirmed', 'On-chain state has been refreshed.'); return result.receipt; }
      if (result.receipt.status === 'reverted') throw new Error('The transaction reverted. No successful state change was recorded.');
    } catch (error) {
      if (attempt === 29) throw error;
    }
  }
  showToast('Transaction still pending', 'Receipt tracking timed out; check Activity or your wallet before retrying.');
  return { hash, status: 'unknown' };
}
function openLiveConnectionModal() {
  if (!liveConfig?.addresses?.controller && !liveConfig?.addresses?.factory) {
    showToast('Portfolio configuration missing', 'Set OCTOGATE_FACTORY_ADDRESS or OCTOGATE_CONTROLLER_ADDRESS before preparing a wallet transaction.');
    return;
  }
  if (!livePortfolio?.state?.controllerAddress) {
    if (liveConfig?.addresses?.factory && portfolioNeedsCreation()) {
      openModal({ title: 'Create your portfolio', description: 'The factory call creates a controller owned by the connected wallet. Review it in your wallet before confirming.', body: `<div class="confirmation-box"><strong>Owner-controlled deployment</strong><p>No private key leaves your wallet. The server prepares the call and never broadcasts it.</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="create-live-portfolio">Prepare portfolio creation</button>` });
    } else {
      showToast('Portfolio unavailable', 'The authenticated wallet session is retained. Retry the live portfolio read before preparing a transaction.');
    }
    return;
  }
  openModal({ title: 'Connect an external robot', description: 'Create a separate on-chain vault, then issue one scoped credential to the robot developer.', body: `<div class="form-stack"><div class="field"><label for="live-robot-name">Robot name</label><input id="live-robot-name" value="Independent strategy" maxlength="80"/></div><div class="field"><label for="live-robot-id">Robot identifier</label><input id="live-robot-id" value="robot-${Date.now().toString(36)}" maxlength="80"/><p class="field-help">This identifier is hashed into the controller registry. It is not a strategy or account secret.</p></div><div class="field"><label for="live-robot-executor">Robot executor wallet</label><input id="live-robot-executor" placeholder="0x…" maxlength="42"/><p class="field-help">The robot signs its own prepared swap call from this address. OctoGate never receives its private key.</p></div><div class="confirmation-box"><strong>What will happen</strong><p>Your wallet will create the vault. After the receipt, the API stores only a hash of a new scoped robot credential. No funds move.</p></div></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="create-live-vault">Create vault and credential</button>` });
}
function openRobotIdentityModal(robotId) {
  const robot = robots.find(candidate => candidate.id === robotId);
  if (!robot) return;
  const identity = robotIdentity(robotId) || {};
  openModal({ title: `Present ${escapeHtml(robot.name)}`, description: 'Avatar, description and tags are display preferences saved in this browser only. They do not rename an on-chain vault, change API credentials or alter permissions.', body: `<div class="form-stack"><div class="field"><label for="identity-name">Display name</label><input id="identity-name" maxlength="80" value="${escapeHtml(identity.name || robot.name)}"></div><div class="field"><label for="identity-description">Strategy description (optional)</label><input id="identity-description" maxlength="100" value="${escapeHtml(identity.description || '')}"></div><div class="field"><label for="identity-tags">Your tags (optional, comma-separated)</label><input id="identity-tags" maxlength="160" value="${escapeHtml((identity.tags || []).join(', '))}"></div><div class="field"><label for="identity-avatar">Avatar style</label><select id="identity-avatar">${['Slate', 'Violet', 'Teal', 'Amber', 'Coral'].map((label, index) => `<option value="${index + 1}" ${Number(identity.avatar) === index + 1 ? 'selected' : ''}>${label}</option>`).join('')}</select></div></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="save-robot-identity" data-robot="${escapeHtml(robotId)}">Save display</button>` });
}
function openLiveFundsModal(kind) {
  const assets = liveConfig?.assets || [];
  const assetOptions = assets.map(asset => `<option value="${asset.address}">${asset.symbol}</option>`).join('');
  const robotOptions = robots.map(robot => `<option value="${robot.id}">${escapeHtml(robot.name)} · ${escapeHtml(shortAddress(livePortfolio.state.robots.find(item => item.robotId === robot.id)?.vault))}</option>`).join('');
  if (!assets.length || !robots.length) { showToast('Live funds unavailable', 'Configure a live token registry and create a robot vault first.'); return; }
  const action = kind === 'withdraw' ? 'withdrawToken' : 'depositToken';
  openModal({ title: kind === 'withdraw' ? 'Withdraw token' : 'Deposit token', description: kind === 'withdraw' ? 'Funds return directly to the connected portfolio owner.' : 'The first step approves the selected vault to pull the exact token amount.', body: `<div class="form-stack"><div class="field"><label for="live-fund-robot">Robot vault</label><select id="live-fund-robot">${robotOptions}</select></div><div class="field"><label for="live-fund-token">Token</label><select id="live-fund-token">${assetOptions}</select></div><div class="field"><label for="live-fund-amount">Amount in token base units</label><input id="live-fund-amount" inputmode="numeric" value="1"/></div><div class="confirmation-box"><strong>Wallet prompt</strong><p>The browser will ask you to confirm the ${kind} transaction. ${kind === 'deposit' ? 'For deposits, approve and deposit are separate transactions.' : 'The destination is fixed to your authenticated owner wallet.'}</p></div></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="live-fund-submit" data-live-action="${action}">${kind === 'withdraw' ? 'Withdraw from vault' : 'Approve and deposit'}</button>` });
}
function sandboxRobotOptions(selectedId = '') {
  return robots.map(robot => `<option value="robot_${escapeHtml(robot.id)}" ${selectedId === `robot_${robot.id}` ? 'selected' : ''}>${escapeHtml(robot.name)} · ${usd(Number(String(robot.equity).replace(/[$,]/g, '') || 0))} available</option>`).join('');
}
function openSandboxRobotModal() {
  openModal({ title: 'Register a sandbox robot', description: 'Create an isolated virtual account with a simulated scoped credential.', body: `<form id="sandbox-robot-form" class="form-stack" data-sandbox-form="register-robot"><div class="field"><label for="sandbox-robot-name">Robot name</label><input id="sandbox-robot-name" name="name" value="New strategy" maxlength="80" required></div><div class="field"><label for="sandbox-robot-capital">Initial virtual capital</label><input id="sandbox-robot-capital" name="initialCapital" type="number" min="0" step="0.01" value="0" required><p class="field-help">This moves simulated USD from the sandbox reserve. No wallet or blockchain action is involved.</p></div></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="sandbox-robot-form">Register robot</button>` });
}
function openSandboxFundsModal(kind = 'allocate') {
  pendingSandboxFunds = null;
  const action = kind === 'withdraw' ? 'withdrawal' : kind;
  const title = kind === 'deposit' ? 'Add virtual capital' : kind === 'withdraw' ? 'Withdraw virtual capital' : 'Allocate virtual capital';
  const robotField = kind === 'deposit' ? '' : `<div class="field"><label for="sandbox-fund-robot">Robot account</label><select id="sandbox-fund-robot" name="robotId" required>${sandboxRobotOptions(selectedRobotId ? `robot_${selectedRobotId}` : '')}</select></div>`;
  openModal({ title, description: 'Sandbox ledger update · no wallet request and no blockchain transaction.', body: `<form id="sandbox-funds-form" class="form-stack" data-sandbox-form="funds" data-fund-action="${action}">${robotField}<div class="field"><label for="sandbox-fund-amount">Amount in virtual USD</label><input id="sandbox-fund-amount" name="amountUsd" type="number" min="0.01" step="0.01" value="100.00" required></div><div class="confirmation-box"><strong>Review before changing balances</strong><p>${kind === 'deposit' ? 'The sandbox reserve increases.' : kind === 'withdraw' ? 'The selected robot returns virtual capital to the reserve.' : 'The sandbox reserve decreases and the selected robot balance increases.'}</p></div></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="sandbox-funds-form">Review ${kind === 'withdraw' ? 'withdrawal' : kind === 'deposit' ? 'deposit' : 'allocation'}</button>` });
}
function openSandboxOrderModal() {
  openModal({ title: 'Submit a simulated order', description: 'The sandbox applies the same scoped policy checks and records the result without broadcasting.', body: `<form id="sandbox-order-form" class="form-stack" data-sandbox-form="order"><div class="field"><label for="sandbox-order-robot">Robot account</label><select id="sandbox-order-robot" name="robotId" required>${sandboxRobotOptions(`robot_${selectedRobotId}`)}</select></div><div class="form-grid"><div class="field"><label for="sandbox-order-side">Side</label><select id="sandbox-order-side" name="side"><option value="buy">Buy</option><option value="sell">Sell</option></select></div><div class="field"><label for="sandbox-order-asset">Asset</label><select id="sandbox-order-asset" name="asset"><option>USDC</option><option>WOKB</option><option>XETH</option></select></div></div><div class="field"><label for="sandbox-order-amount">Quote amount in virtual USD</label><input id="sandbox-order-amount" name="quoteAmount" type="number" min="0.01" step="0.01" value="0.05" required></div><label class="check-row"><input name="exitOrder" type="checkbox"> Risk-reducing exit</label></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="sandbox-order-form">Submit simulated order</button>` });
}
function openControlModal(kind, sourceRobotId = '', targetRobotId = '') {
  const controls = dashboardSnapshot?.controls || { portfolio: { maxTradeUsd: 0, reserveFloorUsd: 0 }, robots: [], crossRobot: [] };
  if (kind === 'portfolio') {
    const portfolio = controls.portfolio;
    openModal({ title: 'Edit portfolio controls', description: 'These limits apply before any robot-specific permission.', body: `<form id="portfolio-control-form" class="control-form" data-control-form="portfolio"><div class="form-grid"><label>Max trade USD<input name="maxTradeUsd" type="number" min="0" step="0.01" value="${portfolio.maxTradeUsd}"></label><label>Protected reserve USD<input name="reserveFloorUsd" type="number" min="0" step="0.01" value="${portfolio.reserveFloorUsd}"></label></div></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="portfolio-control-form">Save controls</button>` });
    return;
  }
  if (kind === 'robot') {
    const robot = controls.robots.find(candidate => candidate.id === sourceRobotId) || controls.robots[0];
    if (!robot) { showToast('Register a robot first', 'Individual controls need a sandbox robot account.'); return; }
    const c = robot.controls;
    const num = (name, label, step = '0.01') => `<label>${label}<input name="${name}" type="number" min="0" step="${step}" value="${c[name] ?? 0}"></label>`;
    openModal({ title: `Edit ${escapeHtml(robot.name)} settings`, description: 'Every optional protection below affects this robot only. Enter 0 to turn a numeric limit off.', body: `<form id="robot-control-form" class="control-form" data-control-form="robot" data-robot-id="${escapeHtml(robot.id)}"><h3>Capital protection</h3><div class="form-grid">${num('reserveFloorUsd', 'Minimum capital ($)')}${num('minCapitalPercent', 'Minimum capital (%)')}${num('maxLossFromStartPercent', 'Capital loss limit (%)')}</div><p class="field-help">The larger of the absolute and percentage capital floors applies. The reference is net contributed capital.</p><h3>Loss protection</h3><div class="form-grid">${num('maxDailyLossUsd', 'Daily loss ($)')}${num('maxWeeklyLossUsd', 'Weekly loss ($)')}${num('maxConsecutiveLosses', 'Consecutive losses', '1')}${num('maxDrawdownPercent', 'Peak drawdown (%)')}</div><p class="field-help">Sandbox loss controls use owner-entered simulated realized results, not allowed order requests or verified fills.</p><h3>Spending limits</h3><div class="form-grid">${num('maxTradeUsd', 'Per trade ($)')}${num('maxDailySpendUsd', 'Daily limit ($)')}${num('maxWeeklySpendUsd', 'Weekly limit ($)')}${num('maxDailyTrades', 'Daily requests', '1')}${num('maxWeeklyTrades', 'Weekly requests', '1')}</div><h3>Trading conditions</h3><div class="form-grid"><label>From hour (UTC)<input name="startHourUtc" type="number" min="0" max="23" step="1" value="${c.startHourUtc ?? ''}" placeholder="Any"></label><label>Until hour (UTC, exclusive)<input name="endHourUtc" type="number" min="0" max="23" step="1" value="${c.endHourUtc ?? ''}" placeholder="Any"></label></div><fieldset><legend>Trading days (UTC)</legend><div class="button-row">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day, index) => `<label class="check-row"><input type="checkbox" name="tradingDay" value="${index}" ${c.tradingDays === undefined || c.tradingDays.includes(index) ? 'checked' : ''}> ${day}</label>`).join('')}</div></fieldset><h3>Trading permissions</h3><label>Approved assets<input name="allowedAssets" value="${escapeHtml(c.allowedAssets.join(', '))}"><span class="field-help">Comma-separated uppercase symbols.</span></label><label>Approved venues<input name="allowedVenues" value="${escapeHtml(c.allowedVenues.join(', '))}"><span class="field-help">The sandbox uses demo. Live venues are configured separately on-chain.</span></label><label class="check-row"><input name="exitOnly" type="checkbox" ${c.exitOnly ? 'checked' : ''}> Only allow qualifying exits</label></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="robot-control-form">Save settings</button>` });
    return;
  }
  const rule = controls.crossRobot.find(candidate => candidate.sourceRobotId === sourceRobotId && candidate.targetRobotId === targetRobotId) || { sourceRobotId: controls.robots[0]?.id || '', targetRobotId: controls.robots[1]?.id || '', enabled: false, reason: '' };
  const options = controls.robots.map(robot => `<option value="${escapeHtml(robot.id)}">${escapeHtml(robot.name)}</option>`).join('');
  openModal({ title: 'Edit cross-robot rule', description: 'Source and target must be different robot accounts.', body: `<form id="cross-control-form" class="control-form" data-control-form="cross"><div class="form-grid"><label>Source robot<select name="sourceRobotId">${options.replace(`value="${rule.sourceRobotId}"`, `value="${rule.sourceRobotId}" selected`)}</select></label><label>Target robot<select name="targetRobotId">${options.replace(`value="${rule.targetRobotId}"`, `value="${rule.targetRobotId}" selected`)}</select></label></div><label>Reason<input name="reason" maxlength="240" value="${escapeHtml(rule.reason || '')}" required></label><label class="check-row"><input name="enabled" type="checkbox" ${rule.enabled ? 'checked' : ''}> Enforce while source is active</label><p class="field-help">A self-reference is rejected before the request is sent.</p></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="cross-control-form">Save rule</button>` });
}
const automationConditionTypes = [
  ['day', 'Day (UTC)'], ['hour', 'Hour (UTC)'], ['btc', 'BTC price (owner-set USD)'], ['eth', 'ETH price (owner-set USD)'],
  ['available', 'Available funds (USD)'], ['portfolio', 'Total portfolio (USD)'], ['weeklyReturn', 'Weekly return (owner-set %)'],
  ['capital', 'Robot capital (USD)'], ['capitalPercent', 'Capital remaining (%)'], ['lossFromStart', 'Loss from starting capital (%)'],
  ['consecutiveLosses', 'Consecutive losses'], ['dailyLoss', 'Daily loss (USD)'], ['weeklyLoss', 'Weekly loss (USD)'],
  ['dailySpending', 'Daily spending (USD)'], ['weeklySpending', 'Weekly spending (USD)'], ['drawdown', 'Robot drawdown (%)'], ['active', 'Another robot is active']
];
function automationConditionRow(condition = { type: 'day', operator: 'is', value: 'Monday' }) {
  const options = automationConditionTypes.map(([value, label]) => `<option value="${value}" ${condition.type === value ? 'selected' : ''}>${label}</option>`).join('');
  const permitted = condition.type === 'day' || condition.type === 'active' ? ['is', 'is-not'] : condition.type === 'btc' || condition.type === 'eth' ? ['at-least', 'above', 'below', 'crosses-below'] : ['at-least', 'above', 'below'];
  const operators = permitted.map(value => `<option ${condition.operator === value ? 'selected' : ''}>${value}</option>`).join('');
  const robotTypes = ['capital', 'capitalPercent', 'lossFromStart', 'consecutiveLosses', 'dailyLoss', 'weeklyLoss', 'dailySpending', 'weeklySpending', 'drawdown'];
  const robotOptions = (dashboardSnapshot?.controls?.robots || []).map(robot => `<option value="${escapeHtml(robot.id)}" ${condition.robotId === robot.id ? 'selected' : ''}>${escapeHtml(robot.name)}</option>`).join('');
  const valueField = condition.type === 'day' ? `<select name="conditionValue">${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(day => `<option ${String(condition.value) === day ? 'selected' : ''}>${day}</option>`).join('')}</select>` : condition.type === 'active' ? `<select name="conditionValue">${(dashboardSnapshot?.controls?.robots || []).map(robot => `<option value="${escapeHtml(robot.id)}" ${condition.value === robot.id ? 'selected' : ''}>${escapeHtml(robot.name)}</option>`).join('')}</select>` : `<input name="conditionValue" type="number" min="0" step="any" value="${escapeHtml(String(condition.value))}" required>`;
  const sourceField = robotTypes.includes(condition.type) ? `<label>Monitored robot<select name="conditionRobot">${robotOptions}</select></label>` : '';
  return `<div class="form-grid automation-condition"><label>Observation<select name="conditionType">${options}</select></label>${sourceField}<label>Comparison<select name="conditionOperator">${operators}</select></label><label>${condition.type === 'active' ? 'Monitored robot' : 'Threshold'}${valueField}</label><button class="button ghost small" type="button" data-action="remove-automation-condition">Remove condition</button></div>`;
}
function openAutomationRuleModal(ruleId = '') {
  const rule = dashboardSnapshot?.automation?.rules?.find(candidate => candidate.id === ruleId);
  const robotsForRule = dashboardSnapshot?.controls?.robots || [];
  const options = robotsForRule.map(robot => `<option value="${escapeHtml(robot.id)}" ${rule?.targets.includes(robot.id) ? 'selected' : ''}>${escapeHtml(robot.name)}</option>`).join('');
  const targetChoices = `<label class="robot-choice"><input type="checkbox" name="targetRobot" value="all" ${!rule || rule.targets.length === 0 ? 'checked' : ''}><span class="robot-choice-copy"><span class="robot-avatar robot-identity-1" aria-hidden="true">All</span><span><strong>All robots</strong><small>Current and future accounts</small></span></span></label>` + robotsForRule.map(robot => `<label class="robot-choice"><input type="checkbox" name="targetRobot" value="${escapeHtml(robot.id)}" ${rule?.targets.includes(robot.id) ? 'checked' : ''}><span class="robot-choice-copy">${robotAvatar(robot)}<span><strong>${escapeHtml(robot.name)}</strong><small>Receives the action</small></span></span></label>`).join('');
  openModal({ title: rule ? 'Edit global automation' : 'Add global automation', description: 'Sandbox order decisions only. Individual protections always win, and a monitored robot may differ from the affected robot.', body: `<form id="automation-rule-form" class="control-form" data-automation-form="rule"><input type="hidden" name="id" value="${escapeHtml(rule?.id || '')}"><label>Rule name<input name="name" maxlength="100" value="${escapeHtml(rule?.name || '')}" required></label><fieldset class="control-builder-section"><legend>Affected robots</legend><select class="visually-hidden" name="targets" multiple aria-hidden="true" tabindex="-1">${options}</select><div class="robot-choice-grid">${targetChoices}</div><span class="field-help">Choose one, several, or all robots. These are the accounts receiving the result.</span></fieldset><section class="control-builder-section"><div class="builder-section-heading"><h3>WHEN</h3><span class="field-help">Add one or more conditions.</span></div><div id="automation-conditions">${(rule?.conditions || [{ type: 'day', operator: 'is', value: 'Monday' }]).map(automationConditionRow).join('')}</div><button class="button secondary small" type="button" data-action="add-automation-condition">Add condition</button></section><section class="control-builder-section"><div class="builder-section-heading"><h3>Match logic</h3><span class="field-help">AND means all conditions. OR means any condition.</span></div><label>Conditions combine with<select name="match"><option value="all" ${rule?.match !== 'any' ? 'selected' : ''}>Match all — AND</option><option value="any" ${rule?.match === 'any' ? 'selected' : ''}>Match any — OR</option></select></label></section><section class="control-builder-section"><div class="builder-section-heading"><h3>THEN</h3></div><label>Action<select name="effect"><option value="deny" ${rule?.effect === 'deny' ? 'selected' : ''}>Restrict new trades</option><option value="only-if" ${rule?.effect === 'only-if' ? 'selected' : ''}>Only permit if conditions pass</option><option value="request-close" ${rule?.effect === 'request-close' ? 'selected' : ''}>Request compatible position closure</option><option value="notify" ${rule?.effect === 'notify' ? 'selected' : ''}>Request owner notification</option></select></label></section><label class="check-row"><input type="checkbox" name="enabled" ${rule?.enabled !== false ? 'checked' : ''}> Rule enabled</label><p class="field-help">A stale market or performance input blocks ONLY IF rules and cannot trigger an action. Closure and notification requests are recorded only; no fill, delivery or external robot call occurs.</p></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="automation-rule-form">Save automation</button>` });
}
function openAutomationScenarioModal() {
  const s = dashboardSnapshot?.automation?.scenario || {};
  const input = (name, label, value) => `<label>${label}<input name="${name}" type="number" step="any" min="${name === 'weeklyReturnPercent' ? '' : '0'}" value="${value ?? ''}" placeholder="Unavailable"></label>`;
  openModal({ title: 'Set sandbox test conditions', description: 'These owner-set values are for simulation only. Market and performance inputs expire after five minutes.', body: `<form id="automation-scenario-form" class="control-form" data-automation-form="scenario"><div class="form-grid"><label>Day (UTC)<select name="day"><option value="">Use current day</option>${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(day => `<option ${s.day === day ? 'selected' : ''}>${day}</option>`).join('')}</select></label>${input('hourUtc', 'Hour (UTC, 0–23)', s.hourUtc)}${input('btcUsd', 'BTC price (USD)', s.btcUsd)}${input('previousBtcUsd', 'Previous BTC price (USD)', s.previousBtcUsd)}${input('ethUsd', 'ETH price (USD)', s.ethUsd)}${input('previousEthUsd', 'Previous ETH price (USD)', s.previousEthUsd)}${input('weeklyReturnPercent', 'Weekly return (%)', s.weeklyReturnPercent)}</div><p class="field-help">Available funds and total portfolio use persisted sandbox balances, not values entered here. The previous price is required for a crossing rule.</p></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="automation-scenario-form">Save test conditions</button>` });
}
function openSandboxOutcomeModal() {
  openModal({ title: 'Record a simulated result', description: 'Owner-entered realized gain or loss for testing individual protections. This is not a verified trade fill.', body: `<form id="sandbox-outcome-form" class="control-form" data-automation-form="outcome"><label>Robot<select name="robotId">${sandboxRobotOptions()}</select></label><label>Simulated realized result (USD; negative for loss)<input name="amountUsd" type="number" step="0.01" value="-10" required></label><p class="field-help">Deposits and withdrawals change the capital reference, not P&amp;L. A zero result is not recorded.</p></form>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" type="submit" form="sandbox-outcome-form">Record simulated result</button>` });
}
function openConnectionModal() {
  if (isSandboxMode()) { openSandboxRobotModal(); return; }
  openModal({ title: 'Preview a robot connection', description: 'This local demo shows the intended connection flow. It does not create an account, credential, or vault.', body: `<div class="form-stack"><div class="field"><label for="robot-name">Robot name</label><input id="robot-name" value="New strategy" /></div><div class="field"><label for="connection-method">Connection method</label><select id="connection-method"><option>REST adapter · Example</option><option>Webhook · Example</option><option>Custom adapter · Review required</option></select><p class="field-help">These are interface examples, not verified live integrations.</p></div><div class="confirmation-box"><strong>Demo boundary</strong><p>The three seeded robots already have separate demo credentials. A production flow must create the account, display recovery information, and issue a scoped credential only after wallet authorization.</p></div></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="finish-connect">Close preview</button>` });
}
function openFundsModal(kind = 'allocate') {
  if (isSandboxMode()) { openSandboxFundsModal(kind); return; }
  const copy = kind === 'withdraw' ? { title: 'Preview a withdrawal', action: 'Close preview', label: 'Amount to withdraw', hint: 'A real withdrawal would reduce the selected vault or reserve and return funds to a user-controlled wallet.' } : kind === 'deposit' ? { title: 'Preview a deposit', action: 'Close preview', label: 'Amount to deposit', hint: 'A real deposit would require an explicit wallet signature and a confirmed receipt.' } : kind === 'transfer' ? { title: 'Preview a capital move', action: 'Close preview', label: 'Amount to move', hint: 'A real allocation change would identify both source and destination vaults before confirmation.' } : { title: 'Preview an allocation', action: 'Close preview', label: 'Amount to allocate', hint: 'A real allocation would move capital from reserve to the selected robot vault after wallet confirmation.' };
  openModal({ title: copy.title, description: 'Demo preview — no wallet request is sent and no balance changes.', body: `<div class="form-stack"><div class="field"><label for="fund-amount">${copy.label}</label><input id="fund-amount" inputmode="decimal" value="500.00" /></div><div class="field"><label for="fund-destination">${kind === 'withdraw' || kind === 'deposit' ? 'Wallet' : 'Destination robot'}</label><select id="fund-destination"><option>${kind === 'withdraw' || kind === 'deposit' ? '0x18...4A2F · simulated owner wallet' : 'Atlas · simulated robot vault'}</option><option>${kind === 'withdraw' || kind === 'deposit' ? 'Use another wallet · unavailable in demo' : 'Kestrel · simulated robot vault'}</option></select></div><div class="confirmation-box"><strong>What is not happening</strong><p>${copy.hint} This interface does not submit a transaction, change contract state, or claim a successful transfer.</p></div></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="preview-confirm">${copy.action}</button>` });
}
function openMoreMenu() {
  openModal({ title: 'More workspace pages', description: 'Open a page from the mobile workspace.', body: `<div class="more-links"><button data-route="activity"><span class="icon">${icon('activity')}</span>Activity</button><button data-route="developers"><span class="icon">${icon('code')}</span>Developers</button><button data-route="landing"><span class="icon">${icon('grid')}</span>Public landing page</button></div>` });
}
function showToast(title, message) { const region = document.querySelector('#toast-region'); const toast = document.createElement('div'); toast.className = 'toast'; toast.innerHTML = `<span class="icon">${icon('check')}</span><div><strong>${title}</strong><span>${message}</span></div>`; region.appendChild(toast); setTimeout(() => toast.remove(), 3800); }
async function withBusyAction(node, pendingLabel, task) {
  if (!node || node.disabled) return;
  const original = node.innerHTML;
  node.disabled = true;
  node.setAttribute('aria-busy', 'true');
  node.textContent = pendingLabel;
  try { return await task(); }
  finally {
    if (node.isConnected) {
      node.disabled = false;
      node.removeAttribute('aria-busy');
      node.innerHTML = original;
    }
  }
}
function copyText(value) { if (navigator.clipboard) navigator.clipboard.writeText(value).then(() => showToast('Copied to clipboard', value)); else showToast('Copy unavailable', value); }
function applyTheme(theme) { document.documentElement.dataset.theme = theme; localStorage.setItem('octogate.theme', theme); const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = theme === 'dark' ? '#18181b' : '#f7f8fa'; setWalletHeader(); }
function openSandbox() { workspaceMode = 'sandbox'; hydrateDemoDashboard().then(() => { navigate('portfolio'); showToast('Sandbox opened', 'Sample data is isolated from wallet-owned account state.'); }).catch(error => showToast('Sandbox unavailable', error.message)); }

function applyDashboard(snapshot) {
  dashboardSnapshot = snapshot;
  robots = snapshot.robots.map((robot, index) => ({
    id: robot.id.replace('robot_', ''),
    name: robot.name,
    initials: robot.name.slice(0, 2).toUpperCase(),
    className: index === 1 ? 'violet' : index === 2 ? 'teal' : '',
    method: 'Demo API · Scoped',
    equity: `$${robot.equityUsd.toFixed(2)}`,
    allocation: `$${robot.equityUsd.toFixed(2)}`,
    pnl: `${robot.pnlUsd >= 0 ? '+' : '-'}$${Math.abs(robot.pnlUsd).toFixed(2)}`,
    pnlPct: `${robot.pnlPercent >= 0 ? '+' : ''}${robot.pnlPercent.toFixed(2)}%`,
    active: robot.active === true,
    status: robot.active === true ? 'Active' : 'Paused',
    health: 'No live heartbeat',
    limit: `Max trade: $${robot.maxTradeUsd.toFixed(2)}`,
    color: index === 1 ? 'violet' : index === 2 ? 'teal' : 'amber',
    credentialId: robot.credentialId,
    controls: robot.controls
  }));
  robots = robots.map(applyRobotIdentity);
  renderRoute();
}

async function hydrateDemoDashboard() {
  try {
    const response = await apiFetch('/v1/dashboard');
    if (!response.ok) return;
    applyDashboard(await response.json());
  } catch (_error) {
    // Opening prototype/index.html directly keeps the intentionally simulated fallback.
  }
}

async function runDemoOrder(key, idempotencyKey) {
  const response = await apiFetch('/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ asset: 'USDC', side: 'buy', quoteAmount: 0.05, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' })
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message || 'Demo order failed');
  return payload;
}

document.addEventListener('click', event => {
  const routeNode = event.target.closest('[data-route]');
  if (routeNode) { event.preventDefault(); closeModal(); if (routeNode.dataset.robot) selectedRobotId = routeNode.dataset.robot; navigate(routeNode.dataset.route); return; }
  const actionNode = event.target.closest('[data-action]');
  if (!actionNode) return;
  const action = actionNode.dataset.action;
  if (action === 'close-modal' || action === 'backdrop-close') { if (action === 'backdrop-close' && !event.target.classList.contains('modal-backdrop')) return; closeModal(); }
  if (action === 'connect-wallet') { openWalletSelectionModal(); }
  if (action === 'refresh-wallets') { openWalletSelectionModal(); }
  if (action === 'select-wallet') {
    const candidate = walletPickerCandidates[Number(actionNode.dataset.providerIndex)];
    closeModal();
    connectWallet(candidate).catch(error => showToast('Wallet connection failed', error.message));
  }
  if (action === 'disconnect-wallet') { disconnectWallet().catch(error => showToast('Wallet disconnect failed', error.message)); }
  if (action === 'switch-network') { switchNetwork().catch(error => showToast('Network switch failed', error.message)); }
  if (action === 'retry-wallet-restore') { restoreWalletSession().then(restored => { if (!restored) renderRoute(); }).catch(error => { walletDiagnostics.api('restore-error', { error: walletDiagnostics.error(error) }); renderRoute(); showToast('Wallet restore failed', error.message); }); }
  if (action === 'retry-live-portfolio') { hydrateLivePortfolio().catch(error => { livePortfolio = null; livePortfolioError = error; renderRoute(); showToast('Portfolio unavailable', error.message); }); }
  if (action === 'toggle-theme') { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); }
  if (action === 'open-sandbox') { openSandbox(); }
  if (action === 'exit-sandbox') { workspaceMode = 'account'; dashboardSnapshot = null; currentRoute = 'landing'; renderRoute(); showToast('Sandbox closed', 'Wallet-owned account state is ready when you connect.'); }
  if (action === 'connect-robot') { if (isLiveMode() || hasWalletSession()) openLiveConnectionModal(); else openConnectionModal(); }
  if (action === 'register-sandbox-robot') { openSandboxRobotModal(); }
  if (action === 'edit-robot-identity') { openRobotIdentityModal(actionNode.dataset.robot || ''); }
  if (action === 'save-robot-identity') {
    const robotId = actionNode.dataset.robot || '';
    const robot = robots.find(candidate => candidate.id === robotId);
    const name = document.querySelector('#identity-name')?.value?.trim();
    if (!robot || !name) { showToast('Name required', 'Enter a display name before saving.'); return; }
    const identity = { name, description: document.querySelector('#identity-description')?.value?.trim() || '', tags: (document.querySelector('#identity-tags')?.value || '').split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 5), avatar: Number(document.querySelector('#identity-avatar')?.value) || 1 };
    try { localStorage.setItem(robotIdentityKey(robotId), JSON.stringify(identity)); } catch { showToast('Display not saved', 'Browser storage is unavailable; try again after enabling it.'); return; }
    robots = robots.map(candidate => candidate.id === robotId ? applyRobotIdentity(candidate) : candidate);
    closeModal(); renderRoute(); showToast('Display saved', `${name} will appear with this identity in this browser.`);
  }
  if (action === 'submit-sandbox-order') { openSandboxOrderModal(); }
  if (action === 'edit-portfolio-controls') { openControlModal('portfolio'); }
  if (action === 'edit-robot-controls') { openControlModal('robot', actionNode.dataset.robot || ''); }
  if (action === 'add-cross-rule') { openControlModal('cross'); }
  if (action === 'edit-cross-rule') { openControlModal('cross', actionNode.dataset.source || '', actionNode.dataset.target || ''); }
  if (action === 'add-automation-rule') { openAutomationRuleModal(); }
  if (action === 'edit-automation-rule') { openAutomationRuleModal(actionNode.dataset.ruleId || ''); }
  if (action === 'edit-automation-scenario') { openAutomationScenarioModal(); }
  if (action === 'record-sandbox-outcome') { openSandboxOutcomeModal(); }
  if (action === 'add-automation-condition') {
    const container = document.querySelector('#automation-conditions');
    if (container && container.children.length < 6) container.insertAdjacentHTML('beforeend', automationConditionRow());
    else showToast('Condition limit', 'Use up to six conditions per rule.');
  }
  if (action === 'remove-automation-condition') {
    const container = document.querySelector('#automation-conditions');
    if (container?.children.length > 1) actionNode.closest('.automation-condition')?.remove();
    else showToast('Condition required', 'Keep at least one condition.');
  }
  if (action === 'delete-automation-rule') {
    const rule = dashboardSnapshot?.automation?.rules?.find(candidate => candidate.id === actionNode.dataset.ruleId);
    if (rule) openModal({ title: `Remove ${escapeHtml(rule.name)}?`, description: 'This removes a simulated global rule. Individual robot protections stay unchanged.', actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button danger" data-action="confirm-delete-automation-rule" data-rule-id="${escapeHtml(rule.id)}">Remove rule</button>` });
  }
  if (action === 'confirm-delete-automation-rule') {
    apiFetch(`/v1/automation/rules/${encodeURIComponent(actionNode.dataset.ruleId || '')}`, { method: 'DELETE', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}` } })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'Remove failed'); closeModal(); await hydrateDemoDashboard(); showToast('Rule removed', 'The sandbox automation rule no longer applies.'); })
      .catch(error => showToast('Rule not removed', error.message));
  }
  if (action === 'open-portfolio') navigate('portfolio');
  if (action === 'open-funds') navigate('funds');
  if (action === 'deposit-funds') { if (isLiveMode()) openLiveFundsModal('deposit'); else openFundsModal('deposit'); }
  if (action === 'withdraw-funds') { if (isLiveMode()) openLiveFundsModal('withdraw'); else openFundsModal('withdraw'); }
  if (action === 'allocate-funds') { if (isLiveMode()) showToast('Allocation boundary', 'Use a deposit into the selected vault; allocation is represented by the vault balance.'); else openFundsModal('allocate'); }
  if (action === 'transfer-funds') { if (isLiveMode()) showToast('Transfer boundary', 'Direct vault-to-vault transfers are not exposed by the custody contract. Withdraw to the owner and deposit into the destination vault.'); else openFundsModal('transfer'); }
  if (action === 'create-live-portfolio') {
    void withBusyAction(actionNode, 'Waiting for wallet…', () => sendLiveTransaction('createPortfolio', {}))
      .then(() => showToast('Portfolio created', 'Your wallet-owned portfolio is ready.'))
      .catch(error => showToast('Portfolio not created', error.message));
  }
  if (action === 'create-live-vault') {
    const robotId = document.querySelector('#live-robot-id')?.value?.trim();
    const name = document.querySelector('#live-robot-name')?.value?.trim();
    const executor = document.querySelector('#live-robot-executor')?.value?.trim();
    if (!executor) { showToast('Executor required', 'Enter the external robot wallet that will sign its own swap requests.'); return; }
    void withBusyAction(actionNode, 'Creating robot…', () => sendLiveTransaction('createVault', { robotId })
      .then(() => sendLiveTransaction('setExecutor', { robotId, executor }))
      .then(() => apiJson('/v1/live/robots', { method: 'POST', headers: { ...walletHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ robotId, name, executor }) }))
      .then(result => {
        openModal({ title: 'Credential created once', description: 'Copy this credential into the robot developer’s secret manager now. OctoGate stores only its hash.', body: `<div class="confirmation-box"><strong class="mono">${escapeHtml(result.robot.name)}</strong><p class="mono" style="overflow-wrap:anywhere">${escapeHtml(result.credential)}</p><p>This credential is scoped to ${escapeHtml(shortAddress(result.robot.vault))} and will not be shown again.</p></div>`, actions: `<button class="button secondary" data-action="copy-credential" data-credential="${escapeHtml(result.credential)}">Copy credential</button><button class="button primary" data-action="close-modal">Done</button>` });
      }))
      .catch(error => showToast('Robot onboarding incomplete', error.message));
  }
  if (action === 'copy-credential') copyText(actionNode.dataset.credential || '');
  if (action === 'live-fund-submit') {
    const robotId = document.querySelector('#live-fund-robot')?.value;
    const token = document.querySelector('#live-fund-token')?.value;
    const amount = document.querySelector('#live-fund-amount')?.value;
    const liveAction = actionNode.dataset.liveAction;
    const input = { robotId, token, amount, to: walletState.address };
    const sequence = () => liveAction === 'depositToken'
      ? sendLiveTransaction('approveToken', input).then(() => sendLiveTransaction('depositToken', input))
      : sendLiveTransaction(liveAction, input);
    void withBusyAction(actionNode, liveAction === 'depositToken' ? 'Waiting for approval…' : 'Waiting for wallet…', sequence)
      .catch(error => showToast('Funds transaction failed', error.message));
  }
  if (action === 'confirm-sandbox-funds' && pendingSandboxFunds) {
    const move = pendingSandboxFunds;
    void withBusyAction(actionNode, 'Updating sandbox…', async () => {
      await apiJson('/v1/sandbox/funds', { method: 'POST', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: move.action, robotId: move.robotId, amountUsd: move.amountUsd }) });
      pendingSandboxFunds = null;
      closeModal();
      await hydrateDemoDashboard();
      const verb = move.action === 'withdrawal' ? 'Recovered' : move.action === 'allocate' ? 'Allocated' : 'Added';
      showToast('Virtual capital updated', `${verb} ${usd(move.amountUsd)}${move.robotName ? ` ${move.action === 'withdrawal' ? 'from' : 'to'} ${escapeHtml(move.robotName)}` : ''}. Available funds: ${usd(dashboardSnapshot?.sandbox?.reserveUsd)}. No transaction occurred.`);
    }).catch(error => showToast('Capital not updated', error.message));
  }
  if (action === 'preview-confirm') { closeModal(); showToast('Preview closed', 'No wallet request, balance change, or transaction was created.'); }
  if (action === 'finish-connect') { closeModal(); showToast('Connection preview closed', 'The local demo does not create a robot or credential.'); }
  if ((action === 'pause-robot' || action === 'resume-robot') && isLiveMode()) {
    const robotId = actionNode.dataset.robot || selectedRobotId;
    const onChain = livePortfolio.state.robots.find(robot => robot.robotId === robotId);
    const nextPaused = !onChain?.paused;
    const robot = robots.find(candidate => candidate.id === robotId);
    openModal({ title: nextPaused ? `Pause ${escapeHtml(robot?.name || 'robot')} entries?` : `Resume ${escapeHtml(robot?.name || 'robot')} entries?`, description: nextPaused ? 'New entries will be rejected after the wallet transaction confirms.' : 'New entries will be evaluated again after the wallet transaction confirms.', body: `<div class="confirmation-box"><strong>Owner withdrawal remains available</strong><p>${nextPaused ? 'Risk-reducing exits remain available while entries are paused.' : 'Existing limits, asset permissions, and conflict rules remain unchanged.'}</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button ${nextPaused ? 'danger' : 'primary'}" data-action="confirm-live-robot-state" data-robot="${escapeHtml(robotId)}" data-paused="${nextPaused}">${nextPaused ? 'Pause entries' : 'Resume entries'}</button>` });
    return;
  }
  if (action === 'confirm-live-robot-state') {
    const robotId = actionNode.dataset.robot;
    const onChain = livePortfolio?.state?.robots.find(robot => robot.robotId === robotId);
    void withBusyAction(actionNode, 'Waiting for wallet…', () => sendLiveTransaction('setLimits', { robotId, maxTradeAmount: onChain?.maxTradeAmount || '0', paused: actionNode.dataset.paused === 'true', exitOnly: onChain?.exitOnly || false }))
      .catch(error => showToast('Vault control failed', error.message));
  }
  if (action === 'pause-robot' || action === 'resume-robot') {
    const robotId = actionNode.dataset.robot || selectedRobotId;
    const robot = robots.find(candidate => candidate.id === robotId);
    const nextActive = action === 'resume-robot';
    openModal({ title: nextActive ? `Resume ${robot?.name || 'robot'}?` : `Pause ${robot?.name || 'robot'}?`, description: nextActive ? 'New entries will be evaluated again.' : 'New entries will be rejected while the robot is paused. Risk-reducing exits remain available.', body: `<div class="confirmation-box"><strong>${robot?.name || 'Robot'} remains isolated</strong><p>This changes only the local persisted demo entry permission. It does not prove process connectivity, move funds or cancel a pending transaction.</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="set-robot-active" data-robot="${robotId}" data-active="${nextActive}">${nextActive ? 'Resume robot' : 'Pause robot'}</button>` });
  }
  if (action === 'set-robot-active') {
    apiFetch(`/v1/demo/robots/robot_${actionNode.dataset.robot}/active`, { method: 'POST', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ active: actionNode.dataset.active === 'true' }) })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'Entry permission was not changed'); return payload; })
      .then(() => { closeModal(); return hydrateDemoDashboard(); })
      .then(() => showToast('Entry permission updated', 'The local persisted demo state was updated.'))
      .catch(error => showToast('Entry permission not changed', error.message));
  }
  if (action === 'revoke-robot') {
    const robotId = actionNode.dataset.robot || selectedRobotId;
    const robot = robots.find(candidate => candidate.id === robotId);
    openModal({ title: `Revoke ${robot?.name || 'robot'} credential?`, description: 'This local demo action is durable and can only be reversed by creating a new credential in a production flow.', body: `<div class="confirmation-box"><strong>Future requests will be rejected</strong><p>No funds move and no contract transaction is sent. Existing on-chain vault ownership is unchanged.</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button danger" data-action="confirm-revoke" data-robot="${robotId}">Revoke credential</button>` });
  }
  if (action === 'confirm-revoke') {
    const robotId = actionNode.dataset.robot || selectedRobotId;
    const robot = robots.find(candidate => candidate.id === robotId);
    apiFetch(`/v1/credentials/${robot?.credentialId || ''}/revoke`, { method: 'POST', headers: { Authorization: `Bearer ${sandboxRobotCredential(robotId)}` } })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'Credential was not revoked'); return payload; })
      .then(() => { delete DEMO_ROBOT_KEYS[robotId]; try { localStorage.removeItem(sandboxCredentialStorageKey(robotId)); } catch { /* Backend revocation remains authoritative. */ } closeModal(); return hydrateDemoDashboard(); })
      .then(() => showToast('Credential revoked', `${robot?.name || 'Robot'} can no longer submit demo requests.`))
      .catch(error => showToast('Credential not revoked', error.message));
  }
  if (action === 'manage-controls' || action === 'add-policy') { navigate('controls'); }
  if (action === 'emergency-pause') {
    if (isLiveMode()) {
      const nextPaused = !livePortfolio.state.globalPaused;
      openModal({ title: nextPaused ? 'Pause all portfolio entries?' : 'Resume portfolio entries?', description: nextPaused ? 'Every robot will reject new entries after confirmation.' : 'Each robot will return to its own configured pause, exit-only, asset, and limit rules.', body: `<div class="confirmation-box"><strong>Funds remain recoverable</strong><p>Owner withdrawals and permitted risk-reducing exits are not disabled by this control.</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button ${nextPaused ? 'danger' : 'primary'}" data-action="confirm-live-global-pause" data-paused="${nextPaused}">${nextPaused ? 'Pause all entries' : 'Resume entries'}</button>` });
    }
    else showToast('Portfolio pause unavailable', 'The local demo exposes robot-level state only; no portfolio transaction or pause was sent.');
  }
  if (action === 'confirm-live-global-pause') {
    void withBusyAction(actionNode, 'Waiting for wallet…', () => sendLiveTransaction('setGlobalPaused', { paused: actionNode.dataset.paused === 'true' }))
      .catch(error => showToast('Portfolio control failed', error.message));
  }
  if (action === 'rotate-live-credential') {
    const robotId = actionNode.dataset.robot;
    openModal({ title: 'Rotate this API credential?', description: 'The current credential will stop working as soon as rotation completes.', body: '<div class="confirmation-box"><strong>Update the robot immediately</strong><p>The replacement is shown once. Store it in the robot process secret manager, never in source control.</p></div>', actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="confirm-rotate-live-credential" data-robot="${escapeHtml(robotId)}">Rotate credential</button>` });
  }
  if (action === 'confirm-rotate-live-credential') {
    const robotId = actionNode.dataset.robot;
    void withBusyAction(actionNode, 'Rotating…', () => apiJson(`/v1/live/robots/${encodeURIComponent(robotId)}/credentials/rotate`, { method: 'POST', headers: walletHeaders() }))
      .then(result => openModal({ title: 'Replacement credential created', description: 'This value will not be shown again.', body: `<div class="confirmation-box"><strong>Copy it now</strong><p class="mono" style="overflow-wrap:anywhere">${escapeHtml(result.credential)}</p></div>`, actions: `<button class="button secondary" data-action="copy-credential" data-credential="${escapeHtml(result.credential)}">Copy credential</button><button class="button primary" data-action="close-modal">Done</button>` }))
      .catch(error => showToast('Credential not rotated', error.message));
  }
  if (action === 'revoke-live-credential') {
    const robotId = actionNode.dataset.robot;
    openModal({ title: 'Revoke this API credential?', description: 'Future API requests using the current credential will be rejected.', body: '<div class="confirmation-box"><strong>On-chain authority is separate</strong><p>To stop direct executor calls as well, revoke the executor in a wallet transaction.</p></div>', actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button danger" data-action="confirm-revoke-live-credential" data-robot="${escapeHtml(robotId)}">Revoke API credential</button>` });
  }
  if (action === 'confirm-revoke-live-credential') {
    const robotId = actionNode.dataset.robot;
    void withBusyAction(actionNode, 'Revoking…', () => apiJson(`/v1/live/robots/${encodeURIComponent(robotId)}/credentials/revoke`, { method: 'POST', headers: walletHeaders() }))
      .then(() => { closeModal(); showToast('API credential revoked', 'Future API requests using that credential will be rejected.'); })
      .catch(error => showToast('Credential not revoked', error.message));
  }
  if (action === 'revoke-live-executor') {
    const robotId = actionNode.dataset.robot;
    openModal({ title: 'Revoke this executor?', description: 'The configured robot wallet will no longer be able to call the controller after confirmation.', body: '<div class="confirmation-box"><strong>Funds stay with the owner</strong><p>This does not move capital or disable owner withdrawals. The API credential can be revoked separately.</p></div>', actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button danger" data-action="confirm-revoke-live-executor" data-robot="${escapeHtml(robotId)}">Revoke executor</button>` });
  }
  if (action === 'confirm-revoke-live-executor') {
    void withBusyAction(actionNode, 'Waiting for wallet…', () => sendLiveTransaction('revokeExecutor', { robotId: actionNode.dataset.robot }))
      .catch(error => showToast('Executor not revoked', error.message));
  }
  if (action === 'create-key') showToast('Credential preview only', 'The local demo does not mint credentials. Existing examples are scoped to one seeded robot each.');
  if (action === 'copy-base-url') copyText(`${window.location.origin}/v1`);
  if (action === 'copy-endpoint') copyText(actionNode.dataset.copy || '');
  if (action === 'run-atlas-demo') {
    runDemoOrder('demo_atlas_key', `atlas-ui-${Date.now()}`)
      .then(order => showToast('Atlas order simulated', `${order.status} · no transaction was broadcast.`))
      .catch(error => showToast('Demo request unavailable', error.message));
  }
  if (action === 'run-cross-robot-demo') {
    apiFetch('/v1/demo/robots/robot_atlas/active', { method: 'POST', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ active: true }) })
      .then(() => runDemoOrder('demo_kestrel_key', `kestrel-ui-${Date.now()}`))
      .then(order => showToast('Cross-robot rule exercised', `${order.status} · ${order.rejectionCode || 'allowed'} · no transaction was broadcast.`))
      .catch(error => showToast('Demo request unavailable', error.message))
      .finally(() => apiFetch('/v1/demo/robots/robot_atlas/active', { method: 'POST', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ active: true }) }).then(() => hydrateDemoDashboard()));
  }
  if (action === 'open-more') openMoreMenu();
});

document.addEventListener('submit', event => {
  const sandboxForm = event.target.closest('[data-sandbox-form]');
  if (sandboxForm) {
    event.preventDefault();
    const data = new FormData(sandboxForm);
    const formKind = sandboxForm.dataset.sandboxForm;
    if (formKind === 'register-robot') {
      apiJson('/v1/sandbox/robots', { method: 'POST', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), initialCapital: Number(data.get('initialCapital') || 0) }) })
        .then(result => {
          const key = result.robot.id.replace('robot_', '');
          DEMO_ROBOT_KEYS[key] = result.credential;
          try { localStorage.setItem(sandboxCredentialStorageKey(key), result.credential); } catch { /* Current-page sandbox use still works without browser storage. */ }
          closeModal();
          return hydrateDemoDashboard().then(() => showToast('Robot registered', `${result.robot.name} has an isolated virtual balance and scoped sandbox credential.`));
        })
        .catch(error => showToast('Robot not registered', error.message));
      return;
    }
    if (formKind === 'funds') {
      const action = sandboxForm.dataset.fundAction;
      const amountUsd = Number(data.get('amountUsd'));
      const robotId = String(data.get('robotId') || '');
      const robot = robots.find(candidate => `robot_${candidate.id}` === robotId);
      if (!['deposit', 'allocate', 'withdrawal'].includes(action) || !Number.isFinite(amountUsd) || amountUsd <= 0 || Math.abs(Math.round(amountUsd * 100) - amountUsd * 100) > 0.000001 || (action !== 'deposit' && !robot)) { showToast('Review amount', 'Choose a robot and enter a positive amount in cents.'); return; }
      const reserve = Number(dashboardSnapshot?.sandbox?.reserveUsd || 0);
      const equity = robot ? Number(String(robot.equity).replace(/[$,]/g, '')) : 0;
      if (action === 'allocate' && amountUsd > reserve) { showToast('Not enough available funds', 'Reduce the amount or add virtual capital first.'); return; }
      if (action === 'withdrawal' && amountUsd > equity) { showToast('Not enough robot capital', 'Reduce the amount before reviewing this withdrawal.'); return; }
      pendingSandboxFunds = { action, robotId: action === 'deposit' ? undefined : robotId, amountUsd, robotName: robot?.name || '' };
      const reserveAfter = reserve + (action === 'allocate' ? -amountUsd : amountUsd);
      const robotAfter = equity + (action === 'allocate' ? amountUsd : action === 'withdrawal' ? -amountUsd : 0);
      openModal({ title: 'Review simulated capital move', description: 'Confirm the exact balance change. No wallet or blockchain transaction is involved.', body: `<div class="confirmation-box"><strong>${action === 'withdrawal' ? 'Recover' : action === 'allocate' ? 'Allocate' : 'Add'} ${usd(amountUsd)}${robot ? ` ${action === 'withdrawal' ? 'from' : 'to'} ${escapeHtml(robot.name)}` : ''}</strong><p>Available funds: ${usd(reserve)} → ${usd(reserveAfter)}.${robot ? ` ${escapeHtml(robot.name)}: ${usd(equity)} → ${usd(robotAfter)}.` : ''}</p></div>`, actions: `<button class="button secondary" data-action="close-modal">Cancel</button><button class="button primary" data-action="confirm-sandbox-funds">Confirm ${action === 'withdrawal' ? 'recovery' : action === 'allocate' ? 'allocation' : 'deposit'}</button>` });
      return;
    }
    if (formKind === 'order') {
      const robotId = String(data.get('robotId') || '');
      const robotKey = sandboxRobotCredential(robotId.replace('robot_', ''));
      if (!robotKey) { showToast('Credential unavailable', 'Register this robot again in the current browser session before submitting its order.'); return; }
      apiFetch('/v1/orders', { method: 'POST', headers: { Authorization: `Bearer ${robotKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `sandbox-ui-${Date.now()}` }, body: JSON.stringify({ asset: data.get('asset'), side: data.get('side'), quoteAmount: Number(data.get('quoteAmount') || 0), slippageBps: 50, expiry: new Date(Date.now() + 15 * 60 * 1000).toISOString(), exitOrder: data.get('exitOrder') === 'on', provider: 'demo' }) })
        .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'The simulated order could not be submitted.'); return payload; })
        .then(order => { closeModal(); return hydrateDemoDashboard().then(() => showToast(order.status === 'confirmed' ? 'Request allowed' : 'Request restricted', `${order.rejectionCode || 'Sandbox only'}${order.automationReasons?.length ? ` · ${order.automationReasons[0]}` : ''}${order.actionRequests?.length ? ` · ${order.actionRequests[0]}` : ''}. No fill or transaction occurred.`)); })
        .catch(error => showToast('Order unavailable', error.message));
      return;
    }
  }
  const conflictForm = event.target.closest('.live-conflict-form');
  if (conflictForm && isLiveMode()) {
    event.preventDefault();
    const data = new FormData(conflictForm);
    sendLiveTransaction('setConflict', { robotId: data.get('robotId'), conflictingRobot: data.get('conflictingRobot') }).catch(error => showToast('Conflict rule not changed', error.message));
    return;
  }
  const permissionForm = event.target.closest('.live-permission-form');
  if (permissionForm && isLiveMode()) {
    event.preventDefault();
    const data = new FormData(permissionForm);
    sendLiveTransaction('setTokenPermission', { robotId: data.get('robotId'), token: data.get('token'), permitted: data.get('permitted') === 'on' }).catch(error => showToast('Token permission not changed', error.message));
    return;
  }
  const liveForm = event.target.closest('[data-robot-id].live-limit-form');
  if (liveForm && isLiveMode()) {
    event.preventDefault();
    const data = new FormData(liveForm);
    sendLiveTransaction('setLimits', {
      robotId: liveForm.dataset.robotId,
      maxTradeAmount: String(data.get('maxTradeAmount') || '0'),
      paused: data.get('paused') === 'on',
      exitOnly: data.get('exitOnly') === 'on',
    }).catch(error => showToast('Control not changed', error.message));
    return;
  }
  const automationForm = event.target.closest('[data-automation-form]');
  if (automationForm) {
    event.preventDefault();
    const data = new FormData(automationForm);
    const kind = automationForm.dataset.automationForm;
    let url; let method = 'PUT'; let body;
    if (kind === 'rule') {
      const allTargets = automationForm.querySelector('[name="targetRobot"][value="all"]')?.checked;
      const targets = allTargets ? [] : [...automationForm.querySelector('[name="targets"]').selectedOptions].map(option => option.value);
      const conditions = [...automationForm.querySelectorAll('.automation-condition')].map(row => {
        const type = row.querySelector('[name="conditionType"]').value;
        const raw = row.querySelector('[name="conditionValue"]').value.trim();
        const monitoredRobot = row.querySelector('[name="conditionRobot"]')?.value;
        return { type, operator: row.querySelector('[name="conditionOperator"]').value, value: type === 'day' || type === 'active' ? raw : Number(raw), ...(monitoredRobot ? { robotId: monitoredRobot } : {}) };
      });
      body = { id: data.get('id') || `rule_${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`, name: String(data.get('name') || '').trim(), targets, effect: data.get('effect'), match: data.get('match'), enabled: data.get('enabled') === 'on', conditions };
      if (conditions.some(condition => condition.type === 'active' && (!targets.length || targets.includes(condition.value)))) { showToast('Rule not saved', 'The monitored robot must be different from the affected robots.'); return; }
      url = '/v1/automation/rules';
    } else if (kind === 'scenario') {
      body = Object.fromEntries([...data.entries()].filter(([, value]) => String(value).trim() !== '').map(([key, value]) => [key, key === 'day' ? value : Number(value)]));
      url = '/v1/automation/scenario';
    } else {
      method = 'POST';
      body = { amountUsd: Number(data.get('amountUsd')) };
      url = `/v1/demo/robots/${encodeURIComponent(String(data.get('robotId')))}/outcomes`;
    }
    apiFetch(url, { method, headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'Save failed'); closeModal(); await hydrateDemoDashboard(); showToast('Sandbox updated', kind === 'outcome' ? 'Simulated result recorded; no fill was verified.' : 'The next simulated order uses these settings.'); })
      .catch(error => showToast('Sandbox not updated', error.message));
    return;
  }
  const form = event.target.closest('[data-control-form]');
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  const kind = form.dataset.controlForm;
  const number = name => Number(data.get(name) || 0);
  let url;
  let body;
  if (kind === 'portfolio') {
    url = '/v1/portfolio/controls';
    body = { maxTradeUsd: number('maxTradeUsd'), reserveFloorUsd: number('reserveFloorUsd') };
  } else if (kind === 'robot') {
    url = `/v1/robots/${form.dataset.robotId}/controls`;
    body = {
      maxTradeUsd: number('maxTradeUsd'), reserveFloorUsd: number('reserveFloorUsd'), maxDailyLossUsd: number('maxDailyLossUsd'),
      minCapitalPercent: number('minCapitalPercent'), maxLossFromStartPercent: number('maxLossFromStartPercent'), maxDrawdownPercent: number('maxDrawdownPercent'),
      maxWeeklyLossUsd: number('maxWeeklyLossUsd'), maxConsecutiveLosses: number('maxConsecutiveLosses'),
      maxDailySpendUsd: number('maxDailySpendUsd'), maxWeeklySpendUsd: number('maxWeeklySpendUsd'), maxDailyTrades: number('maxDailyTrades'), maxWeeklyTrades: number('maxWeeklyTrades'),
      tradingDays: data.getAll('tradingDay').map(Number),
      allowedAssets: String(data.get('allowedAssets') || '').split(',').map(asset => asset.trim().toUpperCase()).filter(Boolean),
      allowedVenues: String(data.get('allowedVenues') || '').split(',').map(venue => venue.trim().toLowerCase()).filter(Boolean),
      exitOnly: data.get('exitOnly') === 'on'
    };
    body.startHourUtc = data.get('startHourUtc') === '' ? null : number('startHourUtc');
    body.endHourUtc = data.get('endHourUtc') === '' ? null : number('endHourUtc');
  } else {
    url = '/v1/cross-robot/controls';
    body = { sourceRobotId: data.get('sourceRobotId'), targetRobotId: data.get('targetRobotId'), reason: data.get('reason'), enabled: data.get('enabled') === 'on' };
    if (body.sourceRobotId === body.targetRobotId) {
      showToast('Rule not saved', 'Choose two different robot accounts for a cross-robot rule.');
      return;
    }
  }
  apiFetch(url, { method: 'PUT', headers: { Authorization: `Bearer ${DEMO_OWNER_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message || 'Control save failed'); return payload; })
    .then(() => { closeModal(); return hydrateDemoDashboard().then(() => showToast('Control saved', 'The persisted sandbox policy state was updated.')); })
    .catch(error => showToast('Control not saved', error.message));
});

document.addEventListener('keydown', event => {
  const modal = document.querySelector('#modal-root .modal');
  if (!modal) return;
  if (event.key === 'Escape') { closeModal(); return; }
  if (event.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])')].filter(node => !node.disabled && node.getAttribute('aria-hidden') !== 'true');
  if (!focusable.length) { event.preventDefault(); modal.focus(); return; }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});

document.addEventListener('change', event => {
  if (event.target.matches('#automation-rule-form [name="targetRobot"]')) {
    const form = event.target.form;
    const all = form.querySelector('[name="targetRobot"][value="all"]');
    const select = form.querySelector('[name="targets"]');
    if (event.target.value === 'all' && event.target.checked) form.querySelectorAll('[name="targetRobot"]:not([value="all"])').forEach(input => { input.checked = false; });
    if (event.target.value !== 'all' && event.target.checked && all) all.checked = false;
    [...select.options].forEach(option => { option.selected = Boolean(form.querySelector(`[name="targetRobot"][value="${CSS.escape(option.value)}"]`)?.checked); });
  }
  if (event.target.matches('.automation-condition [name="conditionType"]')) {
    const type = event.target.value;
    const value = type === 'day' ? 'Monday' : type === 'active' ? dashboardSnapshot?.controls?.robots?.[0]?.id || '' : 0;
    const robotId = ['capital', 'capitalPercent', 'lossFromStart', 'consecutiveLosses', 'dailyLoss', 'weeklyLoss', 'dailySpending', 'weeklySpending', 'drawdown'].includes(type) ? dashboardSnapshot?.controls?.robots?.[0]?.id || '' : undefined;
    event.target.closest('.automation-condition').outerHTML = automationConditionRow({ type, operator: type === 'day' || type === 'active' ? 'is' : 'at-least', value, robotId });
  }
});

async function bootstrap() {
  walletDiagnostics.api('bootstrap-start', {
    pagePath: window.location.pathname,
    hasSessionToken: Boolean(sessionStorage.getItem(WALLET_SESSION_KEY)),
    hasProviderMetadata: Boolean(sessionStorage.getItem(WALLET_PROVIDER_KEY)),
    providerDiscoveryStarted: true,
  });
  applyTheme(localStorage.getItem('octogate.theme') || 'light');
  try {
    liveConfig = await apiJson('/v1/config');
    walletDiagnostics.api('bootstrap-config', { status: 'ok', chainId: liveConfig?.chain?.id });
  } catch (_error) {
    walletDiagnostics.api('bootstrap-config', { status: 'fallback', error: walletDiagnostics.error(_error) });
    liveConfig = { chain: { id: 1952, name: 'X Layer testnet', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrl: 'https://testrpc.xlayer.tech/terigon', explorerUrl: 'https://www.oklink.com/x-layer-testnet' }, addresses: { controller: '0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09' }, assets: [] };
  }
  renderRoute();
  walletDiagnostics.api('bootstrap-initial-render', { route: currentRoute, authStage: walletAuthStage });
  const restored = await restoreWalletSession();
  walletDiagnostics.api('bootstrap-restore-result', { restored, authStage: walletAuthStage, hasSessionToken: Boolean(sessionStorage.getItem(WALLET_SESSION_KEY)), hasProviderMetadata: Boolean(sessionStorage.getItem(WALLET_PROVIDER_KEY)) });
  if (!restored) renderRoute();
}

bootstrap().catch(error => showToast('Application unavailable', error.message));
