# OctoGate test plan

## Critical technical proofs

1. TapeOut: real X Layer processor evaluation from Solidity with known allow/deny vectors.
2. DEX: quote and swap calldata for a managed vault, including min output, deadline, slippage, and refund behavior.
3. Capital isolation: Robot A cannot access Robot B's vault; user recovery and withdrawals remain available.
4. Policy enforcement: allowed order passes; prohibited order cannot reach swap execution.
5. External integrations: two independent connection methods submit compatible orders with account-specific data.
6. API reliability: credential scope, idempotency, revoked keys, errors, and webhook delivery.
7. Valuation: supported asset prices, stale/unavailable prices, and correct equity baselines.

## Contract tests

- Unauthorized executor, user, and robot calls revert.
- Vault cannot call arbitrary targets or transfer other vault assets.
- Token allowlist, amount limits, deadlines, min output, and approved router checks hold.
- TapeOut malformed/deny/unexpected output fails closed.
- Nonce/idempotency protection prevents duplicate execution.
- User recovery and withdrawal path remains usable after pause.
- Cross-robot policy state changes are enforced on the affected vault.

### Completed local/fork proofs

- `contracts/test/PortfolioController.t.sol`: 16 passing tests for three distinct vaults, scoped executors, arbitrary robot IDs, all 16 Breaker inputs across both prior states, authorized swap routing, active-conflict denial before router call, malformed policy fail-closed behavior, duplicate request rejection, expired deadlines, unapproved routers, malformed approved-router responses, pause/exit behavior, executor exit-bypass prevention, owner-only withdrawals, user-scoped approval/deposit, and factory ownership.
- `contracts/test/fork/XLayerFork.t.sol`: 4 passing tests against the live X Layer OrderGuard processor, including all 32 Breaker state/input combinations, policy-gated vault execution, and a genuine Uniswap V3 `SwapRouter02` WOKB/USDT0 swap on a disposable chain-196 fork.

## API and persistence tests

- Account endpoints return only the credential's robot account.
- Unsupported parameters return explicit errors.
- Duplicate `Idempotency-Key` returns the original order.
- Owner-scoped individual, cross-robot, and portfolio-wide controls persist across an API restart; a robot credential cannot write owner controls.
- Two independently scoped robot credentials can submit separate orders, while a configured active-source cross-robot rule rejects only its configured target.
- Revoked credentials cannot submit new orders.
- `scripts/demo-three-robots.mjs` proves three different credential/order/strategy-reference paths, cross-order isolation, a configured cross-robot rejection, owner pause with exit availability, and credential revocation.
- `scripts/security-smoke.mjs` proves scoped account reads, owner-only controls/pause, expiry validation, idempotency, concurrent demo orders, cross-order 404 isolation, venue allowlists, pause/exit behavior, and JSON restart persistence. It explicitly reports transaction reconciliation as unimplemented because demo mode never broadcasts.
- `scripts/live-auth-smoke.mjs` proves ephemeral wallet signing, server-side address recovery, one-time nonce consumption, persistent session lookup, and logout revocation without writing a private key.
- Live routes are covered at the implementation boundary: owner-authenticated on-chain reads, validated transaction preparation, one-time hash-only robot credentials, idempotent independent swap preparation, transaction-hash attachment, and opt-in read-only reconciliation. A live receipt/fill has not been broadcast in this workspace.
- Order lifecycle persists `received`, `validated`, `rejected`, `submitted`, `pending`, `confirmed`, `failed`, `expired`, and `unknown`.
- Restarting the worker resumes reconciliation without rebroadcasting unknown transactions.
- Webhooks are signed, retried with backoff, deduplicated, and recorded.

## Failure scenarios

Cover HTTP 429, RPC timeout, network disconnect, backend restart, stale quote, excessive slippage, insufficient liquidity, transaction revert, broadcast timeout, unknown transaction status, expired signal, concurrent orders, concurrent withdrawal, robot pause during execution, policy conflict, and unavailable price.

## Financial correctness

- Robot equity is isolated: a $1,000 robot at 2% submits $20, not $200, when configured to use current robot equity.
- Deposits and withdrawals do not become profit/loss.
- Loss baselines adjust correctly after capital changes.
- Percentage limits use their declared reference value.
- Concurrent orders cannot exceed available capital.
- Permitted exits remain possible while entries are restricted.
- Portfolio and cross-robot exposure limits aggregate the correct accounts/assets.

## Integration tests

- X Layer mainnet and testnet chain configuration is correct.
- Official RPC identity and fallback consistency are checked.
- OKX DEX API auth/signature and quote parsing are tested with sandbox or approved credentials.
- Fork tests use a pinned X Layer block where deployed TapeOut/DEX infrastructure is required.
- Testnet deployment tests are synthetic and must never be confused with mainnet-fork execution: testnet uses a test policy/router, while the fork uses live TapeOut and the live X Layer Uniswap deployment.
- No test depends on a public testnet being available for every run.

## UI tests

- Wallet connection, X Layer chain mismatch/switch, nonce signature, account-change disconnect, and session logout states.
- Robot connection, pause, resume, and scoped credential flows.
- Capital allocation, transfer, withdrawal, and consequence modals.
- Policy creation, conflict error, and cross-robot state change.
- Custom modal focus, Escape, cancel, confirm, and no background interaction.
- Error, pending, confirmed, rejected, failed, and unknown transaction states.
- Developer quick start and copyable examples with no real secrets.
- Responsive and keyboard checks at 375px, 768px, 1024px, and 1440px. No browser executable is installed in the current workspace, so these remain pending browser-level verification.

## Final acceptance criteria

The MVP now shows multiple independent accounts, separate vaults, independent scoped order submission, account-specific controls, real TapeOut-backed policy enforcement on a disposable mainnet fork, a genuine X Layer fork trade, a blocked prohibited order, configurable cross-robot state, local demo pause/recovery/revocation/withdrawal workflows, durable dashboard state, wallet signature/session handling, owner-signed live transaction preparation, hash-only live robot credentials, live testnet contract-state reads, API docs, and recorded critical failure tests. Testnet policy enforcement is synthetic. A browser/provider test with a configured deployed factory/controller, actual live receipt/fill, authenticated OKX aggregation, PostgreSQL migration, audit, TapeOut sealing/trust review, and any mainnet broadcast remain pending and must stay labelled accordingly.
