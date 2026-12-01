# OctoGate backend MVP

This is a Fastify/TypeScript modular-monolith slice with explicit demo and wallet modes:

- demo credentials are scoped to one robot account;
- orders are validated, idempotent, policy-checked, and recorded in an atomic JSON snapshot (`backend/data/state.json` by default);
- owner-scoped routes modify individual, cross-robot, and portfolio-wide controls; robot credentials cannot modify those controls;
- `GET /v1/contract-state` reads a configured controller and its vaults from X Layer without writing; set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, and `OCTOGATE_CONTROLLER_ADDRESS`;
- demo routes never broadcast; wallet mode can prepare narrowly validated transactions for a user's EIP-1193 wallet or an independent robot executor to sign and submit;
- the server never stores a wallet private key, seed phrase, raw live robot credential, or OKX key, and never broadcasts on behalf of a user;
- `GET /v1/dashboard` exposes the state used by the prototype;
- `GET /v1/openapi.json` exposes the initial API shape.

Start it with `npm install` and `npm run dev`, then open `http://127.0.0.1:3000`.

Example read-only request:

```sh
curl -H 'Authorization: Bearer demo_atlas_key' http://127.0.0.1:3000/v1/account
```

Example simulated order:

```sh
curl -X POST http://127.0.0.1:3000/v1/orders \
  -H 'Authorization: Bearer demo_atlas_key' \
  -H 'Idempotency-Key: atlas-demo-001' \
  -H 'Content-Type: application/json' \
  -d '{"asset":"USDC","side":"buy","quoteAmount":0.05,"slippageBps":50,"expiry":"2099-01-01T00:00:00Z","provider":"demo"}'
```

The response includes `simulated: true` and `broadcast: false` so it cannot be mistaken for a live fill.

Control example (demo owner only):

```sh
curl -X PUT http://127.0.0.1:3000/v1/robots/robot_atlas/controls \
  -H 'Authorization: Bearer demo_owner_key' \
  -H 'Content-Type: application/json' \
  -d '{"maxTradeUsd":0.07,"reserveFloorUsd":0.05,"allowedAssets":["USDC","WOKB"],"exitOnly":false}'
```

The JSON store is the zero-dependency MVP persistence bridge; it is suitable for this single-process demo and is not a public multi-instance database. A free local PostgreSQL path is implemented as durable single-row JSON snapshots and is covered by `npm run test:postgres`; it persists credentials as hashes, prepared orders, idempotency fingerprints, lifecycle states, and reconciled receipt metadata across restarts. Production hardening still requires relational order/event tables, migrations, cross-process compare-and-swap or row locking, accounting journals, and operational backups. No demo route broadcasts a transaction.

## Wallet mode

Set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, and either a configured `OCTOGATE_CONTROLLER_ADDRESS` or `OCTOGATE_FACTORY_ADDRESS`. Configure the verified token and router registry before preparing capital or swap transactions. The browser discovers an EIP-1193 provider (preferring OKX through EIP-6963/`window.okxwallet`), normalizes decimal or hexadecimal chain IDs to the configured X Layer chain, signs a nonce-bound message, and stores the returned session token in browser `sessionStorage` only. The backend canonicalizes the same chain-ID forms before issuing or verifying a challenge.

The live API provides:

- `POST /v1/auth/nonce`, `POST /v1/auth/verify`, `GET /v1/auth/session`, and `POST /v1/auth/logout`;
- `GET /v1/live/portfolio` with owner-checked controller/vault state;
- `POST /v1/live/transactions/prepare` for owner-authorized factory, vault, approval, deposit, withdrawal, pause, and control calls;
- `POST /v1/live/robots` after a vault receipt to issue a one-time, hash-only scoped robot credential;
- `POST /v1/live/orders/prepare` for a robot to obtain a validated call, then sign and submit it from its own configured executor wallet. Live/mainnet mode prepares Uniswap V3 `executeSwapV3`; the explicitly enabled testnet mock-router mode prepares the deployed V2-shaped `executeSwap` call.
- transaction-hash attachment and status routes plus an opt-in read-only reconciliation worker (`OCTOGATE_RECONCILIATION_ENABLED=true`).

These routes prepare or reconcile transactions; they do not prove a successful fill until the X Layer receipt says so. The factory and controller must be deployed and configured before wallet mode can create or discover a portfolio. The current testnet deployment remains synthetic TapeOut and is not a genuine mainnet processor deployment.

The `/v1/demo/robots/:robotId/active` route is owner-scoped even in demo mode. It changes the local robot operating state; it does not change an on-chain vault. `POST /v1/credentials/:id/revoke` is self-scoped and makes subsequent requests with that robot key return `401`.
