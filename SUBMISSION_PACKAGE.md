# OctoGate competition submission package

Prepared 2026-12-05; final video and links updated 2026-12-07. **Not submitted.** The V4 demonstration is approved and public; the entrant must still approve the application and provide identity, eligibility, team, and social information personally.

## Copy-ready project description

**Name:** OctoGate

**Tagline:** More strategies. More freedom. One platform.

**Supporting line:** Explore freely. Automate confidently. Stay in control.

**Customer promise:** Yours is to define the rules. Ours is to make it happen.

**Elevator pitch:** One owner-controlled X Layer portfolio for multiple independent trading robots, with isolated capital, scoped execution and TapeOut-powered strategy coordination.

OctoGate is an owner-controlled execution and trade-management platform for independent spot trading robots on X Layer. Experimenting with several strategies normally fragments capital, permissions, and activity across wallets and dashboards. OctoGate brings those robots into one portfolio while isolating each robot's capital in its own vault. Owners set per-robot limits, allowed assets, pause and exit controls, and a directed cross-robot condition; they can revoke access and withdraw independently. Developers keep their own strategies and executor signers, authenticate through scoped credentials, and submit transactions outside the owner's browser. The public browser-local demo lets visitors configure and test broader customer-defined calendar, market, performance and conditional-action concepts without misrepresenting them as live enforcement. OctoGate is not a trading bot, strategy marketplace, or AI prediction service.

**TapeOut's meaningful role:** The genuine X Layer OrderGuard processor evaluates existing Breaker circuit #17 before a vault can enter a Uniswap V3 swap. During the bounded mainnet demonstration, Nova's active conflict produced a failed on-chain transaction; a deterministic previous-block replay shows the processor returning deny `0x00` and no router call. Atlas and Orion executed independently, and Nova later executed after Atlas became inactive. OctoGate repeats the known conflict condition and independently enforces custody, executor scope, allowlists, limits, deadlines, duplicate protection, and owner-only withdrawals. No TapeOut container or new circuit was purchased. The failed receipt alone does **not** expose the internal circuit result; the replay and preflight vectors are separate evidence.

**Target users:** Portfolio owners experimenting with multiple compatible robots, and existing robot developers needing owner-defined financial boundaries without surrendering strategy or signing control. **Differentiation:** one owner portfolio with independently funded vaults and robot-specific credentials, plus a verifiable TapeOut coordination decision. **Acquisition:** open-source examples, developer documentation and ecosystem discovery are proposed channels, not measured traction. **Retention:** owners would return to monitor activity and adjust allocations/permissions; no retention statistics are claimed. **Revenue hypothesis:** a free essential tier, with future paid convenience, capacity and organizational support; emergency controls, revocation and withdrawals stay free. No paying customers, revenue or price validation is claimed.

**Secondary audiences:** Experienced automated traders, AI-agent developers who already own their strategy logic, trading teams and automation platforms. A single-bot dashboard shows one strategy; separate accounts fragment capital and oversight. OctoGate's value is the shared owner experience with independent robot boundaries, not strategy creation.

**Ecosystem roles:** OKX Wallet is a customer wallet-onboarding option, not a mandatory wallet. X Layer settles real owner/executor transactions and contract-enforced restrictions, creating legitimate gas use. TapeOut Breaker #17 makes the programmable conflict-authorization decision; its circuit use is real but no per-evaluation fee revenue is claimed. OctoGate unifies the customer experience, custody boundaries, scoped API, independent execution preparation and monitoring. The direct Uniswap V3 integration creates genuine DEX activity; no wash trading or manufactured volume is proposed.

**Future plans, not current promises:** Validate the free-core/future-Pro/business model with actual users; independently audit the contracts and third-party trust boundary; mature normalized accounting, reorg recovery and monitoring before any unrestricted financial use. A live general conditional-rule system needs trusted data, non-bypassable enforcement, action authority and reconciliation. The demo's price-triggered close is a request preview, not an actual closure. Do not describe proposed percentage/weekly drawdown/scheduling controls or 10,000-robot capacity as implemented today.

**Release acceptance boundary:** The public `/demo` remains browser-local. Its focused Overview/Robots/Allocation/Individual protections/Trading conditions/Global automation/Test/Activity journey applies saved browser-local protections and rules to its own simulated order checks, not just outcome cards. The application's separate persisted sandbox has individually configurable robot protections and a Global automation editor whose simulated rules affect API sandbox order decisions; composed rules can monitor persisted robot financial observations independently from their affected targets using explicit rule-wide AND/OR semantics. These two simulations do not share state. Owner-set price/performance scenarios and realized outcomes are not live feeds or verified fills. None of these advanced rules are enforced against direct live executor calls. Five illustrated avatar choices and optional presentation details are local to each browser, not cross-device robot identity. Simulated allocation/recovery requires review and confirmation, but no real funds move. Commit `f149d7e` was synchronized to GitHub `main` and the existing VPS; public HTTPS Playwright and focused desktop/mobile screenshot acceptance passed with no public-demo API writes or horizontal overflow. Live OKX extension sign-in/refresh/logout remains an owner acceptance step; the customer-led V4 recording is complete.

**Substantial work during the competition period:** owner-owned factory/controller/vault contracts, scoped developer API and authentication, durable PostgreSQL order/reconciliation records, independent robot examples, public HTTPS deployment, controls and activity UX, genuine TapeOut/Uniswap proof, trust preflight, and browser-tested customer walkthrough. Entrant must check the project's actual timeline before making this claim in the form.

## Public links and evidence

- Application: <https://octogate.penipex.com>
- Wallet-free interactive Alex demo (simulated only, per-visitor browser storage): <https://octogate.penipex.com/demo>
- Historical X Layer mainnet evidence: <https://octogate.penipex.com/evidence>
- Read-only human/AI evaluation guide: <https://octogate.penipex.com/evaluation>
- Machine-readable evidence: <https://octogate.penipex.com/evaluation.json> and <https://octogate.penipex.com/llms.txt>
- Repository: <https://github.com/milinames/OctoGate>
- Developer API: <https://octogate.penipex.com/v1/openapi.json>
- Project logo file: [`assets/octogate-logo-256.png`](assets/octogate-logo-256.png) (256×256 PNG, 6,297 bytes).
- Final approved V4 demonstration video (2:24.20): <https://youtu.be/v2EjqGCWVhw>.
- Full [mainnet evidence ledger](MAINNET_DEMONSTRATION_EVIDENCE.md), [trust disclosure](TAPEOUT_TRUST_DECISION.md), [judge acceptance](JUDGE_ACCEPTANCE.md), [compliance matrix](COMPETITION_COMPLIANCE.md), and [V4 video acceptance record](VIDEO_V4_ACCEPTANCE.md).
- [CUSTOMER_DEMO_SCRIPT.md](CUSTOMER_DEMO_SCRIPT.md) is an archived earlier recording plan, not the final video's transcript.

| Genuine mainnet component | Address / transaction |
|---|---|
| OctoGate factory | `0xCC103a1e5B4Efc392f5a703abe9B4aCB32Ee080c` |
| Owner portfolio controller | `0x02F6498885FEd94c67e0507841D2d2e2AA387958` |
| Atlas / Nova / Orion vaults | `0x69301cFfbD0162644281483f2ea529C454B0E697` / `0x7Fc65B7540068c6e68fAB5Eed7dF55A1A3B2d048` / `0x2139f736b0F029f140f32Db2D83DCC1EA422436D` |
| TapeOut OrderGuard processor / circuit | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` / Breaker `17` |
| Atlas / Orion confirmed swaps | `0x783d16ac749354863d1c4629109d03e62c65717fd83dff96d9ca5ffe5f4499e9` / `0x73d88e0163f66da5dd2a9ddae19aebae5f3b412e35adf8f2d3e098e4209a72e8` |
| Nova restricted / later allowed | `0xedafd8c929370c91b0db83aa628d86ed3f616a4dc28f34efc9c024f21b2e55f0` / `0x2a78e2ac2dd0088cdc11fd32b5aef2a8466b65cd9de1381cc381dc55fab8d4da` |

All three executors and scoped API credentials were revoked; all three vault balances were withdrawn to zero. Historical activity remains evidence, not a claim of current funding or activity. The browser-local Alex demo has no wallet, API, or blockchain writes and must never be represented as the mainnet execution. Chain-1952 historical synthetic testnet proof and disposable fork tests are separate from the above receipts.

## Security and claim boundary

The contracts are unaudited. The official TapeOut factory is unsealed and its implementation differs from the TAP-21 reference; the owner accepted this only for the bounded proof. The directly pinned processor/beacon and Breaker vectors passed the documented preflight. This does not establish production safety. The server holds no owner/executor private keys and does not broadcast. No additional financial transaction is authorized. The user confirmed an OKX Wallet switch from testnet `1952` to mainnet `196` through the selected provider with no subsequent mismatch warning; OKX signature authentication, session refresh/navigation, and logout still require real-extension acceptance. MetaMask compatibility must remain intact.

## X announcement draft — do not post without entrant approval

> More strategies. More freedom. One platform. OctoGate lets X Layer portfolio owners experiment with independent trading robots while keeping capital isolated and permissions under their control. We demonstrated genuine TapeOut Breaker #17 authorization and Uniswap V3 execution on X Layer mainnet—including a denied conflicting entry and owner withdrawal. Explore the wallet-free demo: https://octogate.penipex.com/demo. Verify historical receipts and the trust disclosure: https://octogate.penipex.com/evidence. #XLayer #TapeOut

This draft claims no revenue, customers, audits, guaranteed returns or current funded robot activity.

## Entrant-only checklist

1. Open the [official TapeOut Accelerate page](https://web3.okx.com/xlayer/build-x-series) and live application form. The page currently lists **2026-12-07 23:59 UTC** as a *provisional* deadline; confirm it immediately before submission. Form-only requirements could not be independently read by the automated client.
2. Confirm legal eligibility, code/logo/video rights, project history, team size/roles, contact details, recipient wallet, project X/Telegram details, and any offline-finale availability. Do not invent these fields.
3. Use the approved [V4 video](https://youtu.be/v2EjqGCWVhw) (2:24.20) and [acceptance record](VIDEO_V4_ACCEPTANCE.md). Confirm the link plays and that the simulated Alex story remains distinct from historical explorer receipts and the labelled circuit replay.
4. Check `assets/octogate-logo-256.png` (256×256, 6,297 bytes) against the live form. Confirm any current social-follow or channel obligations in the form; no account action has been taken here.
5. Recheck public links, wallet acceptance and disclosures. The owner must explicitly approve submission; the video is public, but no form, social post or competition entry has been made by this documentation pass.
