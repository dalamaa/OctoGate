# OctoGate

**More strategies. More freedom. One platform.**

OctoGate is an owner-controlled X Layer portfolio for independent spot trading robots. It is for traders who want to experiment with multiple compatible strategies without juggling separate capital, permissions and activity, and for developers who want to keep their own strategy and transaction signer. Each robot uses an isolated vault, scoped credential and executor; the owner sets supported financial boundaries and can revoke access or withdraw. TapeOut Breaker #17 makes a consequential cross-robot entry decision before genuine Uniswap V3 execution.

**Explore freely. Automate confidently. Stay in control.**

**Yours is to define the rules. Ours is to make it happen.** Customers choose compatible strategies and capital allocations; OctoGate remains strategy-agnostic. The customer value is freedom to experiment with one place to manage independent capital, supported permissions and activity. Protections help manage exposure but cannot guarantee profits or prevent all market losses. A large number of small robot allocations is a design ambition, not a verified capacity or cost promise.

For robot developers: **Build the strategy. We'll handle the infrastructure.** OctoGate is not a trading bot, AI agent platform, strategy marketplace or promise of returns.

Explore the [public application](https://octogate.penipex.com), [interactive demo](https://octogate.penipex.com/demo), [mainnet and TapeOut evidence](https://octogate.penipex.com/evidence), and [technical evaluation](https://octogate.penipex.com/evaluation). Watch the [final V4 demonstration video (2:24.20)](https://youtu.be/v2EjqGCWVhw). This is the [canonical public GitHub repository](https://github.com/milinames/OctoGate). For technical review: [architecture](ARCHITECTURE.md), [mainnet evidence ledger](MAINNET_DEMONSTRATION_EVIDENCE.md), [capability matrix](CAPABILITY_MATRIX.md), [TapeOut trust decision](TAPEOUT_TRUST_DECISION.md), and [developer integration examples](examples/robots/README.md).

```text
Owner wallet ──signs setup, controls, funding, withdrawals──> PortfolioController
                                                         ├─ Atlas vault ─ Atlas executor
                                                         ├─ Nova vault  ─ Nova executor
                                                         └─ Orion vault ─ Orion executor
Standalone robot ─scoped API─> Fastify/PostgreSQL ─prepares & reconciles─> signed transaction
RobotVault ─entry authorization─> genuine TapeOut Breaker #17 ─allow/deny─> Uniswap V3 swap or revert
```

The server neither holds owner/executor keys nor broadcasts. TapeOut decides the Breaker entry signal; OctoGate contracts independently enforce executor scope, vault isolation, assets, configured venue, amount, pause/exit and owner-only withdrawal. For a conflicting Nova entry, a [failed mainnet receipt](https://www.oklink.com/x-layer/evm/tx/0xedafd8c929370c91b0db83aa628d86ed3f616a4dc28f34efc9c024f21b2e55f0) proves the revert, while a **separate deterministic previous-block replay** shows `step(17, 0x00, 0x0c) → deny 0x00`, then `PolicyDenied()` before the router. The receipt alone cannot reveal the discarded internal circuit output.

To review without funds: (1) use the [browser-only Alex demo](https://octogate.penipex.com/demo) to follow the $6,000 guided journey through the eight-section workspace, connect another simulated robot, review allocation/recovery, set robot-specific protections, create Global automation rules, and test actual browser-local order decisions; (2) compare the [historical mainnet receipts](https://octogate.penipex.com/evidence) for Atlas’s swap, Nova’s denied entry, Orion’s independent swap, Atlas’s deactivation and Nova’s later swap; (3) reproduce the denial with the [ledger’s replay procedure](MAINNET_DEMONSTRATION_EVIDENCE.md#tapeout-decision-evidence); (4) inspect or run the [three standalone robot examples](examples/robots/README.md). The demo’s calendar, market, performance and action-request rules are **not** deployed mainnet controls. Atlas, Nova and Orion were OctoGate reference integrations, **not independent commercial products**. All three proof vaults are now empty and executors revoked.

## Current milestone

The release has separate experiences: a browser-local [guided and freely explorable simulation](https://octogate.penipex.com/demo), the persisted API sandbox in the application, the authenticated owner application, a read-only [historical mainnet evidence page](https://octogate.penipex.com/evidence), and a [read-only evaluation guide](https://octogate.penipex.com/evaluation). In the application sandbox, common protections live in each robot's settings; Global automation has its own rule editor and owner-set test conditions. Those persisted settings affect actual simulated `/v1/orders` decisions. The public `/demo` is a separate browser-local visitor experience with a focused section navigation: individual protections and Global automation rules now affect its own simulated order check, while scenario previews leave saved balances unchanged. Browser-local settings do not govern API sandbox or live executor calls. Both simulated experiences offer five illustrated robot avatars and a separate review step before simulated allocations or recoveries. Neither is live on-chain automation. Accepted sandbox order requests do not invent fills or P&L; owner-entered simulated results drive loss examples. The owner application offers per-browser robot presentation preferences (avatar, description, tags); these do not rename on-chain IDs or synchronize across devices. Wallet mode uses explicit EIP-6963/legacy selection and strict chain-196 authentication. The historical chain-1952 testnet proof used synthetic components; fork tests are not live transactions. The bounded mainnet lifecycle is complete, but contracts are unaudited and the official TapeOut factory is unsealed with a documented implementation-provenance mismatch. Full real-OKX extension authentication, refresh and logout remain manual acceptance items. No paid service, customer traction, revenue or production-safety guarantee is claimed.

## Run locally

Public release: [https://octogate.penipex.com](https://octogate.penipex.com). The public instance uses X Layer mainnet chain 196 for authenticated wallet mode; wallet transactions remain user- or executor-signed, and server broadcasting is disabled. The separate public `/demo` does not call the API or blockchain.

Run the local demo API and dashboard:

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:3000`. Visitors can open `/demo` without a wallet; it is an isolated, simulated walkthrough. With injected EIP-1193 wallets, Connect wallet discovers EIP-6963 and legacy providers and asks the user to select one explicitly; the selected provider's chain ID is normalized and authenticated wallet mode is allowed only on the configured chain. Transactions are prepared by the server and confirmed/submitted only by the user's wallet.

By default, local state uses atomic JSON snapshots under `backend/data/`. For a free local PostgreSQL 16 instance, set `OCTOGATE_DATABASE_URL`; demo state, wallet-session hashes, live robot registrations, prepared orders, idempotency keys, and reconciliation statuses then use durable PostgreSQL snapshots and survive API restarts. `npm run test:postgres` verifies this path against an isolated local cluster. Set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, `OCTOGATE_FACTORY_ADDRESS` and/or `OCTOGATE_CONTROLLER_ADDRESS`, plus the configured router/token addresses, before enabling wallet mode. The server does not store wallet private keys, seed phrases, or raw live robot credentials.

To run the contract proof with Foundry and the release compiler configuration in `foundry.toml`:

```bash
forge test --match-path contracts/test/PortfolioController.t.sol
```

The X Layer fork proof is read-only against the official RPC and runs only in a local fork:

```bash
forge test \
  --match-path contracts/test/fork/XLayerFork.t.sol \
  --fork-url https://rpc.xlayer.tech
```

The separate testnet deployment harness is synthetic and must never be pointed at mainnet. Consult the runbook and scope guards before any authorized network operation. The local sandbox labels its virtual figures; authenticated wallet mode reads owner-scoped live state rather than substituting those figures.

Repeatable no-broadcast acceptance scripts:

```bash
# Start the API in another terminal with a temporary state file.
OCTOGATE_STATE_FILE=/private/tmp/octogate-demo-state.json PORT=3000 npm start
node scripts/demo-three-robots.mjs

# Starts its own temporary API, checks security boundaries, then cleans up.
npm run test:security
npm run test:automation

# With a local PostgreSQL 16 cluster running:
OCTOGATE_DATABASE_URL=postgresql://localhost:5432/octogate npm run test:postgres

# Playwright Chromium desktop/mobile smoke test (no wallet or blockchain write).
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/octogate-playwright-browsers npm run test:browser

# Read-only Playwright smoke against the deployed public HTTPS URL.
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/octogate-playwright-browsers npm run test:browser:public

# Read-only X Layer mainnet dependency, liquidity, quote, gas, and trust probe.
npm run preflight:mainnet

# No-broadcast strategy/API integration smoke for Atlas, Nova and Orion.
npm run test:robots

# Generate a static frontend; set the API origin for a separately hosted backend.
OCTOGATE_API_ORIGIN=https://api.example npm run build:static
```

The local smoke and reference-robot tests above use only test credentials and no funded signer. The read-only preflight may query a live RPC but cannot broadcast. A prepared order is not an on-chain fill.

Wallet-mode API additions are documented in `backend/README.md` and `/v1/openapi.json`: nonce/signature authentication, authenticated live state, transaction preparation, one-time robot credential registration/rotation/revocation, independent robot swap preparation, transaction-hash attachment, and read-only reconciliation. A prepared transaction is not a confirmed transaction; the robot or connected wallet must sign and submit it, then attach the resulting hash. The testnet-only `OCTOGATE_SYNTHETIC_V2_ROUTER=true` branch is reserved for the deployed V2-shaped mock router; live/mainnet preparation remains V3-only.

The competition release evidence is in [JUDGE_ACCEPTANCE.md](JUDGE_ACCEPTANCE.md), the ready-to-review [SUBMISSION_PACKAGE.md](SUBMISSION_PACKAGE.md), the TapeOut trust decision is in [TAPEOUT_TRUST_DECISION.md](TAPEOUT_TRUST_DECISION.md), the future mainnet procedure is in [MAINNET_RELEASE_RUNBOOK.md](MAINNET_RELEASE_RUNBOOK.md), and standalone external robot references are in [examples/robots/README.md](examples/robots/README.md). Public hosting limits and the zero-cost deployment boundary are documented in [PUBLIC_DEPLOYMENT.md](PUBLIC_DEPLOYMENT.md).

The exact current-feature boundary is in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md), the evidence-based commercial model is in [COMMERCIAL_READINESS.md](COMMERCIAL_READINESS.md), official event requirements are tracked in [COMPETITION_COMPLIANCE.md](COMPETITION_COMPLIANCE.md), and the consolidated release decision is in [FINAL_READINESS_REPORT.md](FINAL_READINESS_REPORT.md). Planned controls are not advertised as implemented live features.

The managed VPS procedure, including HTTPS, Compose updates, backups, recovery, and rollback, is documented in [deploy/VPS_DEPLOYMENT.md](deploy/VPS_DEPLOYMENT.md).

## Read first

- [AGENTS.md](AGENTS.md) — permanent project instructions
- [PRODUCT.md](PRODUCT.md) — positioning, workflows, MVP, and scope
- [UI_UX.md](UI_UX.md) — page structure and interaction states
- [ARCHITECTURE.md](ARCHITECTURE.md) — proposed technical design and API contracts
- [POLICIES.md](POLICIES.md) — financial control model and precedence
- [TEST_PLAN.md](TEST_PLAN.md) — proofs and acceptance tests
- [RESEARCH.md](RESEARCH.md) — verified findings, probes, and blockers
- [PROGRESS.md](PROGRESS.md) — continuation log and next action

## Proposed stack

Fastify + TypeScript, HTML/CSS/vanilla JavaScript, PostgreSQL + Drizzle, Viem, Solidity, Foundry/Anvil, and a replaceable OKX DEX/direct-router adapter. These choices remain subject to the validation gates in `RESEARCH.md`.

## Evidence status

X Layer mainnet RPC identity, TapeOut trust state, Breaker vectors, and Uniswap V3 execution were verified by read-only probes and fork tests, then the bounded genuine mainnet lifecycle produced the receipts recorded in [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md). Historical testnet executor submission used explicitly synthetic policy/router components. OKX DEX aggregator credentials remain unavailable, but the genuine demonstration used direct Uniswap integration and did not need them. PostgreSQL persistence and reconciliation are deployed on the VPS. No further mainnet broadcast is authorized. See [PROGRESS.md](PROGRESS.md) for current evidence boundaries.
