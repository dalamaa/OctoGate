# OctoGate architecture

## Status

The MVP vertical slice is functional for local demo, disposable X Layer mainnet fork, and an explicitly synthetic X Layer testnet deployment. Production execution remains gated by audit, production database migration, and an authorized mainnet operating decision.

## Recommended shape

Use a modular monolith with one Fastify process for HTTP/webhooks, one persistent execution worker in the same codebase, PostgreSQL with Drizzle, Viem for EVM reads/writes, and a replaceable DEX execution adapter. The web layer calls application services; it does not contain policy, account, or order logic.

```text
Robot / trader wallet
        |
Fastify API + webhook ingress
        |
Application services
  |       |        |
Policy  Orders   Portfolio ledger
  |       |        |
TapeOut  Execution adapter ---- OKX DEX API or verified router
  |       |        |
Managed robot vaults on X Layer
        |
PostgreSQL snapshots, orders, events, reconciliations
```

## Account ownership and isolation

The implemented MVP contract model is a user-owned `PortfolioFactory`/`PortfolioController` pair. The factory maps one wallet to one controller; the controller creates one `RobotVault` per robot. Each vault has an immutable controller/user relationship, allowed token and router sets, order limits, a TapeOut processor reference, and explicit methods for quote-shaped swaps, deposits, withdrawals, and recovery. The executor can request an authorized action but cannot withdraw arbitrary assets, call arbitrary contracts, or access a different vault. See `contracts/src/PortfolioFactory.sol`, `contracts/src/PortfolioController.sol`, and `contracts/src/RobotVault.sol`.

The controller retains user recovery and withdrawal rights. Robot credentials identify one vault only. The contracts reject cross-vault references, arbitrary target calls, unsafe approvals, and unauthorized transfers. The controller/vault isolation and policy path are now proven by local tests and a disposable X Layer fork; this remains an MVP proof, not an audit.

TapeOut ERC-6551 containers are useful as a reference for deterministic account identity, but they are not automatically a safe robot-custody design. The MVP does not open a container and does not require BEM, transistors, or a paid circuit. It calls the existing OrderGuard processor directly from the vault's state-changing swap path.

### Implemented contract boundary

- `PortfolioController` stores the robot registry, executor scopes, active/conflict mapping, global pause, and user-owned reserve withdrawal methods.
- `PortfolioFactory` creates a controller owned by `msg.sender`, rejects a second portfolio for the same wallet, and never custodies funds.
- `RobotVault` stores one robot's assets and permissions. It exposes only an exact-input, two-token path through a user-approved router; there is no arbitrary target/call method.
- `RobotVault.executeSwapV3` adds a narrow Uniswap `SwapRouter02`-compatible exact-input single-hop path with an explicit pool fee. The live X Layer mainnet fork proves it against the documented router and a live WOKB/USDT0 pool.
- `RobotVault.executeSwap` calls OrderGuard Breaker circuit 17 with `0x04` for an ordinary attempt and `0x0c` when the controller's configured conflicting robot is active. A malformed, reverted, or zero-output policy call fails closed.
- The user can withdraw from each vault even when entry execution is paused. An executor may use `exitOrder` only when global pause, vault pause, or vault exit-only mode is already active; the owner can use it directly. This prevents an executor from self-labelling an entry as an exit to bypass policy.
- The controller passes only the selected vault; the selected vault never reads or spends another vault's balance.
- `RobotVault.wrapNative` is a user-only, approved-token WOKB-style deposit helper; it is not an arbitrary external call.

The live processor's factory is unsealed, and the current read also fails the TAP-10 seal conditions: the factory owner is non-zero, the factory implementation slot is not the listed seal implementation, and the circuit beacon owner is not the factory. A production deployment therefore needs a pinned processor/circuit review, router adapter review, formal threat model, and audit.

## Components

- `api`: Fastify routes, auth, idempotency, validation, and OpenAPI.
- `domain`: order, policy, allocation, account, and lifecycle services with no Fastify imports.
- `persistence`: `backend/src/persistence/state-store.ts` provides a PostgreSQL snapshot repository for the modular monolith when `OCTOGATE_DATABASE_URL` is set, with atomic JSON snapshots as the dependency-free local fallback. PostgreSQL mutations use `SELECT ... FOR UPDATE` row locks through `update()`, so live credential/order/idempotency changes from concurrent processes do not overwrite one another; JSON remains a single-process fallback. Demo controls, wallet-session hashes, live credentials, prepared orders, idempotency keys, and reconciliation statuses use separate logical rows and survive restarts. This is a zero-budget persistence bridge, not an audited multi-instance production database schema; Drizzle migrations, normalized accounting tables, audit events, and chain-reorg handling remain hardening work.
- `policy`: policy normalization, priority/conflict detection, TapeOut input encoding, and decision provenance.
- `execution`: quote, allowance, transaction construction, submission, confirmation, and reconciliation.
- `adapters/xlayer`: chain config plus a read-only controller/vault state reader used by `/v1/contract-state` and the dashboard when `OCTOGATE_CONTROLLER_ADDRESS` is configured.
- `adapters/dex`: interface with an OKX DEX API implementation and a direct-router implementation only after verification.
- `worker`: durable queue table, bounded concurrency, backoff, and unknown-status resolution.
- `web`: vanilla HTML/CSS/JS prototype now; production UI may stay framework-free unless a demonstrated need appears.

## Simulated rule composition boundary

The public `/demo` and authenticated application sandbox use explicit rule-wide `AND`/`OR` composition. A rule stores its affected robot IDs separately from each condition's monitored robot ID, so a persisted rule can observe Atlas while restricting Nova. The public demo derives browser-local robot facts from its recorded simulated outcomes, allocations and owner-entered spending observations. The API sandbox derives the equivalent facts from its persisted simulated ledger at evaluation time: capital, capital percentage, loss from starting capital, consecutive losses, daily/weekly loss, daily/weekly spending and drawdown. Calendar, market, portfolio and active-state observations remain separate supported condition sources.

Nested groups and mixed operator precedence are intentionally not represented. This keeps the stored rule model and evaluator deterministic and comprehensible; the builder exposes only the implemented rule-wide `AND`/`OR` selector. All of these rules remain sandbox/demo authorization decisions. They are not passed to the live controller, vault or TapeOut path, and they do not authorize signing, fills, position closure or notification delivery.

## Wallet and live transaction boundary

The browser uses an EIP-1193 provider for account access, X Layer chain switching, personal-sign authentication, and user-confirmed transaction submission. `WalletSessionStore` issues a short-lived nonce, recovers the signer, consumes the nonce exactly once, stores only a SHA-256 session-token hash, and persists expiry metadata. The frontend treats an authenticated wallet session and live portfolio hydration as separate states: a valid session remains connected even when no owner portfolio is discovered yet. A wallet session authenticates owner reads and transaction preparation; it does not authorize a transaction by itself.

Wallet discovery uses EIP-6963 announcements first and legacy injected objects as a fallback, but selection is always explicit. The dashboard does not prefer OKX or infer a replacement provider. The selected provider object and its EIP-6963 UUID are page-lifetime identities attached to the current authentication and transaction sequence; neither is persisted across reloads. Session restoration treats persisted `rdns`/source/brand metadata only as a discovery hint, requires exactly one current-page match, and then authenticates that match through its exposed account, `eth_chainId`, and the backend session. Multiple stable-hint matches require explicit selection and receive no RPC calls beforehand. The global announcement listener is installed before provider requests and remains active for the page lifetime. A bounded discovery timeout enters a retryable restore-deferred state and never restores through another provider or clears the session merely because the provider is late. Transient provider/API failures and empty account results during restoration remain retryable; 401 expiry/revocation, a confirmed active account mismatch, and explicit logout remain fail-closed. `eth_chainId` is authoritative for chain validation, while `net_version` is diagnostic-only because some provider adapters fail that optional method. Sanitized diagnostic events may persist in a dedicated local-storage ring buffer; authentication tokens remain in session storage.

`LiveTransactionService` encodes only known factory/controller/vault/ERC-20 methods. It validates the configured controller owner, factory discovery, robot vault, configured asset registry, configured Uniswap V3 router, withdrawal destination, integer amounts, and action-specific limits before returning `{ from, to, data, value }`. The browser or an independent robot executor then submits that exact request through its own wallet. The OctoGate server has no signer and `serverBroadcastEnabled` remains false.

Live robot credentials are issued once by the owner after a vault exists. `LiveRobotRegistry` stores only a credential hash and maps the credential to one controller/robot/vault/executor scope. A live robot can prepare a direct Uniswap V3 `executeSwapV3` call with its own executor as `from`, attach the transaction hash it submitted, and read its own prepared order. For the explicitly synthetic chain-1952 mock router only, `OCTOGATE_SYNTHETIC_V2_ROUTER=true` selects the existing V2-shaped `executeSwap` surface so prepared calldata is executable by that deployed test fixture. Mainnet/live mode remains V3-only. The opt-in `LiveReconciliationWorker` only reads receipts and moves durable records to `pending`, `confirmed`, `failed`, or `unknown`; it persists gas metadata, the expected-vault `SwapExecuted` fill, and post-receipt token balances; it never retries or rebroadcasts an unknown transaction.

## Order execution flow

1. Authenticate the robot credential and resolve exactly one robot account.
2. Persist the request with an idempotency key and return `received`.
3. Validate supported parameters, expiry, asset allowlist, side, amount, and account state.
4. Evaluate inexpensive portfolio and robot policies.
5. Build authoritative inputs from persisted balances, holdings, weekly starting equity, and current quote—not robot-supplied financial facts.
6. Evaluate the TapeOut policy in the same intended transaction path as the vault action, or fail the proof gate and do not claim on-chain enforcement.
7. Retrieve a fresh quote only after preliminary rejection checks. Enforce slippage, minimum output, deadline, and refund handling.
8. Persist transaction intent before broadcast where technically possible.
9. Submit through the selected adapter, then reconcile `submitted`, `pending`, `confirmed`, `failed`, `expired`, or `unknown`.
10. Update account snapshots, holdings, equity, events, and webhooks after receipt confirmation.

## Database model

Core tables: `users`, `wallets`, `robot_accounts`, `robot_credentials`, `vaults`, `asset_registry`, `account_snapshots`, `holdings`, `equity_snapshots`, `allocations`, `policies`, `policy_versions`, `policy_events`, `orders`, `order_attempts`, `transactions`, `webhook_deliveries`, and `reconciliation_runs`.

Important fields include chain ID, contract address, vault ID, reference value, decimals, source timestamps, block number, transaction hash, nonce, idempotency key, external order reference, policy decision, decision inputs hash, and last reconciliation time.

## API contracts

All routes are versioned under `/v1`; robot data uses scoped bearer credentials and control writes use the portfolio-owner credential.

```text
GET  /v1/account
GET  /v1/account/equity
GET  /v1/account/balances
GET  /v1/account/holdings
GET  /v1/markets
GET  /v1/permissions
GET  /v1/controls
POST /v1/orders                 Idempotency-Key required
GET  /v1/orders/:orderId
PUT  /v1/robots/:robotId/controls       portfolio-owner credential
PUT  /v1/cross-robot/controls           portfolio-owner credential
PUT  /v1/portfolio/controls             portfolio-owner credential
POST /v1/demo/robots/:robotId/active   demo owner credential only
GET  /v1/contract-state                 configured X Layer RPC, read-only
GET  /v1/config                         wallet/network configuration, no secrets
POST /v1/auth/nonce                     wallet sign-in challenge
POST /v1/auth/verify                    recover signer and create session
GET  /v1/auth/session                   read current session
POST /v1/auth/logout                    revoke current session
GET  /v1/live/portfolio                 owner-checked on-chain state
POST /v1/live/transactions/prepare      owner-signed transaction preparation
GET  /v1/live/transactions/:hash        owner-associated receipt read
GET  /v1/live/robots                    list live robot registrations
POST /v1/live/robots                    issue one-time scoped robot credential
POST /v1/live/orders/prepare            independent robot swap preparation
POST /v1/live/orders/:id/transaction    attach robot-submitted hash
GET  /v1/live/orders/:id                scoped prepared-order status
POST /v1/webhooks/test
POST /v1/credentials/:id/revoke
```

`POST /v1/orders` accepts `asset`, `side`, exactly one of `quantity` or `quoteAmount`, `slippageBps`, `expiry`, `externalOrderRef`, and optional supported adapter parameters. Unsupported parameters return an explicit error. Responses include `orderId`, `status`, `accountId`, `receivedAt`, and when available `transactionHash` and `explorerUrl`.

## TapeOut integration

TapeOut is a policy-evaluation dependency, not a substitute for Solidity custody controls. The circuit receives encoded, authoritative facts derived by the controller/vault path. The contract must deny on malformed, stale, unexpected, or false-shaped results. The proof gate is: a permitted order passes through the real X Layer TapeOut processor, while a prohibited order reverts or returns an enforced deny before swap execution.

The public `/demo` conditional-rule laboratory remains a separate browser-local visitor experience. The authenticated application's persisted API sandbox now has two distinct simulated control scopes: individually optional robot settings and owner-configured Global automation. The backend evaluates both on the actual `/v1/orders` sandbox path; no sandbox rule authorizes a live vault call. Common per-robot controls cover capital floors, maximum trade size, spending/frequency windows, UTC days/hours, allowed assets/venues, exit-only, and loss thresholds based on explicitly owner-entered simulated realized outcomes. Global automation supports targeted/all-robot AND/OR `deny` and `only-if` conditions, plus close/notification **requests**. Owner-set market and weekly-return scenario values expire after five minutes. An `ONLY IF` rule fails closed when its required data is stale or unavailable; an allow never overrides independent amount, balance, asset, pause, exit or revocation checks. A market-triggered close is recorded only as a request, not a confirmed position closure. Moving any such condition into live mode requires a non-bypassable enforcement path, trusted data source/freshness and execution/reconciliation design review; no new contract path is authorized by the sandbox.

Sandbox accounting: an allowed order is a simulated request, not a fill; it does not move capital or create P&L. Its notional counts toward the robot's daily/weekly spending and frequency windows. The owner may enter a clearly labeled simulated realized outcome to exercise loss controls. Starting capital is the robot's net allocated contributions; deposits/withdrawals adjust that reference, while outcomes do not. Peak equity is adjusted for contributions/withdrawals to avoid treating cash flow as performance. UTC daily windows start at 00:00; weekly windows start Monday 00:00. A non-loss outcome resets a consecutive-loss streak. Existing historical sandbox fixtures are preserved. None of this constitutes verified live loss accounting.

The exact implemented path is:

```mermaid
flowchart LR
  R[Robot credential] --> A[Fastify demo/API boundary]
  A --> C[PortfolioController.executeSwap or executeSwapV3]
  C --> V[Selected RobotVault only]
  V --> P[OrderGuard processor 0x57F3...A355\nCircuit 17 step]
  P --> D{One-byte output LSB = allow?}
  D -->|deny / malformed / revert| X[Revert before router call]
  D -->|allow| S[Approved exact-input router\nV2-shaped or SwapRouter02 V3]
  S --> V
```

`PortfolioController` derives `otherRobotActive` from its owner-configured `conflictOf` mapping and passes it to the selected vault. `RobotVault` encodes Breaker #17's LSB-first inputs as `0x04` for an ordinary attempt (`attempt=1`) and `0x0c` for an attempt with a configured active conflict (`attempt=1, suspect=1`). It supplies the stored one-byte policy state, defaults an empty state to `0x00`, calls `step{gas: 350_000}(17, state, inputs)`, requires exactly one state byte and one output byte, accepts only output bit 0 set, and stores the returned state only after the allow result. After a permitted TapeOut result, the vault independently rejects `otherRobotActive` before the router call; this prevents a changed valid policy result from overriding an owner-configured conflict rule. The normal state-changing entry path therefore makes the live processor part of the same transaction that can call the router while retaining an independent financial guard. Exit orders deliberately skip this entry check only when the controller's pause/exit-only boundary permits the executor; the user retains direct withdrawal rights.

Current findings: the official X Layer TapeOut factory is deployed at `0x1f09daefa827f02CBb40967cc91b259763760761`. A 2026-11-29 read-only probe returned `isSealed() = false`, factory owner `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`, factory ERC-1967 implementation slot `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`, circuit-beacon owner `0x0000000000000000000000000000000000000000`, and beacon implementation `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`. TAP-10's owner-only `upgradeToAndCall` remains available while the factory is unsealed. These values do not satisfy the TAP-10 seal test (which expects the listed factory implementation and the beacon owned by the factory), so the factory, beacon, processor behavior, and circuit behavior are not immutable trust anchors.

This creates a specific security boundary: OctoGate pins a processor address and circuit ID, not a permanent implementation/code hash. A future valid-but-changed `step` result could change authorization semantics without producing malformed output; fail-closed decoding and the independent conflict guard reduce the blast radius but cannot prove that a changed valid circuit still means Breaker #17. `scripts/mainnet-preflight.mjs` now records the factory seal, ERC-1967 implementation slot, beacon owner/implementation, processor/factory/beacon code hashes, circuit metadata, vectors, and liquidity, and remains nonzero until the required values are pinned and the factory is sealed. Before any production authorization, review those values at one pinned block. The testnet has no bytecode at the pinned TapeOut factory or processor address, so its deployed policy is synthetic and cannot be called genuine TapeOut enforcement.

## External dependencies

- X Layer mainnet chain ID 196, official RPC endpoints, and OKB gas.
- TapeOut X Layer factory/processor contracts and live ABI/source.
- OKX DEX API credentials and documented quote/swap endpoints, or a verified direct X Layer router.
- Wallet provider compatible with EIP-1193.
- PostgreSQL and a migration/deployment environment.
- Optional monitored RPC provider for production traffic; never assume public RPC limits are sufficient.

## Security boundaries

The browser never receives DEX API secrets, robot private keys, or server signing keys. Demo mode retains the literal `demo_owner_key` only as an explicitly labelled local fixture. Wallet mode uses nonce-bound signature sessions and user-confirmed EIP-1193 transactions. Live robot credentials are hash-only on the server and scoped to one controller/robot/vault/executor. The server prepares calls but does not submit them. Contracts validate chain, vault, token, amount, policy result, deadline, min output, and caller role. Withdrawals are user-authorized and cannot be initiated by a robot credential.

## Caching and reconciliation

Cache token metadata, market metadata, shared prices, and chain configuration with explicit freshness. Store account snapshots and equity history in PostgreSQL; write a snapshot every 30–60 minutes and after relevant events. Use bounded RPC concurrency, batching, request deduplication, and backoff. Reconcile pending/unknown transactions on a schedule and before any retry. Dashboard reads never block the execution worker.

## Decisions and alternatives

- Modular monolith over microservices: fits the timebox and keeps execution auditable.
- Custom per-robot vaults over shared executor custody: strongest fit for capital isolation and recovery.
- OKX DEX adapter remains available for authenticated aggregation; the direct-router adapter is now verified on the X Layer mainnet fork using Uniswap V3 `SwapRouter02`.
- PostgreSQL is the preferred local persistence path when a free local server is available. Row-locked snapshot updates, restart recovery, concurrent live order idempotency, and reconciliation are covered by `npm run test:postgres`; the read-only worker persists `confirmed`, `failed`, `pending`, and `unknown` states without retrying unknown transactions, together with fill and post-receipt balance metadata. The JSON repository remains the zero-dependency fallback. This bridge still needs schema-level migrations, audit events, credential encryption, normalized accounting, backoff/observability, and chain-reorg handling before production use. The dashboard surfaces explicitly labelled live contract state for verification; production dashboards should consume reconciled snapshots rather than block on RPC calls.
- The sandbox extends that JSON bridge with a virtual reserve ledger, robot registration records, capital/order activity, and recorded equity snapshots. Sandbox mutations are owner-fixture scoped, atomic at the state-file boundary, explicitly marked simulated, and never invoke an RPC or transaction signer. `/v1/dashboard` reads the persisted state; live contract verification is opt-in through `/v1/contract-state` or the dashboard's explicit `includeContractState=true` query.
- The local testnet default is chain 1952 and points at the existing synthetic deployment only when no overrides are provided. Its OGIN/OGOUT token labels and mock router are testnet fixtures, not WOKB/USDT0 or genuine TapeOut enforcement. The authorized factory/controller deployment and owner-offline synthetic executor receipt are recorded in `PROGRESS.md`; the server still never broadcasts on behalf of an owner or robot.
- Predefined policy templates over a generic rule editor: clearer, safer, and demoable.
