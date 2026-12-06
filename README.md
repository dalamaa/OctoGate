# OctoGate

**More strategies. More freedom. One platform.**

OctoGate is a unified operating platform for independent automated trading strategies on X Layer. Bring compatible robots from different developers into one portfolio, experiment with different approaches, coordinate how they operate, and manage their independent capital and activity in one place.

**Explore freely. Automate confidently. Stay in control.**

For robot developers: **Build the strategy. We'll handle the infrastructure.** Your process keeps its strategy logic and signer. OctoGate provides scoped authorization, isolated custody, transaction preparation and reconciliation. It is not a trading bot, AI agent platform or strategy marketplace, and robots do not need to be AI-powered.

## Current milestone

The public release has three explicitly separated experiences: a browser-local, wallet-free [interactive Alex demo](https://octogate.penipex.com/demo) with simulated balances and decisions; the authenticated owner application; and a read-only [historical X Layer mainnet evidence page](https://octogate.penipex.com/evidence). Wallet mode supports explicit EIP-6963/legacy wallet selection, strict chain-196 authentication, owner-signed portfolio actions, scoped robot credentials, independent executor-signed transactions, and receipt reconciliation. A bounded owner-authorized demonstration deployed one `PortfolioFactory`, one `PortfolioController`, and three isolated `RobotVault`s, with genuine TapeOut Breaker #17 authorization and Uniswap V3 swaps. The separate chain-1952 historical testnet proof used synthetic policy/router components. The server stores no owner or executor private keys and never broadcasts. The contracts are unaudited; the official TapeOut factory remains unsealed with a documented provenance mismatch. See [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md) and [TAPEOUT_TRUST_DECISION.md](TAPEOUT_TRUST_DECISION.md).

## Prototype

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

The testnet-only deployment script is explicit and synthetic; it requires a funded testnet wallet and must never be pointed at mainnet:

```bash
ETH_PASSWORD='your-keystore-password' \
DEPLOYER_ADDRESS='0x...' \
forge script contracts/script/DeployTestnet.s.sol:DeployTestnet \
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

X Layer mainnet RPC identity, TapeOut trust state, Breaker vectors, and Uniswap V3 execution were verified by read-only probes and fork tests, then the bounded genuine mainnet lifecycle produced the receipts recorded in [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md). Historical testnet executor submission used explicitly synthetic policy/router components. OKX DEX aggregator credentials remain unavailable, but the genuine demonstration used direct Uniswap integration and did not need them. PostgreSQL persistence and reconciliation are deployed on the VPS. No further mainnet broadcast is authorized. See [PROGRESS.md](PROGRESS.md) for current evidence boundaries.
