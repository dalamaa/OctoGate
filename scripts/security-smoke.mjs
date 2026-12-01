import { spawn } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const root = process.cwd();
const statePath = `/private/tmp/octogate-security-${process.pid}.json`;
const port = 3017;
const baseUrl = `http://127.0.0.1:${port}`;
let child;
let childError = '';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, options = {}) {
  const headers = { ...(options.key ? { Authorization: `Bearer ${options.key}` } : {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const payload = await response.json();
  return { response, payload };
}

function startServer() {
  child = spawn(process.execPath, ['--import', 'tsx', 'backend/src/server.ts'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), OCTOGATE_STATE_FILE: statePath },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr.on('data', chunk => { childError += chunk.toString(); });
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 8000;
    const poll = async () => {
      if (child.exitCode !== null) return reject(new Error(`demo server exited during startup${childError ? `: ${childError.trim()}` : ''}`));
      try {
        const health = await request('/health');
        if (health.response.ok) return resolve();
      } catch (_error) { /* server is still starting */ }
      if (Date.now() > deadline) return reject(new Error('demo server did not start'));
      setTimeout(poll, 100);
    };
    poll();
  });
}

function stopServer() {
  if (child && child.exitCode === null) child.kill('SIGTERM');
}

async function main() {
  await startServer();
  let result = await request('/health');
  assert(result.payload.broadcastEnabled === false, 'health exposed a broadcast path');

  const accountKeys = ['demo_atlas_key', 'demo_kestrel_key', 'demo_northstar_key'];
  const accounts = await Promise.all(accountKeys.map(key => request('/v1/account', { key })));
  assert(accounts.every(item => item.response.ok), 'seeded robot credentials failed');
  assert(new Set(accounts.map(item => item.payload.robot.id)).size === 3, 'robot credentials were not independent');

  result = await request('/v1/portfolio/controls', { method: 'PUT', key: 'demo_atlas_key', body: { maxTradeUsd: 0.1 } });
  assert(result.response.status === 401, 'robot credential could write portfolio controls');

  result = await request('/v1/cross-robot/controls', { method: 'PUT', key: 'demo_owner_key', body: { sourceRobotId: 'robot_atlas', targetRobotId: 'robot_atlas', enabled: true, reason: 'invalid self-reference' } });
  assert(result.response.status === 422 && result.payload.error.code === 'CROSS_ROBOT_SELF_REFERENCE', 'self-referencing cross-robot rule was accepted');

  result = await request('/v1/orders', {
    method: 'POST', key: 'demo_atlas_key', headers: { 'Idempotency-Key': 'security-expired-001' },
    body: { asset: 'USDC', side: 'buy', quoteAmount: 0.01, slippageBps: 50, expiry: '2000-01-01T00:00:00Z', provider: 'demo' },
  });
  assert(result.response.status === 422 && result.payload.error.code === 'EXPIRY_INVALID', 'expired request was not rejected');

  result = await request('/v1/orders', {
    method: 'POST', key: 'demo_atlas_key', headers: { 'Idempotency-Key': 'security-duplicate-001' },
    body: { asset: 'USDC', side: 'buy', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' },
  });
  assert(result.response.ok && result.payload.status === 'confirmed', 'valid order was not accepted');
  const firstOrderId = result.payload.id;
  const duplicate = await request('/v1/orders', {
    method: 'POST', key: 'demo_atlas_key', headers: { 'Idempotency-Key': 'security-duplicate-001' },
    body: { asset: 'USDC', side: 'buy', quoteAmount: 0.02, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' },
  });
  assert(duplicate.response.ok && duplicate.payload.id === firstOrderId, 'duplicate idempotency key created a second order');

  result = await request('/v1/demo/robots/robot_northstar/active', { method: 'POST', key: 'demo_owner_key', body: { active: true } });
  assert(result.response.ok, 'owner could not activate the concurrent-order robot');
  const concurrent = await Promise.all(Array.from({ length: 5 }, (_, index) => request('/v1/orders', {
    method: 'POST', key: 'demo_northstar_key', headers: { 'Idempotency-Key': `security-concurrent-${index}` },
    body: { asset: 'XETH', side: 'buy', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' },
  })));
  assert(concurrent.every(item => item.response.ok && item.payload.status === 'confirmed'), 'concurrent demo orders were not independently recorded');

  const crossRead = await request(`/v1/orders/${firstOrderId}`, { key: 'demo_kestrel_key' });
  assert(crossRead.response.status === 404, 'one robot could read another robot order');
  const maliciousProvider = await request('/v1/orders', {
    method: 'POST', key: 'demo_atlas_key', headers: { 'Idempotency-Key': 'security-provider-001' },
    body: { asset: 'USDC', side: 'buy', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'malicious-router' },
  });
  assert(maliciousProvider.payload.status === 'rejected' && maliciousProvider.payload.rejectionCode === 'VENUE_NOT_ALLOWED', 'unapproved provider was not rejected');

  result = await request('/v1/demo/robots/robot_northstar/active', { method: 'POST', key: 'demo_atlas_key', body: { active: false } });
  assert(result.response.status === 401, 'robot credential could pause another robot');
  result = await request('/v1/demo/robots/robot_northstar/active', { method: 'POST', key: 'demo_owner_key', body: { active: false } });
  assert(result.response.ok, 'owner pause failed');
  const paused = await request('/v1/orders', {
    method: 'POST', key: 'demo_northstar_key', headers: { 'Idempotency-Key': 'security-paused-001' },
    body: { asset: 'XETH', side: 'buy', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' },
  });
  assert(paused.payload.rejectionCode === 'ROBOT_PAUSED', 'paused robot accepted an entry');
  const exit = await request('/v1/orders', {
    method: 'POST', key: 'demo_northstar_key', headers: { 'Idempotency-Key': 'security-exit-001' },
    body: { asset: 'XETH', side: 'sell', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', exitOrder: true, provider: 'demo' },
  });
  assert(exit.payload.status === 'confirmed', 'risk-reducing exit was blocked');

  stopServer();
  await new Promise(resolve => setTimeout(resolve, 300));
  await startServer();
  const afterRestart = await request('/v1/dashboard');
  assert(afterRestart.response.ok && afterRestart.payload.orders.some(order => order.id === firstOrderId), 'JSON state did not survive backend interruption');
  console.log(JSON.stringify({
    mode: 'simulated',
    broadcastEnabled: false,
    passed: ['scoped credentials', 'owner-only controls and pause', 'self-reference rejection', 'expired requests', 'idempotency', 'concurrent orders', 'cross-order isolation', 'venue allowlist', 'exit-only behavior', 'JSON restart persistence'],
    reconciliation: 'demo mode has no broadcast worker or pending live transaction; live read-only reconciliation is covered by the PostgreSQL smoke test',
  }, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => {
  stopServer();
  if (existsSync(statePath)) rmSync(statePath, { force: true });
});
