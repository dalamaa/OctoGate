# TapeOut trust decision

Date: 2026-12-03

## Recommendation

**Conditional go for a tightly bounded competition demonstration; no production-safety claim.**

The earlier blocker treated the unsealed TapeOut factory as if it could necessarily rewrite Breaker #17 evaluation. The final processor-specific probe narrows that risk: OctoGate calls the existing processor directly, and that processor points to a circuit beacon whose ownership is renounced. The processor proxy, beacon, beacon implementation, circuit shape and all Breaker vectors match the pinned evidence.

The unresolved issue is provenance and administration, not direct custody. The live factory implementation already differs from the implementation currently listed by the official TAP-21 specification. The factory owner can change registry behavior, fees and future processor creation. It cannot, through the observed processor/beacon path, upgrade the renounced beacon used by Breaker #17.

The owner accepted this trust interpretation and unaudited-contract risk for one bounded competition demonstration and authorized the enumerated mainnet lifecycle under a hard `0.0006 OKB` ceiling. This is not production authorization. Each broadcast remains conditional on the fresh fail-closed checks in the release runbook.

## Fresh read-only evidence

At X Layer block `77,512,523`:

| Item | Observed value | Interpretation |
|---|---|---|
| TapeOut factory | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | UUPS proxy; not called during OctoGate swap execution |
| Factory owner | `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138` | Controls the current unsealed factory |
| Factory `isSealed()` | `false` | Registry/future deployment administration remains active |
| Factory implementation | `0x336e9F0F4c3fEe7C8c803377e4DEA00293f4ae2a` | Does **not** match TAP-21’s listed `0x7495…d17b`; provenance gate fails |
| Breaker processor | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` | `factory.isCPU(processor) == true` at the observed block |
| Processor proxy code hash | `0x57aa306fd0be97087da3534e03398f5ff4efd533b5be4e45a405ce86fa6717d5` | Matches TAP-21’s X Layer processor proxy hash |
| Processor beacon slot | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | Matches the official X Layer circuit beacon |
| Beacon code hash | `0xc7cc9854e1465f48d6d8d6d220c04efa6509939832930be4b04ee7fe86575362` | Matches TAP-21 |
| Beacon implementation | `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2` | Matches TAP-21 |
| Beacon owner | zero address | Ownership is renounced; standard `upgradeTo` has no authorized caller |
| Breaker circuit | ID `17`, owner `0x1e91…379d`, 4 inputs, 1 output, 1 state byte, 11 gates | Existing circuit; NFT ownership does not grant OctoGate custody rights |
| Breaker vectors | `0x04` allows; `0x0c` denies | All 32 input/prior-state combinations passed on the refreshed fork |

The same refresh observed selected-pool liquidity `63,975,798,063,438,910` and a QuoterV2 result of `8,460` USDT0 base units for `0.0001 WOKB`; both are volatile. The processor remained registered, CPU count was `478`, `deployFee()` was `10,000,000 wei`, and `protocolFee()` was `1,000,000 wei`. Direct `step` evaluation showed no separate per-evaluation fee in OctoGate's path. The fixed circuit implementation selector surface includes append-only `tapeout`, read-only `netlist`, `circuitInfo`, `eval` and `step`, and no existing-circuit setter was identified. The official TAP specification also describes stored circuits as having no setter. X Layer’s implementation source has not been independently audited by OctoGate, so this is bytecode/specification evidence rather than an audit.

## What can change between preflight and execution?

- The unsealed factory implementation, registry answers, fees and future processors can change.
- Pool liquidity, price, gas, token state and router state can change.
- The observed Breaker processor proxy cannot be redirected through the factory. Its beacon slot is part of the processor’s own storage and the known proxy exposes no beacon-changing method.
- The observed circuit beacon has the standard upgrade selector but its owner is zero, so no ordinary account can satisfy its ownership check to upgrade it.
- OctoGate cannot rule out chain-level intervention, an undiscovered bytecode defect, RPC deception or a protocol bug. Those are residual risks, not normal administrator upgrade paths.

The release preflight now checks the processor proxy hash, processor beacon slot, beacon hash, beacon implementation, zero beacon owner, factory registration, circuit shape/vectors and the separate factory implementation. It fails when any execution pin changes. A preflight does not create a cryptographic commitment for a future block, so the final probe must be run immediately before deployment and again before the first robot execution.

## What TapeOut decides

Breaker #17 receives a one-byte state and four packed inputs. OctoGate sets the attempt bit for an entry and the suspect bit when the configured conflicting robot is active. The circuit decides whether that attempt is allowed and advances its breaker state. A denial prevents the router call.

This is meaningful authorization, not decoration: the genuine fork proves both an allowed swap through genuine Uniswap V3 and a conflict denial before the router. OctoGate also repeats the conflict check independently so a permissive policy response cannot authorize a known active conflict.

TapeOut does **not** decide ownership, withdrawals, executor identity, token/router permissions, amount limits, deadlines, slippage, duplicate requests, pause/exit state or which robot is marked active.

## Independent containment

| Failure or compromise | Result | OctoGate containment |
|---|---|---|
| TapeOut denies everything or reverts | Robot entries stop | Policy fails closed; owner withdrawal does not call TapeOut |
| TapeOut incorrectly allows a configured conflict | Circuit signal is permissive | Independent `ActiveConflict` check still rejects before router |
| Robot calls the controller directly | API credential is bypassed | On-chain executor, vault, assets, router, amount, deadline, duplicate, pause and conflict checks still apply |
| Executor key is compromised | Attacker can request only allowed swaps for that robot | Cannot withdraw, reconfigure or access another vault; owner can pause/revoke executor/withdraw |
| Factory registry changes | Identity/provenance check may fail | Existing controller calls the pinned processor directly; stop future deployment and disclose the mismatch |
| DEX/token failure | Swap may revert or receive bounded output | Fresh quote, explicit `amountOutMinimum`, approved two-token route and proof-size capital only |

## Accepted bounded decision

On 2026-12-03, the owner explicitly accepted all of the following for one competition demonstration:

1. rely on the directly pinned, renounced-beacon Breaker #17 processor despite the official factory implementation mismatch;
2. accept unaudited OctoGate, TapeOut and DEX contract risk for proof-size capital only;
3. authorize deployment and the enumerated X Layer mainnet transactions with a hard total funding ceiling;
4. accept that the demonstration proves a bounded technical workflow, not production safety or protection from trading loss.

Binding conditions:

- hard funding target `0.0006 OKB`, with an absolute abort ceiling set by the owner before signing;
- `0.00005 WOKB` maximum proof allocation per vault;
- fresh preflight immediately before deployment and before first execution;
- stop on any processor, beacon, circuit, factory, router, pool, quote or gas discrepancy;
- unique executors, minimal balances and immediate executor revocation after evidence collection;
- owner withdrawal of remaining assets after the demonstration;
- public disclosure of the factory implementation mismatch and all evidence boundaries.

That bounded decision was explicitly accepted on 2026-12-03. No mainnet transaction has yet been broadcast; execution remains paused for manual owner funding and the final pre-transaction refresh.
