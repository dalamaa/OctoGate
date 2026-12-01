# OctoGate X Layer mainnet release runbook

This is a repeatable, authorization-gated runbook for a future genuine demonstration. It does not authorize a broadcast. The current release branch has not deployed OctoGate contracts or traded on X Layer mainnet.

The intended path reuses genuine TapeOut OrderGuard Breaker #17 and the deployed X Layer Uniswap V3 contracts. It does not create a TapeOut container, register a circuit, buy a transistor, use a mock router, or use the OKX API.

## Evidence and fixed dependencies

Use the current read-only probe immediately before any authorized run:

```sh
npm run preflight:mainnet
```

The preflight must be saved as an artifact and reviewed by the owner. It checks chain identity, block, gas price, bytecode and code hashes, the factory ERC-1967 implementation slot, the processor's own beacon slot, circuit-beacon owner/implementation, factory registration, Breaker #17 metadata/vectors, the selected Uniswap pool liquidity, a current quote, and the OctoGate deployment configuration. It exits nonzero on a pin/provenance mismatch or missing OctoGate factory. This is intentional. An unsealed factory is reported separately because OctoGate's execution path calls the already deployed processor, not the factory.

The current read-only addresses are:

| Dependency | Address | Role |
| --- | --- | --- |
| TapeOut factory | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Existing processor factory; unsealed and currently pointing to an implementation that differs from TAP-21 |
| TapeOut circuit beacon | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | Breaker processor beacon; owner is the zero address |
| OrderGuard processor | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` | Existing Breaker #17 processor |
| Uniswap factory | `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804` | Genuine X Layer deployment |
| SwapRouter02 | `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA` | Genuine swap router |
| QuoterV2 | `0xd1b797D92d87b688193a2b976efc8d577d204343` | Read-only quote |
| WOKB | `0xe538905cf8410324e03A5A23C1c177a474D59b2b` | Input asset in the measured route |
| USDT0 | `0x779Ded0c9e1022225f8E0630b35a9b54bE713736` | Output asset in the measured route |
| WOKB/USDT0 500 pool | `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082` | Selected pool; refresh liquidity and quote |

The latest 2026-12-01 read-only refresh at block `77,363,883` observed `20,000,001 wei/gas`, pool liquidity `63,890,281,034,594,530`, and a quote of `8,677` USDT0 base units for `0.0001 WOKB` (quoted gas `88,707`). These are volatile observations, not release constants. The processor proxy hash, processor beacon slot, beacon hash, beacon implementation and renounced beacon ownership matched the TAP-21 pins. The preflight remained fail-closed because the live factory implementation `0x336e…ae2a` differs from TAP-21's listed `0x7495…d17b`, and no OctoGate mainnet factory is configured.

## Funding model

The latest fork lifecycle test measured `9,297,189` gas. Applying the conservative model of 36 separately submitted transactions plus 21,000 intrinsic gas each gives `10,053,189` gas before buffer.

| Bucket | Amount | Treatment |
| --- | ---: | --- |
| Gas before buffer at the refreshed price | `0.000201063790053189 OKB` | Non-refundable if spent |
| Buffered gas ceiling (30%) | `0.000261382927069145 OKB` | Non-refundable only to the extent used |
| Three proof-size deposits | `0.0003 OKB` | Recoverable trading principal, subject to price/pool movement |
| Practical combined funding target | `0.0006 OKB` | Keep gas split between owner/setup and executor wallets |

At the current reference of `$87.35/OKB` from the official OKX price page, buffered gas is about `$0.022834`, recoverable principal about `$0.026205`, the measured combined need about `$0.049039`, and the rounded `0.0006 OKB` target about `$0.052410`. If the user's estimated `0.02 OKB` mainnet balance is confirmed, no additional funding is required and approximately `0.0194 OKB` remains outside the demonstration ceiling. The gas price, OKB price, quote and wallet balance must be recorded again before a real run. No executor receives withdrawal or arbitrary-call authority.

## Preflight gates

Stop before signing if any gate fails:

1. `eth_chainId` is `196`, RPC reads are healthy, and the wallet UI also reports X Layer mainnet. Never rely on a network name alone.
2. The preflight block, gas price, all dependency code hashes, pool liquidity, quote, and Breaker vectors are saved in the evidence bundle.
3. The latest OctoGate artifacts are built from the release commit. Record compiler version, bytecode hashes, constructor arguments, and source commit for `PortfolioFactory`, `PortfolioController`, and `RobotVault`.
4. A factory address is configured and `portfolioOf(owner)` is zero before creation. If an existing factory is reused, verify its bytecode and owner/implementation assumptions first.
5. The TapeOut processor returns the expected Breaker #17 shape (`4 inputs, 1 output, 1 state byte, 11 gates`), `step(17, 0x00, 0x04)` returns allow (`0x00 / 0x01`), and `step(17, 0x00, 0x0c)` returns deny (`0x01 / 0x00`). Verify the processor proxy hash, processor beacon slot, beacon hash, implementation and zero beacon owner. Separately record the unsealed factory and TAP-21 factory-implementation mismatch. Do not proceed until the owner explicitly accepts that provenance risk for this bounded demonstration.
6. The selected Uniswap pool has nonzero liquidity and a fresh quote. `amountOutMinimum` must be set from a fresh quote plus an owner-approved slippage bound; never reuse the example `1` minimum for a funded trade.
7. The owner confirms the exact wallet, factory, controller, router, token addresses, amounts, deadlines, and recipient before every signing prompt.
8. No private key is put in shell history, a repository file, a browser log, or an evidence artifact. Executor processes sign locally and only submit hashes to the API.

## Owner setup sequence

The wallet owner signs each transaction in the wallet UI or an approved isolated signer. The server only prepares calldata and reads receipts.

1. Deploy the latest `PortfolioFactory` only if no compatible factory is already approved. Record deployment hash, address, code hash, chain, compiler, and constructor arguments.
2. Call `createPortfolio()` from the owner. Read the receipt and then `portfolioOf(owner)`; verify the new controller's `owner()` equals the owner.
3. For three distinct robot IDs, call `createVault(robotId)`. After each receipt, read `vaultOf(robotId)` and `user()`; assert all vault addresses are distinct and owner-controlled through the controller.
4. For each vault, set exactly one executor, token permissions for WOKB and USDT0, the approved Uniswap router, and the robot-specific max trade amount. Verify every receipt with a readback. Executors must not be owners and must not receive withdrawal permissions.
5. Configure the cross-robot rule through the controller. Verify source and target robot IDs differ. Read back the rule and active/paused state.
6. Approve the exact WOKB amount from the owner and deposit `0.0001 WOKB` to each vault. If the owner starts with native OKB, wrap the exact principal first. Record token balances before and after each receipt.
7. Re-run the quote and set a deadline no more than one day ahead. Keep the quote, slippage calculation, calldata hash, and intended executor address in the evidence bundle.

## Owner-offline executor sequence

For each robot, run its independent process from `examples/robots/`. The owner wallet is not needed after the vault, permissions, executor, and capital receipts are verified.

1. The robot authenticates with only its own one-time credential.
2. `POST /v1/live/orders/prepare` returns a transaction whose `from` is that robot's executor, `to` is the owner controller, and chain ID is 196. The robot verifies all three before signing.
3. The executor signs and broadcasts the exact prepared transaction locally. OctoGate never broadcasts it.
4. The robot attaches the returned hash to its own order. The reconciliation worker reads the original transaction first, then the receipt; it records confirmed, failed, pending, or unknown without blind retries.
5. For a confirmed fill, the stored receipt includes the `SwapExecuted` fill and post-receipt token balances for the expected vault. Compare the vault delta with the event before treating the order as complete.
6. Repeat with the second and third executor wallets. Never reuse a credential or executor across independent robot demonstrations unless that shared scope is itself the explicit test.

## Negative and recovery evidence

Collect these as separate, labeled tests:

- With Atlas active and a Kestrel conflict configured, submit Kestrel's normal entry. Expect the controller/vault policy denial, no router swap event, unchanged vault balances, and a rejected/failed order record.
- Try the same direct controller call from a non-executor account. Expect a revert and no balance change.
- Set one robot paused and repeat an entry. Expect rejection; submit a risk-reducing exit and verify it remains permitted.
- Attempt a cross-robot self-reference. Expect frontend rejection and backend/contract rejection.
- Attach a different hash to an already attached order. Expect rejection and preserve the original hash.
- Restart the API and reconciliation worker. Read the order by scoped credential and verify the durable state and receipt metadata are unchanged.
- Withdraw each vault's remaining WOKB/USDT0 to the owner. Verify `to == owner`, receipts are confirmed, balances reach zero (within token units), and the owner receives the assets. Owner withdrawal is never delegated to the executor.

## Evidence bundle

Keep a JSON file outside the repository or in an explicitly reviewed redacted artifact. It must contain no private key or credential:

```json
{
  "commit": "release commit",
  "chainId": 196,
  "preflightFile": "mainnet-preflight.json",
  "owner": "0x…",
  "factory": { "address": "0x…", "deploymentHash": "0x…", "codeHash": "0x…" },
  "controller": { "address": "0x…", "creationHash": "0x…", "ownerReadback": "0x…" },
  "robots": [
    { "robotId": "hash only or public id", "vault": "0x…", "executor": "0x…", "setupReceipts": [], "orderIds": [], "transactionHashes": [], "withdrawalHashes": [] }
  ],
  "negativeTests": [{ "name": "conflicting entry", "transactionHash": "0x…", "result": "reverted before router" }],
  "balances": { "before": [], "after": [] },
  "cost": { "gasUsed": [], "okbSpent": "…", "principalReturned": "…" }
}
```

Explorer links are evidence aids, not substitutes for receipt and bytecode verification. Do not mark a genuine mainnet criterion complete from calldata, a prepared order, a fork trace, or a UI screenshot.

## Current release boundary

This runbook is complete and repeatable, but execution remains intentionally gated. No mainnet OctoGate factory address exists in this repository's current evidence, the TapeOut factory is unsealed, and no owner authorization for a mainnet broadcast has been supplied. The strongest completed claim remains genuine Breaker #17 plus genuine Uniswap V3 behavior on a disposable mainnet fork, with the 1952 testnet deployment explicitly synthetic.
