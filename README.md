# OctoGate

**Your robots. Your capital. Your rules.**

OctoGate is robot-agnostic authorization, capital-management and financial-control infrastructure for independent trading strategies on X Layer. Bring compatible robots from different developers into one portfolio, give each one isolated capital and explicit boundaries, and retain ownership, visibility, pause authority and withdrawals.

**Bring your robots. Let them do their thing. You stay in control.**

For robot developers: **Build the strategy. We'll handle the infrastructure.** Your process keeps its strategy logic and signer. OctoGate provides scoped authorization, isolated custody, transaction preparation and reconciliation. It is not a trading bot, AI agent platform or strategy marketplace, and robots do not need to be AI-powered.

## Current milestone

The zero-budget MVP now has two explicit paths. Demo mode remains no-broadcast and uses seeded local data for visitors without a wallet. Wallet mode adds EIP-1193 connection, X Layer chain switching, replay-protected wallet-signature sessions, authenticated on-chain portfolio reads, owner-signed transaction preparation for portfolio/vault/fund/control operations, one-time hashed live robot credentials, independent robot swap transaction preparation, and receipt attachment/reconciliation. The contracts include a user-owned `PortfolioFactory`, `PortfolioController`, and isolated `RobotVault`s. Genuine OrderGuard Breaker circuit 17 and Uniswap V3 execution remain proven on a disposable X Layer mainnet fork; the X Layer testnet workflow is explicitly synthetic because the pinned mainnet OrderGuard processor is not deployed at its testnet address. An authorized chain-1952 factory/portfolio deployment and owner-offline synthetic executor receipt are recorded in `PROGRESS.md`. OctoGate's server never stores wallet private keys and never broadcasts on a user's behalf. No mainnet transaction has been broadcast and no production-readiness or audit claim is made.

## Prototype

Public release: [https://octogate.penipex.com](https://octogate.penipex.com). The public instance is a managed-VPS testnet/demo deployment; wallet transactions remain user- or executor-signed, and server broadcasting is disabled.

Run the local demo API and dashboard:

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:3000`. Without a browser wallet, the page stays in clearly labelled demo mode. With injected EIP-1193 wallets, Connect wallet discovers EIP-6963 and legacy providers and asks the user to select one explicitly; the selected provider's chain ID is normalized and authenticated wallet mode is allowed only on the configured chain. Transactions are prepared by the server and confirmed/submitted only by the user's wallet.

By default, local state uses atomic JSON snapshots under `backend/data/`. For a free local PostgreSQL 16 instance, set `OCTOGATE_DATABASE_URL`; demo state, wallet-session hashes, live robot registrations, prepared orders, idempotency keys, and reconciliation statuses then use durable PostgreSQL snapshots and survive API restarts. `npm run test:postgres` verifies this path against an isolated local cluster. Set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, `OCTOGATE_FACTORY_ADDRESS` and/or `OCTOGATE_CONTROLLER_ADDRESS`, plus the configured router/token addresses, before enabling wallet mode. The server does not store wallet private keys, seed phrases, or raw live robot credentials.

To run the contract proof locally with the disposable Foundry installation used for this investigation:

```bash
/private/tmp/octogate-foundry/bin/forge test \
  --use /private/tmp/octogate-foundry/bin/solar \
  --match-path contracts/test/PortfolioController.t.sol
```

The X Layer fork proof is read-only against the official RPC and runs only in a local fork:

```bash
/private/tmp/octogate-foundry/bin/forge test \
  --use /private/tmp/octogate-foundry/bin/solar \
  --match-path contracts/test/fork/XLayerFork.t.sol \
  --fork-url https://rpc.xlayer.tech
```

The testnet-only deployment script is explicit and synthetic; it requires a funded testnet wallet and must never be pointed at mainnet:

```bash
ETH_PASSWORD='your-keystore-password' \
DEPLOYER_ADDRESS='0x...' \
/private/tmp/octogate-foundry/bin/forge script contracts/script/DeployTestnet.s.sol:DeployTestnet \
  --use /private/tmp/octogate-foundry/bin/solar \
  --rpc-url https://testrpc.xlayer.tech/terigon \
  --keystore /path/to/testnet-only-keystore --password-file /path/to/password \
  --broadcast --non-interactive
```

The prototype covers Landing, Portfolio, Robots, Robot details, Controls, Funds, Activity, and Developers. All figures are labelled simulation data.

Repeatable no-broadcast acceptance scripts:

```bash
# Start the API in another terminal with a temporary state file.
OCTOGATE_STATE_FILE=/private/tmp/octogate-demo-state.json PORT=3000 npm start
node scripts/demo-three-robots.mjs

# Starts its own temporary API, checks security boundaries, then cleans up.
npm run test:security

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

Both scripts use only local demo credentials and simulated orders. They do not use a signer, RPC write client, testnet funds, or a live provider.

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

X Layer mainnet RPC identity, TapeOut factory presence and current unsealed trust state, all 32 Breaker input/state combinations, and genuine Uniswap V3 execution are verified by read-only probes and a disposable fork test. Wallet authentication, testnet executor submission, receipt reconciliation, and owner withdrawal are verified on X Layer chain 1952 using the explicitly synthetic policy/router deployment. OKX DEX credentials remain unavailable, so the aggregator path and any mainnet broadcast remain unverified and unauthorized. PostgreSQL persistence and read-only receipt reconciliation are verified against a free isolated local PostgreSQL 16 cluster. See [COST_FEASIBILITY.md](COST_FEASIBILITY.md) and [PROGRESS.md](PROGRESS.md) for evidence and boundaries.
