import { spawn } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const root = process.cwd();
const port = 3031;
const baseUrl = `http://127.0.0.1:${port}`;
const statePath = `/private/tmp/octogate-sandbox-${process.pid}.json`;
let child;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, options = {}) {
  const headers = { ...(options.key ? { Authorization: `Bearer ${options.key}` } : {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const payload = await response.json();
  return { response, payload };
}

async function start() {
  child = spawn(process.execPath, ['--import', 'tsx', 'backend/src/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), OCTOGATE_STATE_FILE: statePath }, stdio: ['ignore', 'ignore', 'ignore'] });
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      if ((await request('/health')).response.ok) return;
    } catch { /* server is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('sandbox server did not start');
}

function stop() {
  if (child && child.exitCode === null) child.kill('SIGTERM');
}

try {
  await start();
  const config = await request('/v1/config');
  assert(config.payload.chain.id === 1952, 'sandbox config drifted from X Layer testnet');
  const selfReference = await request('/v1/cross-robot/controls', { method: 'PUT', key: 'demo_owner_key', body: { sourceRobotId: 'robot_atlas', targetRobotId: 'robot_atlas', enabled: true, reason: 'invalid' } });
  assert(selfReference.response.status === 422 && selfReference.payload.error.code === 'CROSS_ROBOT_SELF_REFERENCE', 'self-referencing rule was accepted');
  const registered = await request('/v1/sandbox/robots', { method: 'POST', key: 'demo_owner_key', body: { name: 'Smoke Bot', initialCapital: 10 } });
  assert(registered.response.status === 201 && registered.payload.credential, 'sandbox robot registration failed');
  const robotId = registered.payload.robot.id;
  let result = await request('/v1/sandbox/funds', { method: 'POST', key: 'demo_owner_key', body: { action: 'deposit', amountUsd: 20 } });
  assert(result.response.ok && result.payload.reserveUsd > 1000, 'sandbox deposit did not update reserve');
  result = await request('/v1/sandbox/funds', { method: 'POST', key: 'demo_owner_key', body: { action: 'allocate', amountUsd: 5, robotId } });
  assert(result.response.ok && result.payload.robot.equityUsd === 15, 'sandbox allocation did not update robot balance');
  result = await request('/v1/orders', { method: 'POST', key: registered.payload.credential, headers: { 'Idempotency-Key': 'sandbox-smoke-order' }, body: { asset: 'USDC', side: 'buy', quoteAmount: 0.05, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' } });
  assert(result.response.ok && result.payload.simulated === true && result.payload.broadcast === false, 'sandbox order was not explicitly simulated');
  result = await request('/v1/sandbox/funds', { method: 'POST', key: 'demo_owner_key', body: { action: 'withdrawal', amountUsd: 2, robotId } });
  assert(result.response.ok && result.payload.robot.availableUsd === 13, 'sandbox withdrawal did not reconcile balance or an unfilled request changed capital');
  const rule = { id: 'smoke_market', name: 'Smoke market gate', targets: [robotId], effect: 'only-if', match: 'all', enabled: true, conditions: [{ type: 'btc', operator: 'above', value: 80000 }] };
  const unauthorizedRule = await request('/v1/automation/rules', { method: 'PUT', body: rule });
  assert(unauthorizedRule.response.status === 401, 'unauthorized sandbox automation write was accepted');
  result = await request('/v1/automation/rules', { method: 'PUT', key: 'demo_owner_key', body: rule });
  assert(result.response.ok, 'owner automation rule was not saved');
  result = await request('/v1/orders', { method: 'POST', key: registered.payload.credential, headers: { 'Idempotency-Key': 'sandbox-smoke-automation' }, body: { asset: 'USDC', side: 'buy', quoteAmount: 0.05, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' } });
  assert(result.payload.rejectionCode === 'AUTOMATION_RULE_RESTRICTED', 'API sandbox order did not use the persisted automation rule');
  result = await request('/v1/automation/scenario', { method: 'PUT', key: 'demo_owner_key', body: { btcUsd: 90000 } });
  assert(result.response.ok, 'owner-set market scenario was not saved');
  result = await request('/v1/orders', { method: 'POST', key: registered.payload.credential, headers: { 'Idempotency-Key': 'sandbox-smoke-automation-allowed' }, body: { asset: 'USDC', side: 'buy', quoteAmount: 0.05, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' } });
  assert(result.payload.status === 'confirmed' && result.payload.broadcast === false, 'fresh market scenario did not allow a simulated request');
  const dashboard = await request('/v1/dashboard');
  assert(dashboard.response.ok && dashboard.payload.sandbox.equitySnapshots.length >= 4 && dashboard.payload.sandbox.activities.length >= 4, 'sandbox history was not recorded');
  stop();
  await new Promise(resolve => setTimeout(resolve, 300));
  await start();
  const afterRestart = await request('/v1/dashboard');
  const persistedRobot = afterRestart.payload.robots.find(robot => robot.id === robotId);
  assert(persistedRobot?.availableUsd === 13 && afterRestart.payload.sandbox.activities.length >= 4 && afterRestart.payload.automation.rules.some(candidate => candidate.id === rule.id), 'sandbox state did not survive restart');
  console.log(JSON.stringify({ mode: 'sandbox', chainId: config.payload.chain.id, passed: ['self-reference rejection', 'robot registration', 'virtual deposit and allocation', 'scoped simulated order', 'virtual withdrawal', 'owner-only global automation', 'actual API order evaluation', 'equity snapshots', 'restart persistence'], broadcastEnabled: false }, null, 2));
} finally {
  stop();
  if (existsSync(statePath)) rmSync(statePath, { force: true });
}
