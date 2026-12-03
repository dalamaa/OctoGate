# OctoGate submission package

Prepared: 2026-12-03. This package is not submitted; final submission remains an owner action.

## Project

**OctoGate — More strategies. More freedom. One platform.**

OctoGate is a unified operating platform for independent automated trading strategies on X Layer. A portfolio owner can bring compatible robots together, experiment with different approaches, coordinate their operation and manage independent capital and activity from one place. A robot developer keeps the strategy and signing responsibility while using a scoped API instead of rebuilding portfolio custody, permissions, transaction preparation and reconciliation.

### Problem and solution

Independent robots should not share a wallet, trust a central strategy service, or receive portfolio-wide authority. OctoGate gives each robot an isolated vault and credential, checks owner-defined restrictions before a swap, lets executors sign independently while the owner is offline, and leaves withdrawals with the owner.

### Target users and differentiation

- Portfolio owners who run multiple independent spot robots and need isolation, pause/exit controls, conflict rules and a readable audit trail.
- Robot developers who already have a strategy and need a restricted X Layer execution boundary.
- X Layer and TapeOut ecosystem participants who need a concrete financial-policy use case.

OctoGate is not a trading bot, AI strategy generator or strategy marketplace. Atlas, Nova and Orion are small standalone reference integrations used to demonstrate that boundary; they are not hosted strategies.

### Proposed model

Starter is proposed as a free tier for essential controls, a unified dashboard, basic history and limited robot capacity. A future Professional tier could add more robots, advanced policy composition, analytics, monitoring and operational convenience; `$15/month` is an illustrative validation hypothesis, not final pricing. Business pricing could cover higher API limits, organization controls and integration support. Safety controls, pause, recovery and withdrawals must never be paywalled. The current hackathon release has no paid service, revenue claim or payment flow.

## Links

- Public application: <https://octogate.penipex.com>
- Repository: <https://github.com/dalamaa/OctoGate>
- Developer API: `https://octogate.penipex.com/v1/openapi.json`
- Developer quick start: [backend/README.md](backend/README.md)
- Acceptance matrix: [JUDGE_ACCEPTANCE.md](JUDGE_ACCEPTANCE.md)
- Trust decision: [TAPEOUT_TRUST_DECISION.md](TAPEOUT_TRUST_DECISION.md)
- Mainnet runbook: [MAINNET_RELEASE_RUNBOOK.md](MAINNET_RELEASE_RUNBOOK.md)
- Customer-led 2:55 script: [CUSTOMER_DEMO_SCRIPT.md](CUSTOMER_DEMO_SCRIPT.md)

## TapeOut and X Layer evidence

OctoGate reuses genuine existing TapeOut OrderGuard Breaker #17 on X Layer mainnet. `RobotVault` calls the processor's `step` method; the result gates the narrow Uniswap V3 swap path. Three allowed swaps and one denied conflict receipt are recorded in [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md). OctoGate independently enforces custody and financial restrictions. No new container or circuit registration was required or purchased.

| Dependency | Address / identifier | Evidence boundary |
|---|---|---|
| TapeOut factory | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Existing X Layer mainnet deployment; currently unsealed and disclosed in [TAPEOUT_TRUST_DECISION.md](TAPEOUT_TRUST_DECISION.md). |
| Breaker processor | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` | Genuine processor used by the live vaults and denial trace. |
| Breaker circuit | `17` | All vectors pass; live allow and conflict-deny paths are evidenced. |
| Uniswap V3 factory | `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804` | Genuine X Layer mainnet infrastructure. |
| Uniswap SwapRouter02 | `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA` | Genuine router used by three confirmed proof swaps. |
| WOKB / USDT0 pool | `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082` | Genuine pool dependency; quote and liquidity must be refreshed before any future approval. |

The chain-1952 public deployment is intentionally synthetic. Its OctoGate factory is `0xdD11F20FB64eeC92A8dEE743eB375Ff46376C177`, controller `0x1ed8143163e55DF322265C53d0b77f29F39FCD18`, and three vaults are `0x62002210aab032CBB7ffdd9BA55c6d37AC32F77F`, `0x1fed775F5f9a04209Df7461690DcEc76fb55266E`, and `0x0640C6FE6eF4B58dAb553FbFB9C502DA2219D95E`. The policy/router there are test doubles and must not be presented as Breaker #17 or genuine Uniswap.

## Evidence available now

- Real MetaMask account authorization, chain-1952 authentication, signature verification and authenticated navbar state were manually observed. The current release still requires one final refresh/onboarding acceptance pass; OKX's persistent warning is disclosed rather than suppressed.
- Normal application routes contain no floating wallet diagnostic overlay, even with a legacy diagnostic preference or query string. The isolated troubleshooting surface is `/wallet-diagnostics`.
- Public Playwright smoke: `npm run test:browser:public`, passed at 1440×900 and 390×844; no wallet or blockchain write.
- Local browser smoke: `npm run test:browser`, passed landing, sandbox registration/funding/order/activity, controls, modal focus/Escape and responsive overflow.
- Standalone robot integration: `npm run test:robots` passed; Atlas momentum, Nova mean-reversion and Orion periodic-buy also ran independently against production with separate credentials, signers, hashes and receipts.
- Contract suite: `npm run test:contracts`, 18 passed, including direct-call self-conflict rejection.
- Fork suite: `npm run test:fork`, 5 passed, including live Breaker #17 vectors, genuine Uniswap V3 execution and conflict rejection.
- Application security, sandbox, wallet-auth and PostgreSQL persistence smokes passed. PostgreSQL coverage includes owner-scoped activity isolation, concurrent updates, restart recovery, durable receipt/fill metadata and post-receipt balances.
- Known synthetic testnet receipt: `0x869ffe9ce0ce2c3a0acc771a5b77f521bc6aafe4e77fcb58cefadd012cfb5540`, confirmed on chain 1952 for an owner-offline executor flow. It is synthetic policy/router evidence, not genuine TapeOut trading.
- Mainnet evidence includes factory/controller/vault deployment, three confirmed fills, Nova's genuine reverted conflict, revocations and withdrawals. Final preflight at block `77,525,175` passed the owner-accepted trust gate with the unsealed-factory warning; the factory implementation still differs from TAP-21 and remains explicitly disclosed.

## Security and limitations disclosure

The server does not store owner keys, robot executor keys, seed phrases or raw live credentials, and it never broadcasts. Robot credentials are scoped and hash-persisted. Owner-only withdrawal, executor scope, allowlists, limits, deadlines, slippage, duplicate protection, pause/exit behavior and the independent conflict guard are implemented and tested. The product is not audited or production-grade. MetaMask authentication was manually observed; any new owner transaction still requires explicit approval, and OKX's persistent network warning remains unresolved.

## Current three-robot evidence

| Robot | Reference strategy | Credential/executor boundary | Evidence |
|---|---|---|---|
| Atlas | Momentum | Independent credential and configured executor | Confirmed mainnet fill `0x783d…99e9`; credential/executor later revoked. |
| Nova | Mean reversion | Independent credential and configured executor | Conflict receipt `0xedaf…55f0`; later confirmed fill `0x2a78…d4da`; credential/executor later revoked. |
| Orion | Periodic buy | Independent credential and configured executor | Confirmed mainnet fill `0x73d8…72e8`; credential/executor later revoked. |

The historical chain-1952 owner-offline receipt used the earlier development labels Northstar/Kestrel/Meridian. It proves executor broadcast and reconciliation against synthetic policy/router components; it must not be relabelled as a genuine TapeOut or Uniswap trade.

## Suggested registration answers

- **Project name:** OctoGate
- **One-line pitch:** One owner-controlled portfolio for independent trading robots—isolated capital, scoped execution and financial rules on X Layer.
- **Problem:** Trying several robots often means fragmented wallets, balances, permissions and dashboards. That operational complexity increases mistakes and makes it difficult to know which robot can access which capital.
- **Solution:** OctoGate lets owners bring compatible independent robots into one portfolio, allocate isolated capital, configure enforceable boundaries, monitor activity, revoke access and withdraw independently. Robot developers keep their strategy and signer.
- **TapeOut use:** OctoGate calls genuine OrderGuard Breaker #17 to authorize an entry based on conflict state before the Uniswap router call. It fails closed and repeats the known conflict check independently; TapeOut does not control custody, withdrawal or the other financial restrictions.
- **X Layer value:** The product can bring legitimate automated execution, recurring gas use, DEX activity and robot developers to X Layer without creating artificial volume.
- **Business model:** Proposed freemium subscriptions around scale and operational convenience. Core safety and recovery remain free. No customers, revenue or final price are claimed.
- **Acquisition and retention:** Open-source robot examples and accurate developer documentation enable developer-led distribution. Owners return to monitor several robots, change allocations and controls, review activity and try new compatible strategies.
- **Current evidence:** Public HTTPS application, three standalone robot processes, wallet authentication, persistent PostgreSQL lifecycle records, genuine TapeOut/Uniswap mainnet receipts, a genuine circuit denial, owner revocations and withdrawals. Synthetic chain-1952 evidence remains separately labelled.
- **Repository:** `https://github.com/dalamaa/OctoGate`
- **Application:** `https://octogate.penipex.com`

Legal identity, eligibility, contact details, team biography, social handles, final video URL and offline-finale availability must be supplied by the entrant. Do not paste this text into the form without a final evidence review.

## 2:55 demonstration script

The canonical exact narration, screen actions and evidence requirements are in [CUSTOMER_DEMO_SCRIPT.md](CUSTOMER_DEMO_SCRIPT.md). It follows fictional trader Alex through Atlas, Nova and Orion; makes the Nova/Atlas TapeOut condition central; and contains an honest fork-only fallback if genuine receipts are not authorized and completed.

## Recording checklist

- Record the public URL and repository URL on screen.
- Keep the single sandbox banner visible whenever simulated data is shown.
- Do not display credentials, private keys, wallet seed phrases or shell environment values.
- Label every fork trace as disposable mainnet-fork evidence and every chain-1952 result as synthetic.
- If showing a wallet, show the chain ID and wallet confirmation; do not claim a transaction until a receipt is visible.
- Do not show a prepared calldata payload as a completed trade.
- Keep the video at or below the official recommended three minutes.

## Final manual acceptance checklist

Perform this as one consolidated wallet session so every wallet prompt is intentional:

1. Open `https://octogate.penipex.com` in the MetaMask profile, select MetaMask explicitly, authenticate once on X Layer mainnet (chain `196`), and verify the navbar address.
2. Reload and navigate between Portfolio, Robots, Controls, Activity and Developers. Verify the session restores without an account or signature prompt and no diagnostic overlay appears.
3. If the wallet has no portfolio, choose Create portfolio and approve that single factory transaction. Verify the controller is rediscovered after confirmation and reload; never use another owner's controller or sample live data.
4. Register three robots with distinct IDs, executors and names. Store each one-time credential outside screenshots and source control. Verify three distinct vault addresses.
5. Fund only with faucet testnet assets, configure separate limits/assets, add a non-self-referencing conflict, and verify readbacks. Exercise pause/resume and confirm withdrawals remain available.
6. Run Atlas, Nova and Orion with separate credentials. Verify permitted preparation, conflict/limit/asset rejection, unaffected-robot continuation and owner-scoped Activity updates. Any chain-1952 execution is synthetic policy/router evidence.
7. Show the already revoked credentials/executors, retained historical activity, owner withdrawal receipts and zero final vault balances. Do not send another mainnet transaction without new explicit approval.
8. Repeat OKX separately on X Layer mainnet only to classify its warning. Do not suppress the warning or treat a displayed chain name as proof; record `eth_chainId=0xc4`/`196`, provider identity and outcome through `/wallet-diagnostics` if needed. The diagnostics page reads the deployed `/v1/config`; it must not be used to claim compatibility until the real extension flow succeeds.

## Submission decision

The package and demo sequence are prepared, but the Google Form has not been submitted. Submission, video upload and any public representation of final acceptance remain owner-approved actions. The official page says existing circuits may be reused, requires a working access link plus a clear explanation of TapeOut usage and substantial new work, and currently lists **December 7, 2026 at 23:59 UTC** as the provisional deadline.

## Official event requirements checked

The official [X Layer TapeOut Accelerate page](https://web3.okx.com/xlayer/build-x-series) states that entries must use TapeOut circuits, contracts or on-chain data on X Layer (or run on X Layer DeWEB), provide an access link and explain the ecosystem use, describe the product, target users, reach and proposed revenue model, and identify substantial new work for an existing project. It lists user value/commercial potential, innovation, ecosystem integration, product readiness/UX and a recommended video length of no more than three minutes as judging criteria. It currently lists the provisional submission deadline as **December 7, 2026 at 23:59 UTC**. The form has not been submitted.
