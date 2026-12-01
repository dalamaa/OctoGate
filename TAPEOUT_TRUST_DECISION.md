# TapeOut trust decision

Date: 2026-12-01

## Decision

Do not treat the current X Layer mainnet TapeOut deployment as an immutable trust anchor, and do not broadcast a mainnet OctoGate transaction under the zero-budget release. Keep genuine Breaker #17 and Uniswap V3 evidence in the disposable mainnet fork, keep the public chain-1952 deployment explicitly synthetic, and disclose the third-party trust assumption in any demonstration.

This is a release decision, not a claim that TapeOut is unusable. The existing Breaker #17 makes a real state-dependent authorization decision in the fork. The limitation is the current deployment's upgrade/sealing state, not the usefulness of the circuit interface.

## Verified mainnet observations

The read-only preflight at the latest observed block found:

- TapeOut factory: `0x1f09DAeFA827f02CBb40967cc91b259763760761`.
- `isSealed()`: `false`.
- Factory owner: `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`.
- Factory ERC-1967 implementation: `0x336e9F0F4c3fEe7C8c803377e4DEA00293f4ae2a`.
- Circuit beacon: `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`.
- Circuit beacon implementation: `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`.
- Breaker #17 processor: `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`.

The release preflight records these values and fails closed unless the factory is sealed or the owner supplies and reviews explicit implementation/code-hash pins. Supplying pins would detect later drift; it would not make an unsealed third-party deployment immutable.

## Exact remaining risk

An authorized TapeOut administrator or an implementation path not covered by the current pins may change the behavior behind the processor/factory dependency while preserving the expected call shape and one-byte output. That can change whether a trade is allowed or denied. The effects are:

| Area | Remaining effect | Independent OctoGate containment |
|---|---|---|
| Authorization | A changed processor could allow a trade that Breaker #17 would previously deny, or deny an otherwise permitted trade. | Vault validates output shape; controller/vault enforce owner-configured conflicts, executor scope, deadlines, amount limits, asset/router allowlists, slippage, duplicate request IDs and pause/exit rules. |
| Custody | TapeOut is not given a withdrawal or arbitrary-call capability by the current OctoGate contracts. | Vault withdrawals and configuration are owner-only; robot executors cannot withdraw; swap calldata is a narrow direct V2/V3 surface. This is proven by Solidity tests, but is not an audit. |
| Availability | A dependency revert, malformed output, or policy change can block a swap. | Policy calls fail closed. Owners retain the documented withdrawal path, subject to the OctoGate contracts, chain availability and any future implementation drift outside OctoGate. |
| Recovery | “Always” cannot be promised against chain outage, a future protocol or contract bug, or an unreviewed upgrade. | In the current non-upgradeable OctoGate source, owner withdrawal is independent of TapeOut and no executor receives withdrawal rights. |

## Meaningful integration

TapeOut is not decorative in the genuine fork path. `RobotVault` calls Breaker #17 `step` with the current policy state and an input representing either a normal order or an active cross-robot conflict. The fork test exercises all 32 input/state combinations, then sends an allowed result through the genuine X Layer Uniswap V3 router. A denied result prevents the router call. The adversarial test forces a permissive policy result and still observes OctoGate's independent `ActiveConflict` rejection with zero router calls.

TapeOut does not decide custody, portfolio ownership, executor identity, token/router allowlists, trade limits, deadlines, duplicate protection, owner withdrawal, or the independent cross-robot rule. Those are intentionally OctoGate controls.

## Alternatives

1. **Recommended zero-cost submission:** show the public application and synthetic chain-1952 testnet boundary, then show the genuine Breaker #17 + Uniswap V3 trace on a disposable X Layer mainnet fork. State explicitly that no mainnet transaction was broadcast.
2. **Conditional mainnet demonstration:** only after a fresh preflight, owner review of the unsealed trust assumption, explicit funding approval, and a recorded evidence bundle. This would be a limited demonstration, not an immutable or production-safe deployment.
3. **Stronger production trust:** use a sealed/pinned TapeOut deployment or an independently reviewed processor deployment. That is outside the current zero-budget release and cannot be claimed today.

The recommended approach satisfies the requirement to demonstrate meaningful TapeOut use without misrepresenting a fork or synthetic testnet result as live mainnet trading.
