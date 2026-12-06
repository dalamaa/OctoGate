# OctoGate capability matrix

Updated: 2026-12-05

This matrix is the advertising boundary for the competition release. “On-chain” means the latest `PortfolioFactory`, `PortfolioController`, and `RobotVault` source. Sandbox-only behavior must not be described as a live financial control.

| Capability | Status | User access | Enforcement | Direct-call bypass | Evidence and limitation |
|---|---|---|---|---|---|
| Isolated robot capital | Fully implemented and verified | Live Funds and robot registration | On-chain vault custody | No. A robot executor cannot move another vault or withdraw. | `testThreeVaultsAreDistinctAndScoped`, fork lifecycle. Balances are token units, not fiat values. |
| Fixed capital allocation | Fully implemented and verified | Deposit or withdraw from a selected vault | On-chain token balances and owner-only funding | No executor allocation right | Fixed token amounts only. A transfer between vaults requires owner withdrawal then deposit. |
| Percentage capital allocation | Unsupported | Not shown in live UI | None | Not applicable | Percentages appear only in representative sandbox copy where labelled. Do not advertise as live. |
| Fixed per-transaction spending limit | Fully implemented and verified | Live Controls, per vault | On-chain `maxTradeAmount` | No. The vault checks every swap. | Token base units, not USD. `0` means unlimited. |
| Percentage spending limit | Unsupported | Not shown in live UI | None | Not applicable | Requires a defined equity reference and trustworthy valuation. |
| Asset allowlist | Fully implemented and verified | Live Controls | Backend registry plus on-chain vault token permissions | No. Direct calls still pass through the vault allowlist. | Configured token addresses only; symbols are display metadata. |
| Venue/router allowlist | Implemented and contract-verified; UI limited | Backend configuration; transaction preparation | Backend registry plus on-chain vault router permission | No. Direct calls still pass through the vault allowlist. | The current UI exposes asset permission and uses one configured V3 venue. |
| Weekly spending limit | Unsupported | Not shown in live UI | None | Not applicable | Requires an on-chain or non-bypassable rolling ledger. |
| Weekly drawdown/loss limit | Unsupported | Not shown in live UI | None | Not applicable | No live valuation oracle or drawdown ledger exists. A sandbox daily-loss rule is simulation only. |
| Execution schedule | Unsupported | Not shown in live UI | None | Not applicable | Robot strategy processes may choose when to request execution, but that is not an OctoGate-enforced schedule. |
| Manual robot active state | Fully implemented and verified | Robot controls | On-chain controller and owner transaction | No | Owner controlled; not automatically triggered by market data. |
| Robot B only while Robot A is inactive | Fully implemented and verified | Cross-robot Controls | On-chain controller, TapeOut Breaker #17 signal, and independent conflict guard | No. A permissive TapeOut response still cannot bypass the guard. | One directed conflict target per robot in the current contract. |
| Self-referencing conflict rejection | Fully implemented and verified | UI plus transaction preparation | Frontend, backend, and on-chain controller | No | `SelfConflict` rejects direct contract calls. |
| Automatic restriction enforcement | Partial | Order and activity feedback | On-chain for amount, assets, venue, pause, exit-only, deadlines, duplicates and conflicts | No for implemented controls | Valuation-, drawdown-, percentage- and time-based automation is unsupported. |
| Protected unallocated reserve | Fully implemented as isolation; no percentage floor | Funds view | Capital left in the owner/controller is outside robot vault authority | No robot access | Live percentage/fixed reserve-floor policy is unsupported. Sandbox reserve floors are simulated. |
| Individual pause/resume | Fully implemented and verified | Robot details and Controls | On-chain vault | No | Pauses new entries; correctly classified exits remain available. |
| Portfolio emergency pause | Fully implemented and verified | Live Controls | On-chain controller | No | Blocks entries across all robots; owner withdrawals remain independent. |
| Exit-only operation | Fully implemented and verified | Live Controls | On-chain controller and vault | No. An executor cannot falsely label an exit while normal entry mode is open. | The contract allows executor exits only while a restrictive state is active; owner retains recovery authority. |
| Owner-only withdrawals | Fully implemented and verified | Live Funds | On-chain vault/controller | No | Withdrawal recipient is also restricted to the authenticated owner by transaction preparation. |
| Scoped executor | Fully implemented and verified | Robot onboarding and revoke executor action | On-chain controller | No | One executor address per robot; owner can revoke it. Executor keys never enter OctoGate. |
| Scoped API credential | Fully implemented and verified | Robot onboarding, rotate and revoke actions | Backend hash-only credential scope | Direct contract calls bypass the API credential but still require the on-chain executor and all contract controls | Rotate/revoke is separate from executor revocation by design. |
| Owner-offline operation | Verified in bounded genuine mainnet demonstration | Standalone Atlas, Nova and Orion reference processes | Each executor signed locally; controller/vault enforced scope; API prepared and reconciled | No | Genuine chain-196 receipts and reconciliation are in `MAINNET_DEMONSTRATION_EVIDENCE.md`. The separate chain-1952 proof used synthetic policy/router components. This is not a claim of continuous hosted robot service or production safety. |
| Idempotency and duplicate protection | Fully implemented and verified | Developer API | PostgreSQL fingerprint plus on-chain request ID | No | Reorg-aware normalized event accounting remains production hardening. |
| Reconciliation and activity history | Implemented and verified for current lifecycle | Live Activity | PostgreSQL worker plus receipt/event/balance reads | Not an authorization boundary | Durable statuses, fill and post-receipt balances are present. Full equity accounting and reorg handling remain partial. |

## Valuation boundary

The live contracts do not consume fiat prices, portfolio equity percentages, drawdown values or scheduled time windows. This avoids pretending that stale or unavailable valuation data is a financial guarantee. If these controls are added later, the product must define the price source, freshness threshold, reference equity, update authority, failure mode and exit behavior before advertising them.

Financial controls limit authorization and exposure; they do not guarantee profits or prevent market loss, slippage, token failure, chain failure or contract defects.
