# X Layer TapeOut Accelerate compliance matrix

Reviewed: 2026-12-05. Submission has not been authorized or made.

Primary official source: [X Layer TapeOut Accelerate](https://web3.okx.com/xlayer/build-x-series). The [registration form supplied by the entrant](https://docs.google.com/forms/d/e/1FAIpQLScyVnDmyzxRyBxszLUWbwV5kVbpmZJ3JS6oyOxqjALRvhR1kg/viewform) could not be read by the automated read-only client, so form-only fields below must be checked manually before submission. Earlier Build X seasons must not be treated as this TapeOut round's rules.

| Requirement or criterion | Official source | OctoGate evidence | Status | Weakness and action |
|---|---|---|---|---|
| Use TapeOut circuits, contracts or on-chain data on X Layer | Official event page | Genuine processor `0x57F3…A355` and Breaker #17 allowed three X Layer mainnet swaps and denied Nova's conflicting entry | Meets with live receipts | Show the hashes and denial replay in `MAINNET_DEMONSTRATION_EVIDENCE.md`; retain the unsealed-factory disclosure. |
| Provide access link | Official event page | `https://octogate.penipex.com` | Meets | Keep public health, HTTPS and backups operational through judging. |
| Explain product, target users, acquisition, revenue and retention | Official event page | [COMMERCIAL_READINESS.md](COMMERCIAL_READINESS.md) and [SUBMISSION_PACKAGE.md](SUBMISSION_PACKAGE.md) | Meets as proposal | No customers or revenue are claimed. Keep `$15/month` explicitly illustrative. |
| Explain TapeOut use and relevant addresses | Official event page | [Public evidence](https://octogate.penipex.com/evidence) and [ledger](MAINNET_DEMONSTRATION_EVIDENCE.md) identify actual deployed addresses, receipts, and the denial replay boundary | Meets | Do not imply the reverted receipt alone exposes the circuit output. |
| Identify substantial new work during the event | Official event page | Factory, isolated vaults, scoped API/auth, PostgreSQL recovery, reference robots, public VPS, responsive workflows, TapeOut/Uniswap fork proof and trust gate | Prepared | Entrant must confirm project history and describe only event-period work accurately. |
| Submit before deadline | Official event page | Page lists December 7, 2026 at 23:59 UTC and calls it provisional | Not submitted | Owner must verify the page and submit explicitly. |
| Eligibility | Official event terms linked from event page | Entrant must be of legal age/entity, not restricted and able to complete required checks | User confirmation required | Do not infer nationality, residency or eligibility. |
| Intellectual-property rights | Official event terms | Repository code and project assets must be owned or properly licensed | Review prepared; user confirmation required | Confirm rights to branding, code and video assets. |
| No fabricated functionality/data | Official event rules | Sandbox, synthetic testnet, fork and live evidence are separated throughout UI and docs | Meets | Preserve labels in video and form answers. |
| User value and commercial potential | Official judging criteria | Solves fragmented multi-robot wallets, capital and permissions; freemium hypothesis and developer-led acquisition | Strong narrative; market validation pending | Avoid unsupported market size or willingness-to-pay claims. |
| Innovation | Official judging criteria | Isolated robot custody, owner-offline execution, cross-robot authorization and reusable TapeOut logic | Strong technical differentiation | Explain why Breaker #17 changes authorization and is not decorative. |
| Ecosystem integration | Official judging criteria | X Layer custody/execution, TapeOut Breaker #17 and genuine Uniswap V3 receipts | Strong bounded live evidence | Demonstrate customer value and do not extrapolate the proof into a production-safety claim. |
| Product readiness and UX | Official judging criteria | Public HTTPS product, wallet auth, onboarding, [visitor-isolated demo](https://octogate.penipex.com/demo), controls, activity and API | Substantial; manual wallet acceptance pending | Validate current OKX authentication, refresh, navigation and disconnect with the real extension. The earlier chain-mismatch warning did not recur after the user-confirmed mainnet switch; that is not yet full OKX acceptance. Do not repeat already completed mainnet transactions. |
| Demo video no longer than three minutes | Official event page and supplied registration form | [Approved V4 demonstration](https://youtu.be/v2EjqGCWVhw), 2:24.20; [acceptance record](VIDEO_V4_ACCEPTANCE.md) | Recorded and public; not submitted | Confirm playback in the form and keep simulated customer decisions separate from historical mainnet receipts and the replay. |
| Project logo 256×256 and under 10 MB | Supplied registration form; form unavailable to automated reader | `assets/octogate-logo-256.png` is 256×256 and 6,297 bytes | Prepared | Confirm appearance and requirement in the live form. |
| Team size maximum four | Supplied registration form; form unavailable to automated reader | No team roster inferred | User confirmation required | List no more than four actual contributors. |
| Offline finale | Supplied form; official page references offline Demo Day | No availability inferred | User planning required | Confirm availability/logistics only if shortlisted. |
| Follow official X accounts / join Telegram | Supplied form guidance; official page links community support | No social action taken | Form-only obligation unverified | Confirm current exact account/channel requirements in the live form; complete only through the entrant's own accounts. |
| Project X account, announcement or required mentions | Registration form unavailable to automated client | An unsent X draft is in [SUBMISSION_PACKAGE.md](SUBMISSION_PACKAGE.md) | Unverified | Confirm whether an account, post, tags or mentions are mandatory; owner must publish only after approval. |

## Published judging criteria: feature-to-evidence map

The official [TapeOut Accelerate page](https://web3.okx.com/xlayer/build-x-series) publishes the four criteria below. It does **not** publish criterion weights, a scoring formula or an AI-evaluation procedure. The registration form's additional fields remain unverified by our read-only client.

| Published criterion | OctoGate feature | Customer benefit | Implementation | Checkable evidence and limit |
|---|---|---|---|---|
| User value and commercial potential | One owner view across isolated robot accounts | Experiment with multiple strategies without fragmented capital and oversight | Factory/controller/vaults; scoped API; wallet onboarding | [Interactive simulated journey](https://octogate.penipex.com/demo), [commercial thesis](COMMERCIAL_READINESS.md); no customers or revenue claimed |
| Innovation | Stateful cross-robot entry coordination | Nova can wait while Atlas operates; Orion remains independent | Genuine Breaker #17 processor result gates vault entry, with independent conflict and financial checks | [Mainnet ledger](MAINNET_DEMONSTRATION_EVIDENCE.md) contains receipts and a separately reproducible denial replay; no audit claim |
| Ecosystem integration | X Layer custody/execution, TapeOut authorization, Uniswap V3 venue | One on-chain operating boundary for external robot signers | Chain-196 controller and three vaults, OrderGuard processor `0x57F…A355`, V3 router | [Historical evidence](https://octogate.penipex.com/evidence); synthetic testnet and fork evidence are separate |
| Product readiness and UX | Public owner application, wallet-free introduction, documented developer API | Owners can inspect controls and history; developers can integrate existing robots | Fastify/PostgreSQL worker, explicit wallet selection, three reference processes | [Public application](https://octogate.penipex.com), [reference examples](examples/robots/README.md), [capability matrix](CAPABILITY_MATRIX.md); real OKX sign-in/refresh/logout still require human acceptance |

## Form fields that must come from the user

- legal name, age/eligibility and nationality or jurisdiction;
- contact email, Telegram handle and project X account;
- team members, roles and backgrounds;
- recipient wallet if selected as a winner;
- attendance availability for an offline finale;
- final video URL and explicit approval to submit.

No form has been submitted.

The official page presents the deadline as provisional. The form could not be inspected with the read-only client, so its logo, team, social, video, and personal fields require a final human form check. No social post, application, or competition submission is authorized by this document.
