# OctoGate backend MVP

This is a small Fastify/TypeScript vertical slice. It runs in explicit demo mode:

- demo credentials are scoped to one robot account;
- orders are validated, idempotent, policy-checked, and recorded in an atomic JSON snapshot (`backend/data/state.json` by default);
- owner-scoped routes modify individual, cross-robot, and portfolio-wide controls; robot credentials cannot modify those controls;
- `GET /v1/contract-state` reads a configured controller and its vaults from X Layer without writing; set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, and `OCTOGATE_CONTROLLER_ADDRESS`;
- no RPC write client, signer, OKX key, transaction broadcast, or purchase path is enabled;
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

The JSON store is the zero-dependency MVP persistence bridge; it is suitable for this single-process demo and is not a public multi-instance database. PostgreSQL/Drizzle, credential protection, durable transaction states, and a reconciliation worker remain the production migration target. No demo route broadcasts a transaction.

The `/v1/demo/robots/:robotId/active` route is owner-scoped even in demo mode. It changes the local robot operating state; it does not change an on-chain vault. `POST /v1/credentials/:id/revoke` is self-scoped and makes subsequent requests with that robot key return `401`.
