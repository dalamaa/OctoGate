# OctoGate bounded mainnet demonstration evidence

Date: 2026-12-03  
Network: X Layer mainnet, chain `196`  
Public application: <https://octogate.penipex.com>  
Execution revision: `e06e2635ecebe3b53e3234a26ad0537a2a15e4ef`

This document records one owner-authorized, proof-size competition demonstration. It is not a production-safety claim. The contracts are unaudited, and the official TapeOut factory remains unsealed with the accepted provenance mismatch described in [TAPEOUT_TRUST_DECISION.md](TAPEOUT_TRUST_DECISION.md).

## Deployed system

| Component | Address | Evidence |
| --- | --- | --- |
| Permanent owner | `0x4C5eF5484B2128206b0525F07574fAaBC403cD72` | Funded wallet and controller owner readback |
| Portfolio factory | `0xCC103a1e5B4Efc392f5a703abe9B4aCB32Ee080c` | [deployment](https://www.oklink.com/x-layer/evm/tx/0x391017130f53829af2a2a86e662d1fe668cf59e63d8b8e2ae44007b0e9bff6dc) |
| Portfolio controller | `0x02F6498885FEd94c67e0507841D2d2e2AA387958` | [portfolio creation](https://www.oklink.com/x-layer/evm/tx/0x5cb421d5ac1896058127403b5d7d0e1b306183fda96e3f42d62bd2f857622019) |
| Atlas vault | `0x69301cFfbD0162644281483f2ea529C454B0E697` | [vault creation](https://www.oklink.com/x-layer/evm/tx/0x2dcbb20ba22af5e60d3cc852fb71dc7f2246ae41bf79975cdb94883e1fe70fe6) |
| Nova vault | `0x7Fc65B7540068c6e68fAB5Eed7dF55A1A3B2d048` | [vault creation](https://www.oklink.com/x-layer/evm/tx/0xfcd19707d4efdf11df8ea6011368e13686acd0a2355dee2e59df561552cf28ef) |
| Orion vault | `0x2139f736b0F029f140f32Db2D83DCC1EA422436D` | [vault creation](https://www.oklink.com/x-layer/evm/tx/0x480ef58e34bf5ba30a094eb151cab5974e80fc05e1b26b67d380509f050625cc) |
| Genuine TapeOut processor | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` | Breaker circuit `17` |
| Genuine Uniswap router | `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA` | WOKB/USDT0 fee tier `500` |

The factory maps the owner to the controller. The controller and all three vaults read back the expected owner, processor and circuit. Atlas, Nova and Orion used different robot IDs, vaults, scoped API credentials and executor wallets.

## Genuine execution evidence

| Result | Transaction | Receipt evidence |
| --- | --- | --- |
| Atlas momentum entry allowed and swapped | [0x783d…99e9](https://www.oklink.com/x-layer/evm/tx/0x783d16ac749354863d1c4629109d03e62c65717fd83dff96d9ca5ffe5f4499e9) | Success at block `77,524,211`; gas `281,210`; `50,000,000,000,000` WOKB in, `4,040` USDT0 base units out |
| Nova entry denied while Atlas was active | [0xedaf…55f0](https://www.oklink.com/x-layer/evm/tx/0xedafd8c929370c91b0db83aa628d86ed3f616a4dc28f34efc9c024f21b2e55f0) | Reverted at block `77,524,529`; gas `121,507`; no fill and unchanged vault balances |
| Orion periodic entry independently allowed | [0x73d8…72e8](https://www.oklink.com/x-layer/evm/tx/0x73d88e0163f66da5dd2a9ddae19aebae5f3b412e35adf8f2d3e098e4209a72e8) | Success at block `77,524,742`; gas `281,196`; `50,000,000,000,000` WOKB in, `4,044` USDT0 base units out |
| Owner marked Atlas inactive | [0xb519…0b94](https://www.oklink.com/x-layer/evm/tx/0xb51909d4e6a76af6d7cb7d7fc48198c2c3f546fa742fab9d69e1ee22feb10b94) | Success at block `77,524,778`; gas `26,064` |
| Nova mean-reversion entry became eligible and swapped | [0x2a78…d4da](https://www.oklink.com/x-layer/evm/tx/0x2a78e2ac2dd0088cdc11fd32b5aef2a8466b65cd9de1381cc381dc55fab8d4da) | Success at block `77,524,833`; gas `283,430`; `50,000,000,000,000` WOKB in, `4,046` USDT0 base units out |

Atlas, Nova and Orion ran as separate local strategy processes while the owner browser was not involved. The API prepared calldata but did not hold an executor key or broadcast; each executor signed locally and attached its receipt to its scoped durable order.

## TapeOut decision evidence

The final preflight at block `77,525,175` passed the accepted trust gate and recorded:

- processor proxy and beacon path pinned;
- circuit beacon owner `0x0000000000000000000000000000000000000000`;
- circuit implementation `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`;
- Breaker #17 shape `4/1/1/11`;
- allow vector `0x04`: next state `0x00`, output `0x01`;
- conflict vector `0x0c`: next state `0x01`, output `0x00`;
- nonzero WOKB/USDT0 pool liquidity and a live quote;
- the sole warning that the official TapeOut factory remains unsealed.

The public RPC does not expose `debug_traceTransaction`. A deterministic previous-block replay of Nova's confirmed reverted hash shows the exact path:

1. `PortfolioController.executeSwapV3` derived `otherRobotActive = true`.
2. `NovaVault.executeSwapV3` called the genuine processor with `step(17, 0x00, 0x0c)`.
3. The processor read beacon implementation `0x977f…9B2` and returned state `0x01`, output `0x00`.
4. The vault reverted with `PolicyDenied()` before any Uniswap-router call.
5. Replay gas `121,507` exactly matched the mainnet receipt.

This is genuine TapeOut denial evidence, not an API rejection. The reverted receipt cannot retain an event because EVM reverts discard logs; the hash, receipt, input calldata, previous-block state and replay command make the evaluation independently reproducible.

## Revocation, withdrawals and final custody

On-chain executor revocations:

- Atlas: [0xaa11…4af8](https://www.oklink.com/x-layer/evm/tx/0xaa11571d836c6003f5055759ecdc0acb06bd9e26af05d9286771a535c2174af8)
- Nova: [0xa2c9…d20d](https://www.oklink.com/x-layer/evm/tx/0xa2c92444024c51bef5d1bce12a2a12b195f155241cb026cfa202b3d66b3cd20d)
- Orion: [0x9703…f84c](https://www.oklink.com/x-layer/evm/tx/0x9703df25115cbc8f8c3f83d1f1cbcf0e5157b7e289c9ac03774794cb3903f84c)

Owner-only output withdrawals:

- Atlas `4,040` USDT0: [0x5486…83d3](https://www.oklink.com/x-layer/evm/tx/0x5486b827d4cc6af864f0e885994242952b7286378ebaff7affdb687365be83d3)
- Nova `4,046` USDT0: [0xa029…8b49](https://www.oklink.com/x-layer/evm/tx/0xa02953bf8c71c326d24ed66d14c386582807e3170374b54ca4a1d645d5e88b49)
- Orion `4,044` USDT0: [0xe789…f4fb](https://www.oklink.com/x-layer/evm/tx/0xe7897eb6722ccbf19fb73e49cec57056871cdc59a041f2d6de954124762df4fb)

Residual executor OKB was returned to the owner through [Atlas](https://www.oklink.com/x-layer/evm/tx/0x20fbbb10d786ef33829f499c457e6eeb7b517f9a99735a22161f7e1323b1f329), [Nova](https://www.oklink.com/x-layer/evm/tx/0x18c04a810d6cbfdfe5b4491b68dd5233fd1cd6889e7449803117099e264d145a), and [Orion](https://www.oklink.com/x-layer/evm/tx/0x23adaa8a1b02800378cb48434de6ab91c46be417725edc881652e1e3d49480b7).

Final readback:

- owner: `120,805,604,040,280 wei` native OKB, `0 WOKB`, `12,130` USDT0 base units;
- every executor: `0` native OKB and no pending nonce;
- every vault: `0` native OKB, `0 WOKB`, `0 USDT0`;
- every controller executor mapping: zero address;
- all three scoped API credentials: revoked;
- four durable activity records retained: three confirmed fills and one failed conflict receipt.

## Exact budget reconciliation

| Item | Wei | OKB |
| --- | ---: | ---: |
| Manual funding value | `587,006,279,850,313` | `0.000587006279850313` |
| Manual funding-transfer fee | `420,000,021,000` | `0.000000420000021` |
| Owner setup gas | `290,444,914,522,245` | `0.000290444914522245` |
| Proof, transition, revocation, withdrawal and residual-return gas | `25,755,761,287,788` | `0.000025755761287788` |
| Total non-refundable gas, including funding fee | `316,620,675,831,033` | `0.000316620675831033` |
| Final owner native balance | `120,805,604,040,280` | `0.000120805604040280` |
| Proof principal converted and recovered | `150,000,000,000,000` WOKB input | `12,130` USDT0 base units at owner |

The complete funded footprint was `0.000587426279871313 OKB` including the manual transfer fee, leaving `0.000012573720128687 OKB` below the authorized `0.0006 OKB` ceiling. The accounting identity closes exactly:

`final owner native + converted proof principal + all gas = funded value + funding-transfer fee`.

Pool fee, slippage and market conversion are reflected in the recovered USDT0 amount. The USDT0 output is recoverable owner capital, not an OKB gas refund.

## Evidence boundaries

- The 1952 deployment remains synthetic and is not part of this genuine mainnet proof.
- TapeOut made the Breaker allow/deny decision. OctoGate independently enforced executor identity, vault isolation, token/router allowlists, trade amount, deadline, duplicate request IDs, conflict state and owner-only withdrawal.
- The contracts and third-party infrastructure are unaudited. The accepted unsealed-factory provenance risk remains disclosed.
- No server, VPS, repository file, database row or evidence artifact contains owner or executor private keys.
- Competition submission remains separately approval-gated.
