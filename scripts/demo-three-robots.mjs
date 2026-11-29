const baseUrl = process.env.OCTOGATE_BASE_URL || 'http://127.0.0.1:3000';
const ownerKey = 'demo_owner_key';
const robots = [
  { id: 'atlas', key: 'demo_atlas_key', strategy: 'atlas-momentum-001', asset: 'WOKB', side: 'buy', amount: 0.05 },
  { id: 'kestrel', key: 'demo_kestrel_key', strategy: 'kestrel-mean-reversion-001', asset: 'USDC', side: 'sell', amount: 0.04 },
  { id: 'northstar', key: 'demo_northstar_key', strategy: 'northstar-risk-reduction-001', asset: 'XETH', side: 'sell', amount: 0.03 },
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, options = {}) {
  const headers = { ...(options.key ? { Authorization: `Bearer ${options.key}` } : {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const payload = await response.json();
  return { response, payload };
}

async function setActive(id, active) {
  const result = await request(`/v1/demo/robots/robot_${id}/active`, { method: 'POST', key: ownerKey, body: { active } });
  assert(result.response.ok, `could not set ${id} active=${active}: ${JSON.stringify(result.payload)}`);
  return result.payload;
}

async function main() {
  const health = await request('/health');
  assert(health.response.ok && health.payload.broadcastEnabled === false, 'demo API must be no-broadcast');

  // Make the three independent order examples readable before enabling the
  // cross-robot rule used by the rejection step.
  let result = await request('/v1/cross-robot/controls', {
    method: 'PUT', key: ownerKey,
    body: { sourceRobotId: 'robot_atlas', targetRobotId: 'robot_kestrel', enabled: false, reason: 'Independent-order setup' },
  });
  assert(result.response.ok, 'owner could not disable the setup rule');
  await Promise.all(robots.map(robot => setActive(robot.id, true)));

  const accounts = await Promise.all(robots.map(async robot => {
    const account = await request('/v1/account', { key: robot.key });
    assert(account.response.ok && account.payload.robot.id === `robot_${robot.id}`, `${robot.id} account was not scoped`);
    return account.payload.robot;
  }));

  const orders = await Promise.all(robots.map(async robot => {
    const order = await request('/v1/orders', {
      method: 'POST', key: robot.key,
      headers: { 'Idempotency-Key': `${robot.strategy}-idempotency` },
      body: { asset: robot.asset, side: robot.side, quoteAmount: robot.amount, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', externalOrderRef: robot.strategy, provider: 'demo' },
    });
    assert(order.response.ok && order.payload.status === 'confirmed', `${robot.id} independent order was not accepted: ${JSON.stringify(order.payload)}`);
    assert(order.payload.externalOrderRef === robot.strategy, `${robot.id} strategy reference was not preserved`);
    return order.payload;
  }));

  result = await request('/v1/cross-robot/controls', {
    method: 'PUT', key: ownerKey,
    body: { sourceRobotId: 'robot_atlas', targetRobotId: 'robot_kestrel', enabled: true, reason: 'Atlas activity blocks Kestrel entries' },
  });
  assert(result.response.ok, 'owner could not enable the cross-robot rule');
  result = await request('/v1/orders', {
    method: 'POST', key: 'demo_kestrel_key', headers: { 'Idempotency-Key': 'kestrel-cross-robot-deny' },
    body: { asset: 'USDC', side: 'buy', quoteAmount: 0.02, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', externalOrderRef: 'kestrel-cross-robot-test', provider: 'demo' },
  });
  assert(result.response.ok && result.payload.status === 'rejected' && result.payload.rejectionCode === 'CROSS_ROBOT_CONFLICT', 'cross-robot denial was not demonstrated');

  result = await request(`/v1/orders/${orders[0].id}`, { key: 'demo_kestrel_key' });
  assert(result.response.status === 404, 'Kestrel could read an Atlas order');

  await setActive('northstar', false);
  result = await request('/v1/orders', {
    method: 'POST', key: 'demo_northstar_key', headers: { 'Idempotency-Key': 'northstar-paused-entry' },
    body: { asset: 'XETH', side: 'buy', quoteAmount: 0.02, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', provider: 'demo' },
  });
  assert(result.payload.status === 'rejected' && result.payload.rejectionCode === 'ROBOT_PAUSED', 'pause did not reject a new entry');
  result = await request('/v1/orders', {
    method: 'POST', key: 'demo_northstar_key', headers: { 'Idempotency-Key': 'northstar-paused-exit' },
    body: { asset: 'XETH', side: 'sell', quoteAmount: 0.01, slippageBps: 50, expiry: '2099-01-01T00:00:00Z', exitOrder: true, provider: 'demo' },
  });
  assert(result.payload.status === 'confirmed', 'risk-reducing exit was blocked while paused');

  result = await request('/v1/credentials/cred_northstar_demo/revoke', { method: 'POST', key: 'demo_northstar_key' });
  assert(result.response.ok && result.payload.status === 'revoked', 'credential revocation failed');
  result = await request('/v1/account', { key: 'demo_northstar_key' });
  assert(result.response.status === 401, 'revoked credential remained usable');

  const dashboard = await request('/v1/dashboard');
  assert(dashboard.response.ok && dashboard.payload.broadcastEnabled === false, 'dashboard lost no-broadcast marker');
  console.log(JSON.stringify({
    mode: 'simulated',
    broadcastEnabled: false,
    independentRobots: accounts.map(account => ({ id: account.id, credentialId: account.credentialId })),
    independentOrders: orders.map(order => ({ id: order.id, robotId: order.robotId, externalOrderRef: order.externalOrderRef, status: order.status })),
    crossRobotRejection: 'verified',
    crossVaultRead: '404 verified',
    pauseAndExit: 'entry rejected / exit confirmed',
    revocation: '401 verified',
  }, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
