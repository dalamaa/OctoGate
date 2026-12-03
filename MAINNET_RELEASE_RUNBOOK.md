# OctoGate X Layer mainnet release runbook

## Completed bounded demonstration — 2026-12-03

The owner-authorized bounded competition demonstration completed on X Layer mainnet under the `0.0006 OKB` ceiling. The complete transaction ledger, receipts, replay evidence, final balances and exact cost are recorded in [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md). Do not rerun or extend the lifecycle without new explicit authorization. The final read-only refresh confirmed the direct Breaker and Uniswap dependencies, and the current-state fork suite passed 5/5 using the permanent public executor addresses.

For the current `20,000,001 wei` gas price, the conservative refreshed model uses `15,925,933` lifecycle gas plus `903,000` intrinsic gas. The 30%-buffered gas amount is `0.000437552279877613 OKB`; proof principal is `0.00015 OKB`; total requirement is `0.000587552279877613 OKB`. The conditional owner transfer amount is `0.000587006279850313 OKB`, while the source wallet separately pays the initial transfer fee already included in the total model.

Those pre-broadcast instructions are retained as historical guardrails. The transfer was subsequently verified at `0x2c2c1b7db1c97ecdfb7442675a9029b105ad208c0a561d12bb82bbd5964c8987`; no further funding or mainnet transaction is authorized by this runbook.

This is the repeatable runbook and post-run record for the authorized bounded demonstration. It does not expand the authorization beyond the enumerated lifecycle or `0.0006 OKB` ceiling. The OctoGate factory, portfolio and three vaults were deployed, the bounded trades and denial were reconciled, and cleanup was completed. Future use is read-only unless separately authorized.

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

The 2026-12-03 pre-run refresh at block `77,516,795` observed `20,000,001 wei/gas`, pool liquidity `63,966,387,684,087,333`, and a quote of `8,366` USDT0 base units for `0.0001 WOKB` (quoted gas `88,759`). A separate exact proof-size quote returned `4,191` base units for `0.00005 WOKB` (quoted gas `87,775`). These are historical volatile observations, not release constants. The final preflight at block `77,525,175` passed the owner-accepted trust gate; the unsealed-factory warning remains disclosed. The processor proxy hash, processor beacon slot, beacon hash, beacon implementation and renounced beacon ownership matched the accepted pins.

## Permanent signer custody and recovery

The public signer manifest is `deploy/mainnet-demo-addresses.json`. The owner is `0x4C5eF5484B2128206b0525F07574fAaBC403cD72`; executors are Atlas `0x4988654aaa1F072B23976B7D0772b274d5A5a35E`, Nova `0x653573607E66Cb652831839080fA996AE4626F6A`, and Orion `0xE7a9ca782Ad819A612155Df1F44319E5994e75be`. Never silently substitute another address.

Encrypted keystores live outside the repository under `~/Library/Application Support/OctoGate/mainnet-demo-20261203`. Directories are mode `0700`; keystores, encrypted backup copies and the checksum manifest are mode `0600`. Passwords are distinct and stored only in macOS Keychain services `com.octogate.mainnet-demo-20261203.owner`, `.atlas`, `.nova` and `.orion`, with matching role accounts. Use Keychain Access locally to recover a password; never paste it into chat, documentation, shell history, an environment file or the VPS.

Before funding, copy `encrypted-backups` and `SHA256SUMS` to an encrypted off-device backup. Keep that encrypted backup separate from Keychain recovery. After any restore, derive the public address and perform an offline sign/verify before accepting funds. Never use a temporary directory for a funded signer, never upload these keystores to the VPS, and never delete or replace a funded keystore without a verified recovery copy.

Recovery procedure, without exposing plaintext secrets:

1. Restore the encrypted role keystore from the permanent primary directory or encrypted off-device backup. Confirm its file mode is `0600` and its containing directory is `0700`.
2. In macOS Keychain Access, search for `com.octogate.mainnet-demo-20261203.<role>` with account `owner`, `atlas`, `nova`, or `orion`. Reveal the password only through the local Keychain UI when needed; never paste it into chat, a document, an environment file or a remote shell.
3. Use Foundry's interactive keystore password prompt to derive the address from the restored encrypted keystore. It must exactly equal the corresponding address in `deploy/mainnet-demo-addresses.json`.
4. Sign a fixed local verification message and verify the signature against that public address without broadcasting. A derived address alone is not a sufficient recovery test.
5. Verify the encrypted backup checksum against `SHA256SUMS`. If any address, signature or checksum differs, do not fund or transact from that wallet.

Conversation history, temporary execution records and the VPS are not recovery mechanisms. The owner should retain an encrypted off-device copy; that copy is a manual custody action and must not be uploaded by automation without permission.

## Funding model

The release-compiler fork lifecycle uses Solc `0.8.24` with the repository optimizer settings and measures all setup, three genuine proof swaps, one genuine circuit denial, three executor revocations and three withdrawals. The latest conservative complete-lifecycle test gas is `15,925,933`. Forty-two demonstration transactions—including three executor-funding transfers—add `882,000` intrinsic gas. The initial main-wallet-to-owner-wallet funding transfer adds one more `21,000`-gas transaction. Total modeled gas is therefore `16,828,933`.

| Bucket | Amount | Treatment |
| --- | ---: | --- |
| Gas before buffer at the refreshed price | `0.000336578676828933 OKB` | Non-refundable if spent |
| Buffered gas ceiling, including initial transfer (30%) | `0.000437552279877613 OKB` | Non-refundable only to the extent used |
| Three proof-size deposits (`0.00005` each) | `0.00015 OKB` | Potentially recoverable as swap output, subject to pool fees, slippage and price movement |
| Exact modeled requirement | `0.000587552279877613 OKB` | Below the hard `0.0006 OKB` ceiling by `0.000012447720122387 OKB` |

At the refresh, the main wallet `0x414d…9c29` held `0.00257346906261812 OKB`; the new owner and all three executors held zero. Transfer exactly `0.000587006279850313 OKB` to `0x4C5eF5484B2128206b0525F07574fAaBC403cD72` only after manual confirmation. The source wallet separately pays the simple transfer fee, estimated at `0.000000420000021 OKB`; the model reserves up to `0.000000546000027300 OKB` for it. The resulting buffered total is `0.000587552279877613 OKB`. No executor receives withdrawal or arbitrary-call authority.

Suggested maximum native executor funding, included in the gas bucket, is `0.0000086 OKB` for Atlas, `0.0000132 OKB` for Nova (one denied and one allowed call), and `0.0000086 OKB` for Orion. Use only the permanent manifest addresses, verify them against the configured controller, and fund only after the owner wallet is funded and the final gate passes. Return any executor residual after revocation where practical.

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
6. Deposit and wrap exactly `0.00005 WOKB` in each vault. Record native and token balances before and after each receipt. Do not raise this proof amount without a new budget decision.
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

- With Atlas active and Nova's conflict configured, submit Nova's normal entry. Expect the controller/vault policy denial, no router swap event, unchanged vault balances, and a failed order record whose reverted trace identifies the circuit path.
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

This runbook is complete and repeatable, and the bounded transaction set was authorized up to `0.0006 OKB`. Permanent owner/executor signers were verified. The genuine mainnet result includes one deployed factory, one portfolio, three isolated vaults, three successful robot fills, one genuine Breaker #17 denial, revocations, withdrawals and residual recovery. The 1952 testnet deployment remains explicitly synthetic and is not part of the mainnet evidence. No additional mainnet transaction is authorized by this release.
