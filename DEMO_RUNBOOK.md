# OctoGate repeatable demo runbook

This runbook is deliberately no-broadcast. It demonstrates the product boundary in the local API, then points to the separate read-only/fork and synthetic-testnet evidence. It does not spend OKB or require a private key.

## 1. Run the local product demo

From the repository root:

```bash
npm install
OCTOGATE_STATE_FILE=/private/tmp/octogate-demo-state.json PORT=3000 npm start
```

In a second terminal:

```bash
node scripts/demo-three-robots.mjs
npm run test:security
```

The three-robot script shows:

1. One portfolio owner and three independent robot credentials (`Atlas`, `Kestrel`, `Northstar`).
2. Three separate account reads and three different strategy references submitted by the robots; OctoGate does not choose the strategy.
3. A cross-robot rule that denies Kestrel while Atlas is active.
4. A cross-vault order read returning `404` to the wrong robot credential.
5. An owner pause that rejects a new Northstar entry while a risk-reducing exit remains accepted.
6. Credential revocation followed by `401` on the revoked credential.

Every response is marked `simulated: true` and `broadcast: false`. The seeded demo keys are examples only and must never be used as production credentials.

Open `http://127.0.0.1:3000` for the dashboard. Controls persist through the local JSON snapshot. Pause/resume and revoke are functional within this local demo; wallet, deposit, withdrawal, and connection panels are explicitly previews and do not claim a transaction or account was created.

## 2. Run the contract proofs

The disposable Foundry installation used for this workspace is outside the repository:

```bash
/private/tmp/octogate-foundry/bin/forge test \
  --use /private/tmp/octogate-foundry/bin/solar \
  --match-path contracts/test/PortfolioController.t.sol

/private/tmp/octogate-foundry/bin/forge test \
  --use /private/tmp/octogate-foundry/bin/solar \
  --match-path contracts/test/fork/XLayerFork.t.sol \
  --fork-url https://rpc.xlayer.tech
```

The local suite covers scoped executors, withdrawals, duplicate requests, deadlines, malicious/unapproved router behavior, malformed policy output, all 32 Breaker vectors, and exit-only behavior. The fork suite uses the live X Layer OrderGuard processor and a real Uniswap V3 `SwapRouter02` path in disposable local state. It does not broadcast.

## 3. TapeOut evidence and trust boundary

```mermaid
flowchart LR
  R[Independent robot] --> API[Scoped API credential]
  API --> C[PortfolioController]
  C --> V[Selected RobotVault]
  V --> T[Live X Layer OrderGuard processor\nBreaker circuit 17]
  T -->|one-byte allow| D[Approved direct router]
  T -->|deny, revert, malformed| X[No router call]
  D --> V
```

The vault calls `step(17, state, 0x04)` for a normal entry and `step(17, state, 0x0c)` when the configured conflicting robot is active. The fork test proves the real processor's output gates the real router call. It also tests every input byte `0x00`–`0x0f` for prior state `0x00` and `0x01`.

This is genuine TapeOut enforcement only in the disposable X Layer mainnet fork. It is not genuine TapeOut on testnet: the pinned processor and factory addresses have no bytecode on chain 1952, and the testnet deployment uses `MockTapeOut`.

The 2026-11-29 mainnet read-only trust probe returned:

- Factory `0x1f09daefa827f02CBb40967cc91b259763760761`: `isSealed() = false`.
- Factory owner: `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`.
- Factory implementation slot: `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`.
- Circuit beacon `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`: owner is zero; implementation is `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`.

Those values fail the TAP-10 seal conditions. While unsealed, the factory/circuit trust dependency can change the behavior of a valid circuit result. OctoGate's router/token allowlists, narrow calldata surface, deadlines, slippage checks, duplicate protection, fail-closed output shape checks, and user withdrawal rights remain independent defenses; they do not make TapeOut immutable or audited.

## 4. Testnet contract-state evidence

The already-authorized synthetic X Layer testnet deployment is read-only from the application:

| Component | Address |
|---|---|
| Controller | `0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09` |
| Synthetic policy | `0xEcb0BBCb25B107b764153fA23343caFdf868c850` |
| Vault 1 | `0x1f950A00fE381b6f8F38F21044B9F8e4905a023f` |
| Vault 2 | `0x73D17d86D5AC595D1F09Ea683dec958CbCE01bd1` |
| Vault 3 | `0x7cAb7480b7EC7a27Ba50F23697837fB43CAE979E` |

Configure `OCTOGATE_CHAIN_ID=1952`, the approved testnet RPC, and `OCTOGATE_CONTROLLER_ADDRESS` to exercise `GET /v1/contract-state`. This is contract-state reconciliation only; it does not enable a write path.

## 5. Environment labels

| Environment | What is real | What is not claimed |
|---|---|---|
| Local demo | API validation, persistence, scope, controls | No wallet, router, TapeOut, or transaction |
| X Layer mainnet fork | Live OrderGuard #17 and real Uniswap V3 contracts in local fork state | No mainnet transaction or finality |
| X Layer testnet | Authorized synthetic controller/vault addresses and receipts | Not genuine TapeOut; synthetic policy/router |

The current implementation intentionally stops before production PostgreSQL, durable transaction reconciliation, authenticated OKX aggregation, wallet signatures, audit, or any mainnet broadcast.
