# OctoGate

**Your robots. Your capital. Your rules.**

OctoGate is a proposed execution and trade-management layer for independent trading robots on X Layer. Traders get one portfolio view and granular controls; developers get a scoped execution API instead of rebuilding accounts, permissions, reconciliation, and policy enforcement.

## Current milestone

The zero-budget MVP vertical slice is functional locally, on a disposable X Layer mainnet fork, and on X Layer testnet. It includes a user-owned `PortfolioController`, three isolated `RobotVault` contracts, exhaustive live OrderGuard Breaker circuit 17 tests, a genuine Uniswap V3 fork swap, durable demo controls, and read-only contract-state reconciliation. The testnet deployment is explicitly synthetic because the mainnet OrderGuard processor is not deployed at its pinned address on testnet. No mainnet transaction has been broadcast and no production-readiness or audit claim is made.

## Prototype

Run the local demo API and dashboard:

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:3000`. The page is explicitly marked demo/simulated; its order controls never broadcast.

The demo API persists state to `backend/data/state.json` by default (or `OCTOGATE_STATE_FILE`). Owner-scoped control writes use the demo-only `demo_owner_key`; robot order credentials remain independently scoped. Set `OCTOGATE_CHAIN_ID`, `OCTOGATE_RPC_URL`, and `OCTOGATE_CONTROLLER_ADDRESS` to expose a read-only deployed controller in the dashboard.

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
```

Both scripts use only local demo credentials and simulated orders. They do not use a signer, RPC write client, testnet funds, or a live provider.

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

X Layer mainnet RPC identity, TapeOut factory presence and current unsealed trust state, all 32 Breaker input/state combinations, and genuine Uniswap V3 execution are verified by read-only probes and a disposable fork test. The testnet receipt proof is synthetic and separately labelled. OKX DEX credentials remain unavailable, so the aggregator path and any mainnet broadcast remain unverified and unauthorized. See [COST_FEASIBILITY.md](COST_FEASIBILITY.md) for the measured gas ledger and [PROGRESS.md](PROGRESS.md) for blockers.
