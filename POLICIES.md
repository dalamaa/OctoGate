# OctoGate policy model

## Policy principles

Policies constrain execution; they do not invent trading strategies. The robot remains responsible for its entry/exit intent, take-profit, and stop-loss logic unless the user explicitly configures an independent management action.

## Individual robot controls

- Allowed assets.
- Fixed or percentage-based allocation with an explicit reference: current robot equity, initial allocation, available balance, weekly starting equity, or total portfolio equity.
- Fixed or percentage-based maximum order size.
- Minimum equity.
- Daily/weekly loss limit and maximum drawdown.
- Operating schedule.
- Manual pause.
- Automatic replenishment preference.
- Maximum slippage.

In the persisted API sandbox, every numeric protection is optional (`0` disables it) and individual to one robot. The owner can set a minimum capital floor as USD and/or a percentage of net contributed capital; the stricter floor applies. Maximum trade size is per request, distinct from cumulative daily/weekly accepted-request notional and request count. Calendar windows use UTC, inclusive start/exclusive end, including overnight windows. Daily windows reset at 00:00 UTC; weekly windows reset Monday 00:00 UTC. Loss-from-start and peak drawdown use simulated equity relative to net contributions and contribution-adjusted peak. Daily/weekly loss totals gross owner-entered simulated negative outcomes, not order sides; a non-loss outcome resets the consecutive-loss streak. Deposits and withdrawals adjust references but not P&L. Accepted simulated requests never count as fills. These protections are **not** on-chain live controls.

## Cross-robot controls

- Activate Robot B when Robot A stops.
- Prevent two selected robots from operating simultaneously.
- Shared asset exposure limit.
- Group suspension.
- Explicit capital rotation.
- Conditional activation.

Implemented live cross-robot rule: “While a configured source robot is active, deny new entries for its configured target.” The controller derives the active flag from its own registry and passes it to OrderGuard Breaker circuit 17; the robot cannot self-report this fact. Robot identifiers are arbitrary `bytes32` values, not names or account identities. The API sandbox separately persists individual robot settings, the existing directed conflict, and targeted/all-robot Global automation with AND/OR `deny` or `only-if` conditions. Its owner-set BTC/ETH and weekly-return inputs expire after five minutes; missing required inputs fail closed for `only-if`. Simulated close and notification results are requests only. None of these new general rules is live contract/TapeOut enforcement. The earlier loss-rotation rule remains a product policy template, not a completed automatic activation feature.

## Portfolio controls

- Protected reserve.
- Global emergency pause.
- Portfolio loss threshold.
- Global asset exposure.
- Withdrawal adjustment.
- Optional asset-wide exit condition when reliable market data and an event monitor exist.

## Entry and exit behavior

Entry orders increase exposure and must pass all applicable controls. A robot that breaches a loss limit enters exit-only mode by default. Valid risk-reducing exits should continue unless mandatory security, authorization, holdings, policy, or transaction constraints fail. OctoGate must not silently rewrite an order to make it pass.

## Priority

1. Chain, caller, vault, credential, and contract safety checks.
2. User recovery and withdrawal protections.
3. Global emergency pause and portfolio restrictions.
4. Cross-robot group restrictions.
5. Individual robot restrictions.
6. Robot-supplied strategy parameters, subject to validation and slippage/deadline limits.

An optional policy may narrow permission but never override a higher-priority restriction.

## Conflicts and cycles

At configuration time, reject contradictory limits that cannot be satisfied, circular activation graphs, and overlapping cross-robot rules with ambiguous order. At execution time, fail closed with a machine-readable `POLICY_CONFLICT` result and explain which rules conflict. Keep the last valid policy version active until the replacement is confirmed.

## TapeOut responsibilities

TapeOut evaluates the reusable policy circuit against contract-provided authoritative facts. The circuit result is one input to authorization, not the full security boundary. The MVP pins the processor address and circuit ID in the vault, encodes Breaker inputs deterministically (`0x04` allow candidate, `0x0c` conflict candidate), caps gas, strictly decodes one-byte state/output, and denies on unexpected results.

## Solidity responsibilities

Solidity owns caller/vault authorization, user recovery, token allowlists, balance/holding checks, max amounts, min output, deadlines, approved router targets, refund handling, nonces, and the final policy-gated execution. It must not permit arbitrary external calls or arbitrary token approvals.

## Required data sources

- User-owned vault balances and holdings.
- Persisted deposits, withdrawals, and allocations.
- Fresh quote data for price/slippage checks.
- Block timestamp/deadline and transaction receipt.
- Weekly starting equity and loss baseline.
- Authoritative market/asset metadata with freshness.
- Robot intent parameters, treated as intent rather than authoritative financial facts.
