# OctoGate 2:50–2:55 customer-led recording plan

Prepared 2026-12-05. No video has been recorded or uploaded. Alex is fictional; the `/demo` interactions are browser-only simulations. The separate `/evidence` page indexes historical genuine X Layer mainnet receipts and a labelled deterministic replay. Atlas, Nova and Orion are standalone reference integrations, not commercial customer robots.

| Time | Exact screen action | Narration | Evidence boundary |
|---|---|---|---|
| 0:00–0:20 | Show `https://octogate.penipex.com` and its primary actions. | “Alex is a trader who wants to try momentum, mean reversion and periodic buying. But separate robot accounts, balances and permissions make experimenting harder. OctoGate brings independent strategies into one owner-controlled portfolio.” | Public URL visible. Alex labelled fictional. |
| 0:20–0:45 | Open `/demo`; keep its simulation banner visible. Show three robot cards and separate virtual balances. | “This is Alex’s interactive walkthrough. Each strategy has its own illustrative capital and rules. Alex can explore the experience without connecting a wallet or risking funds. These numbers are simulated in this browser.” | No claim of live capital or current robot activity. |
| 0:45–1:10 | Allocate virtual capital, set one robot’s maximum order/asset, and show the virtual reserve updating. | “Alex moves capital to the strategy they want to try, sets a maximum order and allowed asset, and keeps the rest in reserve. One robot’s permissions do not become another robot’s permissions.” | Show controls and updated balances, not a trade receipt. |
| 1:10–1:35 | Keep Atlas active. Check Nova’s simulated entry and show rejection; check Orion and show an allowed decision. Pause Atlas and retry Nova. | “Alex’s one coordination rule says Nova may enter only while Atlas is inactive. Nova waits, while Orion stays free to operate. When Alex pauses Atlas, Nova becomes eligible. This preview shows the customer decision, not a transaction.” | The browser demo makes no API or chain write. An allowed decision is not a fill. |
| 1:35–2:05 | Open `/evidence`. Show Atlas and Orion genuine receipt links, Nova failed receipt, Atlas deactivation and Nova’s later successful receipt. | “The real bounded X Layer mainnet demonstration followed that pattern. Independent Atlas and Orion executors signed genuine Uniswap V3 swaps outside the owner’s browser. Nova’s conflicting transaction failed while Atlas was active, then succeeded after Atlas became inactive.” | Show chain-196 explorer receipts `0x783d…99e9`, `0x73d8…72e8`, `0xedaf…55f0`, `0xb519…0b94`, `0x2a78…d4da`. Do not say the explorer alone proves the internal circuit output. |
| 2:05–2:30 | Keep `/evidence`’s “What TapeOut decided” and full-ledger link visible. Briefly show ledger replay explanation. | “TapeOut Breaker 17 made the entry decision. A previous-block replay shows its genuine processor denying Nova, followed by a vault revert before the router. OctoGate independently enforces capital isolation and owner recovery. The replay is separate from the failed receipt. These unaudited contracts are not a production safety guarantee.” | Replay `step(17, 0x00, 0x0c) → deny 0x00`; no on-chain event survives the revert. Show the unsealed-factory trust disclosure. |
| 2:30–2:50 | Show revocation/withdrawal links and final zero-vault state on `/evidence`; return to product promise. | “After the proof, the owner revoked every executor and API credential, then withdrew the vault outputs. The vaults are empty today. Developers keep their strategy and signer. We plan a free core and will validate future paid convenience tools with real users. Owners stay in control.” | Historical final state, not a current funded portfolio. Commercial model is proposed, not launched. |
| 2:50–2:55 | Hold title card with public URL and repository URL. | “OctoGate. Explore freely. Automate confidently. Stay in control.” | End at or before 2:55. |

## Planned narration transcript

This text matches the narration column above. It is a script, not a transcript of a recorded video.

> Alex is a trader who wants to try momentum, mean reversion and periodic buying. But separate robot accounts, balances and permissions make experimenting harder. OctoGate brings independent strategies into one owner-controlled portfolio.
>
> This is Alex’s interactive walkthrough. Each strategy has its own illustrative capital and rules. Alex can explore the experience without connecting a wallet or risking funds. These numbers are simulated in this browser.
>
> Alex moves capital to the strategy they want to try, sets a maximum order and allowed asset, and keeps the rest in reserve. One robot’s permissions do not become another robot’s permissions.
>
> Alex’s one coordination rule says Nova may enter only while Atlas is inactive. Nova waits, while Orion stays free to operate. When Alex pauses Atlas, Nova becomes eligible. This preview shows the customer decision, not a transaction.
>
> The real bounded X Layer mainnet demonstration followed that pattern. Independent Atlas and Orion executors signed genuine Uniswap V3 swaps outside the owner’s browser. Nova’s conflicting transaction failed while Atlas was active, then succeeded after Atlas became inactive.
>
> TapeOut Breaker 17 made the entry decision. A previous-block replay shows its genuine processor denying Nova, followed by a vault revert before the router. OctoGate independently enforces capital isolation and owner recovery. The replay is separate from the failed receipt. These unaudited contracts are not a production safety guarantee.
>
> After the proof, the owner revoked every executor and API credential, then withdrew the vault outputs. The vaults are empty today. Developers keep their strategy and signer. We plan a free core and will validate future paid convenience tools with real users. Owners stay in control.
>
> OctoGate. Explore freely. Automate confidently. Stay in control.

## Recording gates

Pre-open the public [product](https://octogate.penipex.com), [interactive demo](https://octogate.penipex.com/demo), [historical evidence](https://octogate.penipex.com/evidence), and [full ledger](https://github.com/dalamaa/OctoGate/blob/main/MAINNET_DEMONSTRATION_EVIDENCE.md). From the evidence page, pre-open the linked Atlas, Nova-denial, Orion, Atlas-deactivation, Nova-success, revocation and withdrawal explorer receipts. Verify the browser tabs' chain and hash before capture; do not open unrelated wallet tabs or credential-bearing terminals.

- Rehearse the live public screens and verify every linked receipt before recording. A recording of local or staging UI is not a public-product demonstration.
- Keep the `/demo` banner visible while using fictional balances. Never cut from a simulated allowed order directly to a historical receipt as if they were the same event.
- Do not display keys, credentials, tokens, signatures, session storage, browser extensions' unrelated accounts, or server environment values. No new transaction is needed.
- If a real wallet is shown, use read-only authentication only after manually verifying connection, refresh, navigation and disconnect; do not let an unresolved OKX flow interrupt the core recording.
- Inspect the final export for audio, readability, accurate labels, URL visibility and duration below the official recommended three minutes. Submission and upload require separate owner approval.
