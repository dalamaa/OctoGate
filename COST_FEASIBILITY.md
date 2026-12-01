# X Layer mainnet demonstration cost feasibility

Date: 2026-11-30
Scope: read-only mainnet investigation/disposable fork plus the explicitly authorized X Layer testnet deployment. No mainnet transaction, purchase, approval, deposit, swap, or withdrawal was broadcast.

## Read-only refresh — 2026-12-01

The latest release preflight at block `77,359,751` observed chain 196 gas at `20,000,001 wei/gas`, pool liquidity `63,601,752,243,497,131`, and a QuoterV2 result of `8,738` USDT0 base units for `0.0001 WOKB`. The latest disposable fork lifecycle test reported `9,290,417` gas. Updating the existing 36-transaction model with 21,000 intrinsic gas per transaction gives `10,046,417` gas before buffer, `0.000200928350046417 OKB`; a 30% reserve is `0.000261206855060342 OKB`. Three `0.0001 WOKB` proof-size deposits remain recoverable principal, so the refreshed combined target is `0.000561206855060342 OKB`, rounded operationally to `0.0006 OKB`.

The official OKX price page reported approximately `$87.35/OKB` during this refresh. At that volatile reference, buffered gas is `$0.022816`, recoverable principal is `$0.026205`, the measured combined requirement is `$0.049021`, and the rounded `0.0006 OKB` operational target is `$0.052410`. Price, gas and quote must all be refreshed before authorization.

These are read-only/fork observations, not mainnet execution evidence. The TapeOut trust gate remains failed closed because the factory is unsealed and no OctoGate mainnet factory is configured. No mainnet transaction or spend was made.

## Decision

A reuse-only demonstration could fit inside a favorable $1-equivalent OKB balance on fees alone, but OctoGate cannot currently be certified for a complete mainnet demonstration.

The reasons are concrete:

- The repository now contains a measured `PortfolioController`/`RobotVault` implementation and a disposable X Layer fork proof, so contract deployment and policy-path gas can be estimated.
- The OKX DEX aggregator still requires authenticated API headers; the read-only probe received HTTP 401 / code 50103. Separately, a documented direct Uniswap V3 router/pool on X Layer was verified by read-only calls and executed successfully on the disposable mainnet fork, including a measured small quote.
- A TapeOut container is not affordable: the live opener fee is 0.08 OKB, approximately $6.852 at the current valuation snapshot below.
- Existing OrderGuard Breaker circuit 17 is now proven reusable and meaningful for the cross-robot rule without buying transistors, BEM, or a container. The processor factory remains unsealed, so this is not a production trust statement.

The mainnet result is a fork proof, not authorization to spend. The testnet receipt is a separate, user-authorized synthetic deployment.

## Final fork lifecycle cost refresh (2026-11-30)

The latest `testCompleteMainnetForkLifecycleGasLedger` run used the current X Layer mainnet fork state and passed. It deployed the latest `PortfolioFactory` from `contracts/src/PortfolioFactory.sol`, created one portfolio and three vaults, configured three executors and three real vaults, funded each vault with `0.0001 WOKB`, executed three real Uniswap V3 swaps, rejected one conflicting swap, cleared the conflict, completed the Kestrel swap, and withdrew all USDT0. It did not broadcast a mainnet transaction.

The run emitted these gas measurements. Calls are grouped inside one fork test for repeatability; they are not being represented as individual production receipts.

| Lifecycle segment | Measured gas |
|---|---:|
| Latest PortfolioFactory deployment | 1,944,644 |
| `createPortfolio` | 1,659,483 |
| Three `createVault` calls | 3,299,523 |
| Three executor assignments | 144,578 |
| Twelve vault permission/limit writes | 562,936 |
| Three native deposits plus WOKB wraps | 269,229 |
| Conflict rule plus active-state write | 101,490 |
| Authorized Atlas swap | 299,381 |
| Rejected conflicting Kestrel swap | 118,696 |
| Authorized Meridian swap | 299,296 |
| Active-state clear plus authorized Kestrel swap | 332,506 |
| Three owner withdrawals | 207,787 |
| **Measured lifecycle subtotal** | **9,239,549** |

For a practical separate-transaction budget, the lifecycle is 36 transactions. Adding 21,000 intrinsic gas per transaction gives `9,995,549` gas. At the read-only RPC gas price of `20,000,001 wei/gas`, that is `0.000199910989995549 OKB`. A 30% gas buffer gives `12,994,214` gas, `0.000259884292994214 OKB`, or approximately `$0.02226` at the `$85.65/OKB` CoinGecko snapshot. This is the recommended non-refundable gas reserve, not a guaranteed future quote.

The minimum tested recoverable trading principal is `0.0003 OKB` in native value, split as three `0.0001 OKB` deposits before wrapping into WOKB. The current read-only QuoterV2 call returned `8,670` USDT0 base units for `0.0001 WOKB`; the latest fork execution returned `8,673` base units for each successful swap. The pool's current read-only liquidity was `64,124,369,447,408,322`. These are proof-size trades, not a claim that they are economically practical for a production strategy.

Therefore the minimum tested owner-plus-capital funding is:

- **Non-refundable gas reserve:** `0.000259884292994214 OKB` / approximately `$0.02226`.
- **Recoverable test principal:** `0.0003 OKB` / approximately `$0.02570`, before market movement and the 0.05% Uniswap pool fee.
- **Combined minimum practical balance:** `0.000559884292994214 OKB` / approximately `$0.04795`, rounded operationally to `0.0006 OKB`.

No TapeOut container, circuit registration, transistor purchase, or protocol fee is included: Breaker #17 is reused by direct `step` calls. The gas reserve is distributed between the owner/setup wallet and the three executor wallets in a real deployment; the combined figure must not be placed in a single executor, and no executor receives withdrawal or arbitrary-call authority.

## Valuation and live chain snapshot

- X Layer mainnet chain ID: 196.
- Read-only RPC gas price: 20,000,001 wei/gas = 0.020000001 gwei.
- OKB valuation used for new USD conversion: approximately $85.65/OKB, a 2026-11-30 market snapshot. USD amounts are not fixed quotes; OKB amounts are canonical.
- A $1 balance at that snapshot is approximately 0.011675423234 OKB.
- Fee values below were read with `eth_call` on `https://rpc.xlayer.tech` unless marked as a source-based estimate.

Sources: [OKX X Layer network information](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information), [CoinGecko OKB](https://www.coingecko.com/en/coins/okb), [TapeOut TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md), and [TapeOut TAP-02](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md).

The older USD values in the historical ledger below use the 2026-11-29 snapshot. They are retained as recorded measurements; use the exact OKB amounts and the new snapshot above for current comparisons.

## Exact known fees

| Item | Live amount | USD snapshot | Classification | Needed for reuse-only demo? |
|---|---:|---:|---|---|
| TapeOut `TAPEOUT_FEE()` | 0.0013 OKB | $0.11134500 | Non-refundable protocol fee | No, if an existing circuit is reused |
| Container opener fee `FEE()` | 0.08 OKB | $6.85200000 | Non-refundable container fee | No; this is the disqualifying path |
| Container `execute` fee | 0.0013 OKB | $0.11134500 | Non-refundable execution fee | No, unless a container is used |
| Container `executeBatch` fee | 0.0033 OKB | $0.28264500 | Non-refundable execution fee | No, unless a container is used |
| Factory `deployFee()` | 0.00000000001 OKB | $0.0000000008565 | Non-refundable, for creating a new TapeOut CPU | No |
| Factory `protocolFee()` for a new CPU | 0.000000000001 OKB | $0.00000000008565 | Non-refundable, copied into a new CPU | No |
| Existing CPU #0 `protocolFee()` | 0.00066 OKB | $0.05652900 | Non-refundable per transistor mint call | No, if no transistor is purchased |

The factory is unsealed. Its live fee values can change, so they must be read again immediately before any future authorized transaction. The existing CPU's 0.00066 OKB mint fee is a property of that already-created CPU and is not a cost of calling its existing circuit.

The 2026-11-29 trust probe is more specific than the fee result: factory `isSealed()` was `false`, the current factory owner was `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`, the ERC-1967 implementation slot held `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`, and the circuit beacon owner was zero rather than the factory. These values fail TAP-10's seal conditions. This does not add a fee, but it is a material trust blocker: reuse-only gas feasibility is not the same as production-safe TapeOut immutability.

## Requested cost ledger

### Contract deployment and three independent vaults

The contracts now exist and were measured with Foundry/Solar under the current 20,000,001-wei gas-price snapshot:

| Operation | Measured gas | Estimated cost | Classification |
|---|---:|---:|---|
| `PortfolioController` deployment | 1,759,357 | 0.000035187141759357 OKB / $0.00289872 | Non-refundable gas |
| One `createVault` (including `RobotVault` creation) | 1,093,903–1,111,003 | 0.000021878061093903–0.000022220061111003 OKB / $0.00180231–$0.00183049 | Non-refundable gas |
| Three vault creations | 3,281,709–3,333,009 | 0.000065634183281709–0.000066660183333009 OKB / $0.00540694–$0.00549147 | Non-refundable gas |
| Controller + three vaults | 5,041,066–5,092,366 | 0.000100821325041066–0.000101847325092366 OKB / $0.00830566–$0.00839018 | Non-refundable gas |

The current factory workflow has additional receipts that were not included in the earlier controller-only estimate:

| `PortfolioFactory` deployment | 1,909,007 | `0.000038180141909007 OKB` | X Layer testnet receipt `0x505a584985c9fcb087ef4aacc53923a501967cfe5972240342b32a75bbb15cee`; no TapeOut fee |
| `createPortfolio` (controller creation) | 1,659,240 | `0.000033184801659240 OKB` | X Layer testnet receipt `0xc60cd9195fa4d1649803d3730e66834912b4a6cddd80cbb5e591ae91c069bab4`; no TapeOut fee |
| Factory + portfolio + three vaults | 6,849,956–6,901,256 | `0.000136999126849956–0.000138025126901256 OKB` | Includes the two receipts above plus the measured three-vault range; testnet gas price was 20,000,001 wei |

These receipts are for OctoGate's own factory/controller/vault contracts on testnet, not the official TapeOut factory. They establish the missing PortfolioFactory cost but do not establish a mainnet deployment or trading budget.

The range reflects measured first/next vault calls and compiler/fork context. It is an estimate, not a guaranteed mainnet receipt. There is no mandatory TapeOut or container fee for this user-owned controller with three restricted vaults.

### TapeOut circuit access and execution

- Existing circuit `eval`/`step` is a read-only call with no TapeOut protocol fee. A custom controller calling it during a state-changing transaction pays only transaction gas.
- Live X Layer fork trace measured OrderGuard Breaker circuit 17's `step` at 51,022 gas on an allow vector and 51,253 gas on a deny vector: `0.000001020440051–0.000001025060051 OKB` and `$0.00008406–$0.00008445`. The exact trace values, not the older 44-gate planning range, are now the preferred estimate.
- A new circuit tapeout adds exactly `0.0013 OKB / $0.11134500`, plus gas and any NAND/LATCH transistors consumed. A REF-only netlist avoids transistor purchases but still pays the tapeout fee.
- BEM is not required for direct circuit evaluation. A paid container is not required for direct `eval` or for a custom controller to call an existing circuit.

### Mandatory protocol or container fees

For the reuse-only managed-vault path: none are mandatory beyond ordinary transaction gas and any DEX fee/slippage.

For a container path: the minimum known fixed fee is `0.08 + 0.0013 = 0.0813 OKB`, or approximately `$6.963345`, before gas. That alone exceeds the $1 ceiling.

### Approvals and deposits

No TapeOut fee is required. These are gas-only operations for a normal ERC-20 vault design, and the deposited principal remains recoverable subject to the vault rules.

The local ERC-20 test measured one approval at 44,026 gas and one `depositToken` at 42,309 gas:

- Three approvals: 132,078 gas = `0.000002641560132 OKB` = `$0.00021769`.
- Three deposits: 126,927 gas = `0.000002538540127 OKB` = `$0.00020912`.
- Approvals plus deposits: 259,005 gas = `0.000005180100259 OKB` = `$0.00042681`.

These are gas-only and the deposited principal remains recoverable. Real token implementations may use different gas. Native OKB deposits can avoid an ERC-20 approval through the user-only `wrapNative` helper when the wrapped token is approved.

### Small successful swaps

The OKX aggregator minimum remains unknown because credentials are not configured. A direct X Layer Uniswap V3 path is now verified for a concrete pool: factory `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804`, `SwapRouter02` `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA`, WOKB/USDT0 500-fee-tier pool `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082`, and QuoterV2 `0xd1b797d92d87b688193a2b976efc8d577d204343`.

Read-only mainnet calls found nonzero pool liquidity (`57,023,902,421,269,278`). QuoterV2 returned `8,230` USDT0 base units for `100,000,000,000,000` WOKB base units (`0.0001 WOKB`). The live mainnet fork then executed that exact-size class through the real `SwapRouter02`, with Breaker #17 approval, and the vault received nonzero USDT0. The pool fee tier is 500 (0.05%); price impact, current quote, gas, and token balances remain time-dependent.

The earlier mock-router trace remains useful as a policy-boundary baseline: allowed 265,471 gas (`0.000005309420265 OKB / $0.00043739`), denied 115,233 gas (`0.000002304660115 OKB / $0.00018986`) and no router call. It is not the genuine DEX cost. The genuine V3 fork path is proven functionally but should be gas-profiled again at the exact pinned block before any future authorized mainnet transaction.

The recoverable-but-at-risk trading principal remains separate from gas and pool fees. No universal minimum trade amount is claimed; only the tested WOKB/USDT0 amount is evidenced.

Trading principal is not a fee. It must be held separately from the non-refundable gas/protocol budget, and its USD value is not guaranteed on withdrawal.

### Cross-robot policy enforcement

There is no protocol fee for a Solidity isolation check. The verified cross-robot rule reuses OrderGuard Breaker circuit 17 directly: controller state says whether Atlas is active, the vault packs that authoritative fact into `0x0c` (deny candidate) or `0x04` (allow candidate), and the TapeOut output gates the router call. The live fork measured the policy step at 51,022–51,253 gas per enforcement call; a three-call policy-only view is 153,066–153,759 gas = `0.000003061320061–0.000003075180061 OKB` = `$0.00025239–$0.00025353`.

The full allow/deny path is proven in `contracts/test/fork/XLayerFork.t.sol`. The processor factory is unsealed and the circuit is third-party infrastructure, so this remains a disclosed trust dependency.

### User withdrawals

A custom vault withdrawal has no TapeOut protocol fee; it costs only the withdrawal transaction gas, and the withdrawn assets are recoverable capital. The local test measured 22,072–54,306 gas for an ERC-20 withdrawal; using the high measured value for three robots is 162,918 gas = `0.000003258540163 OKB` = `$0.00026844`.

If withdrawal is routed through a TapeOut container, the `execute` or `executeBatch` fee applies instead and is not recoverable.

## Reusable circuits found

| Candidate | On-chain evidence | Reuse status |
|---|---|---|
| Tape Pool Policy, processor `0xdc76f123838b5398A173D215a2c8338Ad189C9a8`, circuit 1 | Fork/read-only `circuitInfo(1)` returned 12 inputs, 1 output, 0 state bits, 44 gates. `eval(1, 0x0000)` returned `0x00`. | Technically reusable without transistors, BEM, or a container. Semantics are credit/borrow policy, so it is not accepted as OctoGate's cross-robot policy without an input/output specification and enforcement proof. |
| Forgeout OrderGuard, processor #272 `0x57f319cf056f72f48cf1dbb670f2a3db007aa355`, circuit 6 | Fork/read-only `circuitInfo(6)` returned 4 inputs, 4 outputs, 0 state bits, 56 gates. `eval(6, 0x00)` returned `0x00`. | Technically reusable without purchases. It is a candidate logic circuit, not yet verified as the required policy. Its associated container being opened elsewhere does not make opening necessary for direct evaluation. |
| Forgeout OrderGuard, processor #272 `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, Breaker circuit 17 | Live X Layer read-only `circuitInfo(17)` returned 4 inputs, 1 output, 1 state byte, 11 gates. `step(17, 0x00, 0x04)` returned `0x00 / 0x01`; `step(17, 0x00, 0x0c)` returned `0x01 / 0x00`. The fork test proves those results gate the vault router call. | Accepted MVP reuse candidate. No transistors, BEM, new tapeout, or container purchase is needed. It is third-party/unsealed infrastructure and must not be treated as immutable or audited. |

TapeOut's `REF` mechanism can compose existing circuits without burning transistors, but a newly taped-out wrapper still pays `TAPEOUT_FEE()` and must be tested for pin/output correctness.

## Fork simulation status

Foundry/Anvil was installed only into `/private/tmp/octogate-foundry`. A disposable X Layer mainnet fork with chain ID 196 was used. The following passed on the fork:

- TapeOut factory fee getters matched the live read-only values.
- `TAPEOUT_FEE()` matched 0.0013 OKB.
- Both candidate circuit metadata and read-only `eval` calls succeeded.
- `PortfolioController.t.sol`: 16 local tests passed, including all Breaker vectors, arbitrary robot IDs, three vaults, scoped executors, deposits/approvals, policy fail-closed behavior, swap isolation, pause/exit, duplicates, expired deadlines, unapproved routers, malformed router responses, and withdrawals.
- `XLayerFork.t.sol`: 5 fork tests passed against the live OrderGuard processor, including all 32 Breaker cases, policy-gated execution, the complete controller/vault path through the real X Layer Uniswap V3 router and WOKB/USDT0 pool, and the full factory/three-robot gas ledger. No mock router is used by the genuine DEX tests.
- Fastify/TypeScript `npm run typecheck` and `npm run build` passed; local `/health`, `/v1/dashboard`, scoped account, simulated order, cross-robot denial, and idempotency requests passed.
- The API control/persistence acceptance passed: individual, cross-robot, and portfolio controls changed through owner-authenticated routes, independent robot orders were scoped, state survived a process restart, and a robot key was rejected from owner writes.
- X Layer testnet chain 1952 deployment passed with 15 successful receipts, `6,529,485` actual gas, and one synthetic policy-gated test swap. The deployed test policy is not live TapeOut.

The genuine direct-router DEX portion is proven for one WOKB/USDT0 pool and trade size on the disposable mainnet fork. The OKX aggregator portion remains unverified because credentials are unavailable. No mainnet transaction was broadcast.

## Budget conclusion

### Non-refundable versus recoverable

| Bucket | Estimated amount | What it means |
|---|---:|---|
| Reuse-only measured gas ledger | `0.000140102707005135–0.000141128707056435 OKB / approximately $0.01199980–$0.01208767` | Conservative network-gas estimate for current controller + three vaults + permissions/configuration + three policy-gated execution calls + three high-side withdrawals; final mainnet gas can differ. No TapeOut protocol fee is added. |
| Reused TapeOut circuit access | `0 OKB / $0` protocol fee | Existing Breaker circuit 17 is called directly; no transistor, BEM, tapeout, or container purchase. |
| Optional new TapeOut circuit | `0.0013 OKB / $0.111345` plus gas | Non-refundable and excluded by the zero-budget path. |
| Optional TapeOut container open | `0.08 OKB / $6.852` plus gas | Non-refundable and disqualifying under the $1 ceiling. |
| Trading principal | Not verified | Recoverable capital in the contract model, but market loss, slippage, token tax, and DEX fees can reduce what is withdrawn. The tested `0.0001 WOKB` route is not a universal minimum. |
| OKX aggregator fee/liquidity/minimum | Not verified | Requires authenticated OKX quote/swap credentials. |
| Direct Uniswap V3 fork route | Verified for one pool/size | Nonzero pool liquidity, a `0.0001 WOKB` quote, and a successful real-router fork swap are proven; this is not a mainnet broadcast. |

Under the strict zero-additional-expenditure policy:

1. Do not open a TapeOut container. It exceeds the $1 ceiling by itself.
2. Do not purchase transistors or create a new processor.
3. The measured conservative ledger for controller + three vaults + six token permissions + three router permissions + three limit writes + two executor writes + one conflict + one active-state write + three approvals + three deposits + three policy-gated execution calls + three high-side withdrawals is `7,005,135–7,056,435` gas = `0.000140102707005135–0.000141128707056435 OKB / approximately $0.01199980–$0.01208767` at the snapshot gas price. This excludes trading principal and DEX fees; the execution rows use the measured fork policy-boundary trace, not a guaranteed mainnet receipt.
4. The reusable contract/policy and genuine direct-router fork proof is functional. A public mainnet demonstration remains unauthorized; the OKX aggregator path, production persistence/worker, audit, and TapeOut immutability review remain open.

### Actual authorized testnet receipt (separate ledger)

The faucet-funded X Layer testnet wallet was used only for the explicitly approved synthetic deployment. Fifteen successful receipts consumed `6,529,485` gas at effective gas price `20,000,001 wei`, for `130,589,706,529,485 wei = 0.000130589706529485 OKB ≈ $0.01075798` at the snapshot valuation. The remaining wallet balance was `0.199869410293470515 OKB`. This spend is non-refundable testnet gas; the synthetic test-token balances are not real trading capital and have no USD value.
