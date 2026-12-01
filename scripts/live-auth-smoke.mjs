import { spawn } from 'node:child_process';
import { unlinkSync } from 'node:fs';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';

const port = 3027;
const statePath = `/private/tmp/octogate-auth-smoke-${process.pid}.json`;
const authPath = `/private/tmp/octogate-auth-smoke-auth-${process.pid}.json`;
const child = spawn(process.execPath, ['--import', 'tsx', 'backend/src/server.ts'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port), OCTOGATE_STATE_FILE: statePath, OCTOGATE_AUTH_STATE_FILE: authPath },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const base = `http://127.0.0.1:${port}`;
const account = privateKeyToAccount(generatePrivateKey());

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      if ((await fetch(`${base}/health`)).ok) return;
    } catch { /* server is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('server did not start');
}

async function request(path, options) {
  const response = await fetch(`${base}${path}`, options);
  const body = await response.json();
  return { response, body };
}

try {
  await waitForServer();
  const nonce = await request('/v1/auth/nonce', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: account.address, chainId: '0x7a0' }) });
  if (!nonce.response.ok) throw new Error(`nonce failed: ${JSON.stringify(nonce.body)}`);
  const signature = await account.signMessage({ message: nonce.body.message });
  const verified = await request('/v1/auth/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: account.address, chainId: '1952', nonce: nonce.body.nonce, signature }) });
  if (!verified.response.ok || typeof verified.body.token !== 'string') throw new Error(`verify failed: ${JSON.stringify(verified.body)}`);
  const replay = await request('/v1/auth/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: account.address, chainId: '0x7A0', nonce: nonce.body.nonce, signature }) });
  if (replay.response.status !== 401) throw new Error(`nonce replay was accepted: ${JSON.stringify(replay.body)}`);
  const session = await request('/v1/auth/session', { headers: { authorization: `Bearer ${verified.body.token}` } });
  if (!session.response.ok || session.body.session.address.toLowerCase() !== account.address.toLowerCase()) throw new Error(`session failed: ${JSON.stringify(session.body)}`);
  await request('/v1/auth/logout', { method: 'POST', headers: { authorization: `Bearer ${verified.body.token}` } });
  const afterLogout = await request('/v1/auth/session', { headers: { authorization: `Bearer ${verified.body.token}` } });
  if (afterLogout.response.status !== 401) throw new Error(`logout failed: ${JSON.stringify(afterLogout.body)}`);
  console.log(JSON.stringify({ mode: 'wallet-auth-smoke', passed: ['hex chain ID normalized', 'decimal chain ID normalized', 'signature verified', 'nonce replay rejected', 'session persisted', 'logout revoked session'], privateKeyStored: false }, null, 2));
} finally {
  child.kill('SIGTERM');
  for (const path of [statePath, authPath]) {
    try { unlinkSync(path); } catch { /* no state was written */ }
  }
}
