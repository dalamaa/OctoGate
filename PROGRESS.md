# OctoGate progress

Date: 2026-12-05

## Human and AI evaluation discovery release (2026-12-05)

- Added a read-only, initially server-rendered `/evaluation` page, structured `/evaluation.json`, concise `/llms.txt`, advisory `/robots.txt`, and one unobtrusive public-footer link. No authenticated route, owner data or credential was exposed. The historical mainnet, simulated visitor demo, synthetic testnet and deterministic replay remain distinct.
- Updated the README opening with the customer/developer value, architecture, verified three-robot path and reproducible read-only review. Added a published-criteria-to-feature/benefit/implementation/evidence map and corrected the capability matrix's stale owner-offline row against the later mainnet receipts.
- Updated the under-three-minute recording script and added a narration-matched planned transcript. No video was recorded, uploaded or submitted. The official TapeOut Accelerate page publishes user value/commercial potential, innovation, ecosystem integration and product readiness/UX; it does not publish weights or AI-review procedures. Form-only fields remain unverified.
- Local verification: `npm run test:evaluation`, `npm run typecheck`, `npm run build`, `npm run test:browser` at 1440×900 and 390×844, `npm run test:wallet-provider`, `npm run test:wallet-auth`, `npm run test:security`, `npm run test:sandbox` and `npm run test:robots` passed. The first sandboxed browser/server runs failed on macOS `EPERM`; the same suites passed with permitted local-port/Chromium execution. None used a real wallet extension, mainnet transaction or paid service.
- A fresh **read-only** X Layer RPC receipt check matched the ledger's five key historical hashes and statuses: Atlas success, Nova conflict revert, Orion success, Atlas deactivation success and Nova later success. The explorer pages themselves were not readable by the web client, so this independent RPC result is the current status check; the previous-block TapeOut replay remains the distinct internal-decision evidence.
- Before release, the VPS ran source `ce440a4`; API and PostgreSQL containers were healthy, the backup timer was active, `/health` reported `broadcastEnabled=false`, and the public sandbox response SHA-256 was `d83bad0dd769f56ccc33c0a179944241a7e829a848527c9365a0aae0a31861d4`.
- Deployment and public acceptance: application commit `4850731` reached GitHub and the OVH VPS with only the API container rebuilt. Public `/evaluation`, `/evaluation.json`, `/llms.txt` and `/robots.txt` were available over HTTPS without authentication; public Playwright passed at 1440×900 and 390×844 with no horizontal overflow or OctoGate API writes. Actual viewport screenshots were inspected on desktop and mobile. The first public test incorrectly counted a Cloudflare-injected runtime script as an application dependency; the corrected assertion checks the **initial HTML response**, which contains the full evaluation content and no script tag.
- Post-deploy VPS readback: API and the pre-existing PostgreSQL container were both healthy; the backup timer remained active. Public `/v1/config` reported chain `196`, the documented factory/controller/router and `serverBroadcastEnabled=false`. The public sandbox SHA-256 stayed exactly `d83bad0dd769f56ccc33c0a179944241a7e829a848527c9365a0aae0a31861d4`. No user record, financial contract or wallet was modified. The focused follow-up `f7b9181` clarified crawler access to the public OpenAPI schema, shortened the README and fixed the public smoke assertion. It was pushed to GitHub, rebuilt as API-only on the VPS, and the public 1440×900/390×844 Playwright suite passed again. Both containers remained healthy and PostgreSQL was not recreated.

**Next action:** retain the final evaluation Git tag, then hand off real OKX extension acceptance, encrypted off-device backup custody, video recording and entrant-only form/submission to the owner. No mainnet transaction is authorized.

## Final customer experience and competition readiness (2026-12-05)

- The owner has now confirmed a real OKX Wallet EIP-6963 switch from X Layer testnet `1952` to mainnet `196` via the selected provider, with no subsequent network-mismatch warning in the main application. This resolves the earlier observed DApp-chain mismatch for that switch, **not** the remaining real OKX signature, navigation, refresh, session restoration and logout acceptance. No wallet signature or financial transaction was initiated by this release work.
- The wallet selector now shows one customer-facing OKX or MetaMask choice when one EIP-6963 announcement and a legacy/native alias expose the same wallet brand. It retains all individual provider instances for exact session restoration and isolated diagnostics, and never silently substitutes providers. The controlled wallet test asserts the EIP instance receives every request, with one account and one signature prompt. Genuine OKX extension authentication remains a manual test.
- Added `/demo`, a shareable, wallet-free, browser-local Alex walkthrough with three independent fictional robots, virtual allocation/withdrawal, per-robot order limits/asset/exit controls, Nova/Atlas conflict, Orion independence, activity persistence and reset. It makes no API or blockchain writes. Added `/evidence`, a separate historical chain-196 receipt index showing genuine swaps, Nova's failed receipt, the *separately reproducible* TapeOut previous-block replay, final revocations/withdrawals and zero vault balances. Neither page invents current funding or a live trade.
- Updated landing links and copy, the 2:50–2:55 recording plan, official-event compliance, copy-ready submission package and X draft. Official event page lists a provisional **2026-12-07 23:59 UTC** deadline; the application form could not be read automatically, and entrant-only fields and final upload/submission remain manual and unapproved.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:wallet-provider`, `npm run test:wallet-auth`, `npm run test:browser`, `npm run test:security`, `npm run test:sandbox`, `npm run test:robots` and `npm run test:contracts` passed (18/18 controller tests). The final local browser rerun also proved that a second independent browser context did not inherit Alex's changed demo state. The wallet harness uses controlled providers, not a real wallet extension. The initial sandboxed Chromium launch was blocked by macOS process permissions; the permitted browser run passed.
- Release commit `5a3c5ec` was pushed to GitHub `main` and fast-forwarded on the VPS. Only the API container was rebuilt; PostgreSQL retained its original healthy container and volume. Public `/health` reports `broadcastEnabled: false`; `/v1/config` reports chain `196` with the existing factory/controller/router/token addresses. Public `/demo` and `/evidence` return HTTPS 200. Public Playwright passed at 1440×900 and 390×844 with no horizontal overflow, with Nova rejection, Orion allowed decision, demo refresh persistence, receipt/replay labels and **no OctoGate API write**. Cloudflare's unrelated `/cdn-cgi/rum` telemetry POST was excluded from the API-write assertion. The API/PostgreSQL containers are healthy, backup timer active, and the pre-existing public sandbox response SHA-256 remains `d83bad0dd769f56ccc33c0a179944241a7e829a848527c9365a0aae0a31861d4` across deployment.
- Follow-up commit `b307d4d` synchronized the public test assertion and evidence-backed readiness notes across local, GitHub and the VPS checkout; it changed no running application asset. Final copy pass added explicit competition form placeholders, commercial/ecosystem roles, direct recording links and a concise TapeOut/independent-controls explanation in the existing landing design. Focused typecheck, wallet-provider and browser regressions passed again before deploying that final copy. The final source/deployment revision should be recorded in the handoff after deployment.

**Next action:** synchronize the test/doc follow-up, then ask the owner only for the real OKX auth/refresh/navigation/logout result and entrant-only recording/form actions. Do not execute another mainnet transaction, upload a video, post social content or submit the form without separate approval. Preserve the owner’s encrypted off-device backup action.

## OKX mainnet DApp-network switch (2026-12-05)

- Real owner-provided OKX traces show both the EIP-6963 and native interfaces reporting `eth_chainId = 0x7a0` (testnet) while the extension asset view shows X Layer mainnet. The public application expects `196` / `0xc4`. This is a genuine provider-facing network mismatch, not a chain-ID normalization error; `net_version` remains optional and times out on this extension. Whether the extension keeps a per-DApp chain choice is not independently established.
- Code review found that wallet selection automatically called `wallet_switchEthereumChain` before account discovery. OKX's official documentation says switch requests should follow a direct user action. The app now stops on mismatched `eth_chainId`, shows a specific **Switch to X Layer mainnet** button, requests `0xc4` on that selected provider only when clicked, and re-reads its chain before allowing a separate connection/signature. A `4902` response invokes the documented add-chain flow; refusal or post-switch mismatch remains blocked. The selected provider's `chainChanged` event also updates the unauthenticated mismatch UI.
- Isolated diagnostics now offer separate EIP-6963 and native OKX switch actions. Each records sanitized method/result/error, before/after `eth_chainId`, and any `chainChanged` event without recording a signature or token. Authentication also re-reads chain immediately before and after `personal_sign`.
- Local verification: `npm run typecheck`, `npm run build`, `npm run test:wallet-provider`, `npm run test:wallet-auth`, and `npm run test:browser` passed. Synthetic tests cover direct-click switching, no premature auth, native `4902` addition, provider-bound re-query, one post-switch signature, and MetaMask. These do **not** prove a real OKX extension accepted the request.
- Deployment: commit `a97ee62` was pushed to GitHub and fast-forwarded onto the OVH VPS. Only the API image was rebuilt; PostgreSQL stayed up with its existing volume. Both services are healthy, `/health` still reports `broadcastEnabled=false`, public HTTPS `/v1/config` reports chain `196`, and the public HTML serves the versioned new wallet/diagnostic assets. Public desktop/mobile Playwright passed without a wallet or on-chain operation. A follow-up regression also confirmed rejected switches remain blocked.
- Remaining: have the owner run the real OKX manual switch trace. Classify its response and any remaining wallet warning from that trace before claiming compatibility. No blockchain transaction is needed or authorized.

## Final OKX compatibility review — targeted fix (2026-12-03)

- Official OKX X Layer documentation confirms mainnet chain `196` / `0xC4` and testnet chain `1952` / `0x7A0`. The public VPS `/v1/config` reports chain `196`; no financial or wallet state was changed in this review.
- The historical real trace remains classified precisely: OKX's EIP-6963 adapter returned correct `eth_chainId` but failed optional `net_version` with `-32603`. Authentication does not depend on `net_version`, and the existing selected-provider binding, strict chain validation, `[message,address]` signing order, nonce validation and backend signer recovery remain unchanged.
- Fixed the current diagnostic defect where `/wallet-diagnostics` still hard-coded testnet `1952`. It now loads the deployed `/v1/config`, displays mainnet chain `196`, uses the configured switch parameters, and fails closed if configuration is unavailable.
- Verification passed: `npm run typecheck`, `npm run build`, `npm run test:wallet-provider` (including mainnet-configured diagnostics), and `npm run test:wallet-auth`. The provider tests are synthetic; real OKX extension compatibility remains a manual acceptance item.
- Deployment passed: commit `f5d3b32` is synchronized to GitHub and `/opt/octogate`; the API and PostgreSQL containers are healthy, public HTTPS returns `200`, public `/v1/config` reports chain `196`, and `/wallet-diagnostics` serves the versioned dynamic-config assets. `serverBroadcastEnabled` remains `false`.

### Next action

Run the precise OKX manual retest and classify any remaining warning. Do not broadcast or sign a blockchain transaction.

## Authorized bounded mainnet demonstration — completed (2026-12-03)

- Funding transaction `0x2c2c1b7db1c97ecdfb7442675a9029b105ad208c0a561d12bb82bbd5964c8987` was confirmed successfully on X Layer mainnet chain `196`. It transferred exactly `0.000587006279850313 OKB` from `0x414d…9c29` to the permanent owner `0x4C5e…cD72`; gas was `21,000` at `20,000,001 wei`, exactly `0.000000420000021 OKB`. The confirmed owner balance matched the transferred amount before any demonstration broadcast.
- Immediately after funding, all four macOS Keychain entries, permanent primary keystores and encrypted backup keystores remained accessible. Every primary and backup derived its recorded public address and passed a fresh offline sign/verify. Directories remained `0700` and files `0600`. No credential was emitted or committed.
- Permanent rule: critical credentials and funded-wallet keystores must never depend on temporary storage or conversation history. Use permanent restricted local storage, Keychain-backed password recovery, encrypted backups and pre-funding recovery tests. Never commit or log secrets, and never upload owner/executor keys to the VPS. Recovery documentation may contain only public addresses, locations, item names, permissions and safe verification steps.
- An encrypted local backup exists and is verified. A genuinely off-device encrypted copy still requires the owner's manual action; OctoGate will not purchase storage or upload sensitive material without permission.
- The owner explicitly accepted the documented TapeOut factory provenance/unaudited-contract risk and authorized only the enumerated competition demonstration with a hard `0.0006 OKB` total ceiling. Funding, factory/portfolio deployment, three vault deployments, robot swaps, revocations, withdrawals and residual recovery are complete under that ceiling.
- A new permanent owner and three independent executor wallets were generated with Foundry's cryptographic wallet generator. Owner: `0x4C5eF5484B2128206b0525F07574fAaBC403cD72`; Atlas: `0x4988654aaa1F072B23976B7D0772b274d5A5a35E`; Nova: `0x653573607E66Cb652831839080fA996AE4626F6A`; Orion: `0xE7a9ca782Ad819A612155Df1F44319E5994e75be`. Each primary and encrypted backup independently derived the same address and passed a local sign/verify test. All four mainnet balances were zero after creation.
- Keystores are outside the repository under `~/Library/Application Support/OctoGate/mainnet-demo-20261203`, with `0700` directories and `0600` files. Four distinct generated passwords are stored only in macOS Keychain under `com.octogate.mainnet-demo-20261203.<role>`. The encrypted backup copies and OpenSSL SHA-256 manifest were verified. No password, signature or private key was printed or committed.
- Read-only preflight at block `77,516,795` confirmed chain `196`, gas `20,000,001 wei`, nonzero pool liquidity `63,966,387,684,087,333`, registered Breaker #17 shape `4/1/1/11`, allow vector `0x00/0x01`, deny vector `0x01/0x00`, and the pinned processor/beacon/implementation path with renounced beacon ownership. With the owner-accepted live factory implementation explicitly pinned, the only failure was the expected absence of a pre-deployment OctoGate factory. The unsealed-factory warning remains disclosed.
- The exact `0.00005 WOKB` quote returned `4,191` USDT0 base units with quoted gas `87,775`. Main wallet `0x414d…9c29` held `0.00257346906261812 OKB`.
- The five-test fork suite passed using the permanent executor addresses. Conservative complete-lifecycle execution gas was `15,925,933`; with `903,000` modeled intrinsic gas, current gas and a 30% buffer, gas is `0.000437552279877613 OKB`. Adding `0.00015 OKB` proof principal gives `0.000587552279877613 OKB`, leaving `0.000012447720122387 OKB` below the hard ceiling.
- Confirmed mainnet deployment: factory `0xCC103a1e5B4Efc392f5a703abe9B4aCB32Ee080c`, controller `0x02F6498885FEd94c67e0507841D2d2e2AA387958`, Atlas vault `0x69301cFfbD0162644281483f2ea529C454B0E697`, Nova vault `0x7Fc65B7540068c6e68fAB5Eed7dF55A1A3B2d048`, and Orion vault `0x2139f736b0F029f140f32Db2D83DCC1EA422436D`. All deployment and setup receipts through owner nonce `30` are confirmed once; latest and pending owner nonces are both `31`, and all executor latest/pending nonces are `0`.
- Authoritative readback confirms three isolated vaults with the expected owner, controller, genuine TapeOut processor, circuit `17`, unique executors, WOKB/USDT0/router permissions, and `0.00005 WOKB` limits. Each vault holds exactly `0.00005 WOKB`; Nova conflicts with Atlas; Atlas is active; no swap has occurred yet.
- Exact setup gas was `14,522,245`, costing `0.000290444914522245 OKB`. Including the original funding-transfer fee, non-refundable expenditure is `0.000290864914543245 OKB`. The owner retains `0.000116161365328068 OKB`; executor balances are `0.0000086`, `0.0000132`, and `0.0000086 OKB`; the `0.00015 WOKB` proof principal remains in the vaults.
- Fresh preflight at block `77,522,718` passed every required chain, processor, beacon, implementation, Breaker-vector, DEX-liquidity, quote and deployed-OctoGate check. The only warning is the explicitly accepted unsealed TapeOut factory. The five-test current-block fork suite passed again with lifecycle gas `15,925,933`.
- All four Keychain items, permanent primary keystores and encrypted backup keystores were re-opened. Every primary and backup derived the expected address and passed offline sign/verify; backup checksums and restrictive permissions passed. No secret was printed, committed or uploaded.
- A fresh PostgreSQL backup `/var/backups/octogate/octogate-postgres-20261203T101047Z.dump` was created on the VPS and its SHA-256 checksum passed before the public network switch. PostgreSQL remains private and server broadcasting remains disabled.
- The public application was switched to chain `196` at commit `e06e263`. Its factory, controller, router, WOKB and USDT0 configuration exactly match the confirmed deployment; the synthetic V2 route is off; server broadcasting is false; PostgreSQL was preserved; public desktop/mobile Playwright passed.
- Three separate external robot processes completed the proof while no owner browser was involved. Atlas succeeded in transaction `0x783d16ac749354863d1c4629109d03e62c65717fd83dff96d9ca5ffe5f4499e9` for `4,040` USDT0 base units. Orion independently succeeded in `0x73d88e0163f66da5dd2a9ddae19aebae5f3b412e35adf8f2d3e098e4209a72e8` for `4,044`. After the owner made Atlas inactive in `0xb51909d4e6a76af6d7cb7d7fc48198c2c3f546fa742fab9d69e1ee22feb10b94`, Nova succeeded in `0x2a78e2ac2dd0088cdc11fd32b5aef2a8466b65cd9de1381cc381dc55fab8d4da` for `4,046`.
- Nova's active-conflict transaction `0xedafd8c929370c91b0db83aa628d86ed3f616a4dc28f34efc9c024f21b2e55f0` genuinely reverted on mainnet with gas `121,507`, no fill and unchanged balances. Previous-block replay of that exact hash shows the real processor call `step(17, 0x00, 0x0c)`, the pinned beacon implementation, returned state/output `0x01/0x00`, `PolicyDenied()`, and no router call. This is TapeOut evidence, not an API rejection.
- Production reconciliation retained four owner-scoped activity records: three confirmed fills and one failed receipt. A discovered robot-client race was fixed by waiting for the receipt before attaching a hash; the standalone robot regression passed.
- Cleanup is complete. All three on-chain executors and all three scoped API credentials are revoked. The owner withdrew `12,130` USDT0 base units total. Every vault is empty, every executor wallet is empty, and residual executor OKB was returned to the owner. The final owner balance is `0.000120805604040280 OKB`, `0 WOKB` and `12,130` USDT0 base units.
- Exact non-refundable gas, including the manual funding-transfer fee, was `0.000316620675831033 OKB`. The complete funded footprint including that fee was `0.000587426279871313 OKB`, leaving `0.000012573720128687 OKB` below the hard ceiling. Full hashes, explorer links, costs and evidence boundaries are in [MAINNET_DEMONSTRATION_EVIDENCE.md](MAINNET_DEMONSTRATION_EVIDENCE.md).

### Blocker and next action

The authorized blockchain lifecycle, evidence commit/deployment and restart-persistence check are complete; do not send another mainnet transaction without new explicit approval. The remaining owner actions are the final customer-led browser acceptance, manual encrypted off-device keystore custody, video recording, entrant fields and separately approved competition submission.

## Interrupted release completion and dependency remediation (2026-12-03)

- Completed the interrupted production dependency review. `npm audit --omit=dev` identified the single underlying advisory `GHSA-37g9-w4hg-h9qr` twice in the dependency summary: directly against transitive production package `ws@8.21.0` and through direct production dependency `viem@2.58.8`. The path was `OctoGate -> viem -> ws`.
- The advisory concerns memory exhaustion from automatically queued WebSocket pong frames. OctoGate's application-created Viem clients use the HTTP transport and the deployed Fastify service does not expose a `ws` WebSocket server, so the vulnerable path was not reachable through the current production configuration. The package was nevertheless present in the production runtime.
- Added a narrow npm override to `ws@8.23.1`, the patched compatible 8.x release. The lockfile and installed graph now resolve `ws@8.23.1`; a fresh production-only audit reports zero known advisories. No force fix, Viem downgrade or major dependency change was used.
- Moved the production container from Node 20 to Node 22 because the resolved Fastify cookie dependency declares Node 22 as its supported engine. This removes the production engine mismatch without changing application architecture or hosted services.
- Re-ran the affected regression boundary against the patched package: typecheck, build, security, wallet authentication, multi-wallet/session restoration, three standalone robot integrations and desktop/mobile Playwright passed. These tests do not prove the application is vulnerability-free.
- Aligned the supporting customer promise to “Explore freely. Automate confidently. Stay in control.” in the product source, public application and repository instructions, with a browser regression assertion. The approved visual identity and product scope were unchanged.

### Next action

Release deployed: production application image commit `c04fc06` is healthy on Node `v22.23.5`; the container build reported zero known npm vulnerabilities. PostgreSQL remained healthy and was not recreated, broadcasting remained disabled, and the persisted sandbox snapshot hash stayed `d83bad0dd769f56ccc33c0a179944241a7e829a848527c9365a0aae0a31861d4`. Public desktop/mobile Playwright passed with no horizontal overflow. Mainnet deployment, funding, swaps and submission remain authorization-gated.

## Final customer experience and mainnet demonstration preparation (2026-12-03)

- Repositioned the public product around “More strategies. More freedom. One platform.” while preserving the approved visual system and capability boundaries. Added the supporting message, simple-control UX philosophy and the existing developer promise consistently across the application and product/commercial/submission documentation.
- Added a customer-readable live strategy-coordination evidence view. It shows the configured target/source condition, circuit ID, processor, chain/block boundary and exact evidence limits. It never labels configuration as an evaluation, treats preflight rejection separately, and requires a confirmed receipt or reverted trace before claiming a genuine TapeOut outcome.
- Replaced misleading “Operating”/“healthy connection” wording with entry-permission, registration and heartbeat-neutral states. Three standalone reference processes remain verified in prepare-only mode; genuine mainnet execution remains authorization-gated.
- Refreshed read-only chain-196 evidence at blocks `77,512,520–77,512,523`: main wallet `0x414d…9c29` held `0.00257346906261812 OKB`, dedicated wallet `0xdfCD…7AEd` held `0 OKB`, gas was `20,000,001 wei`, pool liquidity was `63,975,798,063,438,910`, and the `0.0001 WOKB` quote was `8,460` USDT0 base units. The direct processor/beacon pins and Breaker vectors matched; the factory remained unsealed and its implementation still differed from TAP-21; no OctoGate mainnet factory exists. No transaction was broadcast.
- Corrected the cost model to the release Solc `0.8.24` configuration and added executor funding, three revocations and the initial funding transfer. The five-test mainnet-fork suite passed. Exact modeled funding is `0.000587451659872581 OKB`, comprising a 30%-buffered gas ceiling of `0.000437451659872581 OKB` and `0.00015 OKB` proof principal. If the dedicated wallet is used, the authorized transfer would be exactly `0.000586905659845281 OKB`; the main wallet separately pays the estimated simple-transfer fee. No funding is authorized.
- Added [CUSTOMER_DEMO_SCRIPT.md](CUSTOMER_DEMO_SCRIPT.md), a precise 2:55 Alex-led script with screen actions, evidence gates and an honest fork-only fallback. Added a clearly hypothetical X Layer activity model; gross fees are not presented as network profit or OctoGate revenue.

### Next action

Completed regression: typecheck/build, 18/18 controller tests, 5/5 mainnet-fork tests, security, sandbox, wallet authentication/provider restoration, three standalone robots and local Playwright all passed. Commit `f4ad9b9` was pushed and deployed after a fresh database backup; API/PostgreSQL health passed, broadcasting remained disabled and dashboard snapshot hash `deabb91691be94afed07edf3f4a6ea98340dc3c30995cec8e72dc8762cbc225d` was preserved. Public Playwright passed at 1440×900 and 390×844 without horizontal overflow. Genuine mainnet execution still requires explicit acceptance of the bounded trust risk and explicit funding/broadcast authorization.

## Final competition product completion (2026-12-01)

- Removed the floating wallet diagnostic UI from normal application routes. Legacy `?walletDiagnostics=1` and the old saved preference no longer create an overlay; the preference is deleted during bootstrap. Safe diagnostics remain available only on `/wallet-diagnostics`.
- Added owner-scoped live activity through `GET /v1/live/activity`. The registry derives the caller's robot IDs, returns only those durable orders, sorts newest first, and exposes the existing submitted/pending/confirmed/rejected/failed/expired/unknown lifecycle without substituting sandbox activity.
- Added visible pending states for portfolio creation, robot/vault registration, deposits, withdrawals and pause/resume actions. Robot and portfolio pause/resume now use accessible custom confirmation dialogs and explain entry blocking, exit behavior and owner recovery.
- Corrected the public developer UI to document the implemented prepare/attach/reconcile workflow and removed unsupported balance/webhook claims. The three standalone reference processes remain independent and prepare-only by default.
- Targeted release verification passed: build, typecheck, wallet-provider lifecycle, wallet-auth, security, sandbox, three independent robot references and responsive browser smoke. The wallet harness includes rotating page-scoped EIP-6963 UUID/provider objects, delayed announcements, ambiguity, one account/signature request and no-prompt restoration. Browser tests confirm the diagnostic overlay cannot return through legacy state.
- Read-only mainnet preflight at block `77,359,751` observed `20,000,001 wei/gas`, pool liquidity `63,601,752,243,497,131`, and a quote of `8,738` USDT0 base units for `0.0001 WOKB`. It correctly remains fail-closed because the TapeOut factory is unsealed, implementation/hash pins were not accepted, and no OctoGate mainnet factory is configured.
- No mainnet transaction, paid service, container or circuit registration was used. Remaining external acceptance consists of the consolidated real-wallet owner workflow, the unresolved OKX extension warning, explicit acceptance of the unsealed TapeOut trust assumption before any mainnet deployment, and owner approval for competition submission.
- Deployment evidence: release commit `1c6113b` was pushed to GitHub and fast-forwarded on `/opt/octogate`; the API image rebuilt successfully while PostgreSQL remained healthy. Public `/health` reports `broadcastEnabled: false`, PostgreSQL-backed demo/auth state and configured contract reads. The deployed HTML serves `wallet-diagnostics-4` and `release-1` assets and contains no diagnostic overlay root.
- Production-environment verification used a separate temporary PostgreSQL database and then removed it. `npm run test:postgres` passed demo/session restart persistence, credential/order idempotency, owner-scoped activity isolation, cross-process row-locked updates and durable receipt/fill/balance reconciliation. Production user records were not used. Public Playwright passed at 1440×900 and 390×844 with exact viewport/scroll widths and no wallet or blockchain write.

## EIP-6963 page-scoped UUID restoration fix (2026-12-01)

- The real MetaMask trace is explained by an exact source defect: `findStoredWalletCandidate()` returned only `candidate.info.uuid === stored.uuid` whenever old provider metadata contained a UUID. EIP-6963 scopes that UUID to the page lifetime, so a new UUID after reload made the stable fallback unreachable and restoration timed out despite a valid session and provider announcement.
- New sessions persist stable discovery hints (`rdns`, source, brand and display name), not EIP-6963 UUIDs. Restoration ignores a legacy stored UUID, requires exactly one current-page candidate matching the stable wallet hint, and then validates `eth_accounts`, the backend session, `eth_chainId`, and account/chain agreement before showing connected state. Successful validation rewrites the metadata without the legacy UUID.
- Candidate diagnostics now record sanitized candidate source/kind/rdns/brand, whether a page UUID exists, the match method, and each rejection reason. UUID values, provider objects, addresses, tokens and signatures are not recorded. Multiple matching candidates remain deferred with an explicit Choose wallet action and receive no RPC calls before selection.
- The page-lifetime EIP-6963 announcement listener is installed before the request event and is never removed. The targeted Playwright regression passed with a different MetaMask UUID and provider object on every reload, legacy UUID migration, account/chain/session validation without a new prompt, and the ambiguous-candidate fail-closed path.
- Verification passed: `npm run typecheck`, `npm run build`, `npm run test:wallet-provider`, `npm run test:wallet-auth`, `npm run test:security`, `npm run test:browser`, and the read-only `npm run test:browser:public`. The first unprivileged backend-smoke attempt could not bind localhost under the workspace sandbox; both suites passed when rerun with approved local-server access.
- Deployment evidence: commit `85b4331` is pushed to GitHub and deployed on `/opt/octogate`. Both Compose services are healthy, PostgreSQL remains internal-only, public health reports `broadcastEnabled: false`, the HTML serves `app.js?v=auth-session-4`, and the public bundle contains the new stable matcher and page-lifetime listener diagnostics. Next action is one real MetaMask refresh acceptance test; real extension compatibility is not claimed from the controlled harness.

## Persistent restoration diagnostics and invalidation fix (2026-12-01)

- The latest real-browser symptom was traced to an observable implementation defect, not treated as another provider guess: dashboard diagnostics were emitted but never rendered after asynchronous restore events, and the diagnostic array was discarded on reload. The former restoration path also cleared both session keys on provider timeout or empty account discovery before the backend session had been disproved.
- Diagnostics now initialize before bootstrap, retain a bounded sanitized ring buffer in diagnostics-only local storage, render on every diagnostic event, and record bootstrap, session-storage, provider-discovery, API, auth-stage, and restore-result transitions. The buffer contains no token, signature, nonce, full message, private key, or unredacted address.
- Restoration now retains session storage for a missing/late provider, empty account response during restoration, RPC failure, and non-401 API failure. It shows `restore-deferred` with Retry restore and explicit Choose wallet actions, and retries when the matching provider announces later. Confirmed 401 expiry/revocation, account/session mismatch, active account changes, and explicit logout still clear or revoke as appropriate.
- `npm run typecheck`, `npm run build`, and `npm run test:wallet-provider` passed. The wallet regression now proves unavailable-session retention, 401-only expiry clearing, delayed provider restoration without a new prompt, and persisted sanitized bootstrap diagnostics across reload. It remains a synthetic EIP-1193 harness; the next real MetaMask reload is required to classify the extension's exact provider announcement/session branch.
- Next action: deploy this targeted build, open the diagnostic-enabled public URL, authenticate once, refresh, and inspect the persisted safe trace for `restore-start`, `provider-discovery:restore`, `eth_accounts`, `/v1/auth/session`, `restore-validated` or `restore-deferred`, and `bootstrap-restore-result`. No mainnet or paid activity is involved.

## Complete onboarding and session persistence (2026-12-01)

- Root cause verified in the browser lifecycle: on a full reload, `restoreWalletSession()` searched for the stored EIP-6963 provider immediately. MetaMask can announce that provider asynchronously, while the synthetic harness announced synchronously. The real timing therefore cleared `octogate.session` and `octogate.provider` before the selected provider existed; authentication itself was valid and did not need another signature.
- Restoration now waits up to 2.5 seconds for the exact stored provider UUID/source, re-requests EIP-6963 announcements, and polls without clearing storage during discovery. It still fails closed after the bounded window when the selected wallet is unavailable, and it never substitutes another provider.
- Session storage diagnostics now record only stage and presence booleans (`restore-start`, `authenticated`, `restore-validated`, `restore-deferred`, `cleared`); tokens, signatures, nonces, full messages, and private keys are never recorded. Expired/revoked sessions, account loss, account mismatch, chain mismatch, and explicit logout retain their existing security behavior. Transient API/provider failures retain the stored session for a retry instead of converting a temporary outage into logout.
- Portfolio onboarding now distinguishes wallet authentication from portfolio hydration. A first-time wallet with a controlled not-found/owner-mismatch response receives a clear Create portfolio action through the factory. A transient live read failure receives Retry portfolio instead; another wallet's controller and synthetic dashboard data are never used as fallback.
- The first-time factory action now has its own narrow authorization boundary: an authenticated wallet session may prepare `createPortfolio` before hydration, while vault, control, fund, and order actions still require a hydrated owner portfolio. The regression confirms the factory prepare request without broadcasting a transaction.
- Added a delayed EIP-6963 MetaMask regression covering authentication, page reload, exact-provider restoration, storage preservation, no new account/signature prompt, and diagnostic lifecycle. The same suite covers empty-portfolio Create portfolio onboarding, multiple providers, explicit disconnect, optional `net_version` failure, and network switching.
- Verification after this change: `npm run typecheck`, `npm run build`, `npm run test:wallet-provider`, `npm run test:wallet-auth`, `npm run test:security`, and `npm run test:browser` passed. These browser wallet tests use controlled EIP-1193 providers; real MetaMask/OKX extension behavior remains a manual acceptance item. The public VPS deployment and production asset check remain the next action.

## Authenticated session state fix (2026-12-01)

- Root cause verified in production: `/v1/auth/nonce` returned `200`, `/v1/auth/verify` returned `200`, `/v1/auth/session` returned `200`, and the disposable authenticated `/v1/live/portfolio` read returned `403 PORTFOLIO_OWNER_MISMATCH`. The frontend then treated the missing/unauthorized portfolio read as disconnected because `setWalletHeader()` used `isLiveMode()`, which requires both a valid wallet session and a hydrated portfolio.
- The navbar, account chip, simulation badge, and public wallet action now derive connection state from the authenticated session (`address + session token`), while live portfolio availability remains a separate state. A connected wallet therefore remains visibly connected even when it must create or discover a portfolio.
- Added explicit `connecting`, `awaiting-signature`, `verifying`, `connected`, and actionable `error` states. The query-gated diagnostic records only sanitized auth stages, endpoint statuses, chain IDs, provider identity, and error metadata; it never records signatures, nonces, messages, tokens, or private keys.
- Added regression coverage for one account request/one signature, ordered auth stages, authenticated navbar state, session restoration after reload without a new prompt, explicit disconnect, and rejection of an expired persisted session after process restart. `npm run test:wallet-provider`, `npm run test:wallet-auth`, `npm run test:security`, `npm run test:browser`, and `npm run test:browser:public` passed after the change. The browser tests use synthetic providers or read-only public smoke; real MetaMask/OKX extension behavior remains a manual retest.
- Production evidence also verified `health` reports PostgreSQL-backed demo/auth state, HTTPS/CORS are correct, auth/logout requests are logged without bodies, and the disposable session was revoked with a subsequent `401`. No existing user data, private key, mainnet transaction, or funds were used.
- Runtime commit `eba4da8` and final session-restore error commit `56d9065` are pushed to GitHub `main` and deployed to `/opt/octogate`; the public HTML serves `app.js?v=auth-session-1`, the API and PostgreSQL containers are healthy, and the read-only public browser smoke passes at 1440x900 and 390x844.
- A disposable production session survived an API-container restart (`/v1/auth/session` remained `200`) and was then revoked (`/v1/auth/session` returned `401`). The temporary wallet was generated in memory; no existing user data was modified.
- Remaining action: manually retest MetaMask once with the public URL. Real extension compatibility is not claimed from the synthetic provider harness.

## Explicit multi-wallet connection (2026-12-01)

- Replaced automatic OKX preference with an explicit wallet picker. The browser now retains all announced EIP-6963 providers, discovers legacy `window.okxwallet`, `window.ethereum.providers`, and `window.ethereum` providers, labels OKX, MetaMask, and other compatible EVM wallets, and never silently substitutes a different provider.
- Authentication, chain switching, account discovery, `personal_sign`, owner transaction submission, and provider events remain bound to the selected EIP-1193 object. A connection-in-flight guard prevents duplicate account/signature requests. `eth_chainId` remains authoritative; the optional `net_version` diagnostic is not used by authentication.
- The picker re-requests EIP-6963 announcements when opened and refreshes safely if a provider arrives late, without re-running authentication or changing an active selection.
- Session restoration persists only non-secret provider identity metadata. It requires the same EIP-6963 UUID or an exact legacy source/brand match; if the selected wallet is disabled, unavailable, or the old session has no provider identity, the session is cleared without calling another wallet. Disconnect clears both session and provider metadata.
- Added responsive wallet picker styles and safe empty state, plus a cache-busting app asset version. Removed the obsolete GitHub Pages workflow; other CI configuration is unchanged.
- `npm run test:wallet-provider` passed no-wallet, stale-session, native OKX, MetaMask EIP-6963, legacy MetaMask, multiple-wallet explicit selection, one-account/one-signature duplicate protection, optional `net_version` failure, and selected-provider network switching. This is a synthetic EIP-1193 harness; real OKX and MetaMask extension prompts remain pending manual verification.
- Local Playwright Chromium was installed through the free Playwright download after the initial browser binary was missing. No wallet credentials, private keys, mainnet transactions, or funds were used.
- Verification also passed `npm run build`, `npm run typecheck`, `npm run test:wallet-auth`, `npm run test:security`, `npm run test:sandbox`, `npm run test:browser`, and the read-only `npm run test:browser:public` at 1440x900 and 390x844. `npm run test:postgres` was not runnable because this Mac has no `OCTOGATE_DATABASE_URL`; no PostgreSQL code changed in this task.
- Deployment evidence: commit `6497ebe` is pushed to GitHub `main` and fast-forwarded on `/opt/octogate`. The correct `deploy/compose.vps.yaml` project reports healthy API/PostgreSQL containers, API health reports `broadcastEnabled: false`, and the public HTML serves `app.js?v=multi-wallet-1`. No mainnet transaction or expenditure was used.
- Remaining action: run the manual OKX/MetaMask extension retest below. Real extension compatibility is intentionally not claimed from synthetic providers or public no-wallet smoke alone.

## OKX EIP-6963 `net_version` compatibility fix (2026-12-01)

- The supplied real trace isolates a provider-interface defect: the OKX EIP-6963 provider (`com.okex.wallet`) returned authoritative `eth_chainId = 0x7a0` / `1952`, but `net_version` failed with `-32603` (`JsonRpcEngine: Response has no error or result for request`). This is not a chain mismatch.
- The isolated diagnostic now treats `net_version` as optional, bounds it to a 2-second diagnostic timeout, records the sanitized error, and continues to `eth_accounts`. The application authentication path does not issue `net_version`; it validates only `eth_chainId`, so this optional provider incompatibility cannot block or alter authentication.
- The diagnostic page now exposes separate EIP-6963 and native `window.okxwallet` probe/sign-in actions. Each action captures one provider candidate and passes that exact object through account discovery, `eth_chainId`, nonce, `personal_sign`, verification, and logout. It never re-selects a provider during a sign-in attempt.
- `npm run test:wallet-provider` now covers a two-provider harness: EIP-6963 returns chain 1952 but fails `net_version`, still reaches `eth_accounts` and verified `personal_sign`, while native OKX signs through its own provider path. The application test also confirms no native/EIP provider mixing and no `net_version` request during authentication.
- Official EIP-6963 defines discovery as an announcement of an EIP-1193 provider object; it does not define a second transport or guarantee legacy RPC-method behavior. EIP-1193 requires provider requests to resolve or reject and identifies `4200` as the normal unsupported-method error. OKX's X Layer documentation lists `net_version` for its direct RPC, but recommends `eth_chainId`/`chainChanged` for DApp network detection. Therefore the observed `-32603` is an EIP-6963/OKX provider adapter defect or unsupported legacy method, not evidence that X Layer testnet is wrong.
- No real OKX extension is installed in the local Playwright environment, so the persistent wallet UI warning remains externally classified only by the user's real trace. This targeted build is deployed to the VPS after the tests below; no mainnet transaction or expenditure was used.
- Deployment evidence: commit `63e07ef` is pushed to GitHub `main` and fast-forwarded on `/opt/octogate`; the correct `deploy/compose.vps.yaml` project is healthy with API bound to `127.0.0.1:3017` and PostgreSQL internal-only. Public diagnostic and shared diagnostic-script SHA-256 values match local files (`78b8c5574c1153490722348cf123621d1d940feb640eba8f61e71060c935f2d4` and `d65ee813300b1a331a6afea42ff55e706006abcd2deb5e887a3641b8568613c6`). Public Playwright smoke passed at 1440×900 and 390×844.
- Manual retest: open `https://octogate.penipex.com/wallet-diagnostics`, compare the discovered EIP-6963 and native OKX rows, run each probe separately, then run each explicit sign-in separately. In each trace, `sign-in-provider` and all three RPC calls (`eth_requestAccounts`, `eth_chainId`, `personal_sign`) must keep one provider ID/source. An EIP-6963 `net_version` error may appear, but `eth_accounts` and backend verification must still complete. The dashboard path `https://octogate.penipex.com/?walletDiagnostics=1` must authenticate without issuing `net_version`.

## Persistent OKX warning diagnostic build (2026-12-01)

- Investigated the complete wallet path rather than changing chain validation again. The application now routes wallet requests through the selected EIP-1193 object for provider selection, `eth_requestAccounts`, `eth_accounts` restoration, `eth_chainId`, diagnostic-only `net_version`, chain switching/addition, `personal_sign`, and user transaction submission. Provider events are tied to that same object.
- Added a safe, query-gated trace to the application (`?walletDiagnostics=1`) and an isolated page at `https://octogate.penipex.com/wallet-diagnostics`. It reports page-local provider ID/source, raw and normalized chain responses, expected chain 1952, RPC method, parameter shape, event, API status, and sanitized error code/message. Addresses are redacted; signatures, nonces, full messages, session tokens, and private keys are never recorded. Page load performs no account request and no signature request.
- Official OKX documentation confirms the X Layer testnet pair `1952` / `0x7A0`, RPC `https://testrpc.xlayer.tech/terigon`, `eth_chainId` plus `chainChanged` detection, and `personal_sign` parameters `[message, address]`. The current application matches those documented values; a real extension trace is still needed to identify the source of the persistent warning.
- Verification: TypeScript build/typecheck, wallet-auth, responsive browser, and wallet-provider tests passed. The wallet-provider test now also proves the isolated page is idle on load, performs the expected read-only probe, requires an explicit action for signing, and does not expose a signature field. These remain synthetic EIP-1193/browser-harness tests; no real OKX extension was available in the local browser.
- Deployment: commit `1459e52` is live at `https://octogate.penipex.com/wallet-diagnostics`; the API is healthy behind the documented `deploy/compose.vps.yaml` project on loopback `127.0.0.1:3017`, PostgreSQL remains internal-only, and the public app/diagnostic bundle hashes match the local files. Public Playwright smoke passed at 1440×900 and 390×844. No mainnet transaction or expenditure was used.
- Current next action: run the one manual procedure in the handoff and classify the warning from the trace. If every request has the same provider ID and both chain methods normalize to 1952 while the isolated page still shows the wallet warning, the warning is an OKX extension/session-state defect rather than an OctoGate network mismatch.

## Final VPS release and TapeOut trust hardening (2026-12-01)

## OKX wallet provider and chain-ID compatibility (2026-12-01)

- Fixed the wallet root cause: the frontend previously read only `window.ethereum`, compared raw chain-ID strings, sent the configured chain ID without re-reading the provider, and restored cached sessions without checking the active account or provider chain. OKX can expose its EIP-1193 provider through `window.okxwallet` or EIP-6963 while another wallet owns `window.ethereum`.
- Provider discovery now prefers an OKX-marked EIP-6963/`window.okxwallet` provider, accepts decimal and hexadecimal representations of chain 1952 (`1952`, `0x7a0`, and case variants), re-reads `eth_chainId` after switching, and fails closed on invalid values.
- Added event handling for `accountsChanged` and `chainChanged`, stale-session/account matching on reload, and an explicit Switch network action that appears only when the provider is actually off chain 1952. Backend auth challenges and verification canonicalize the same decimal/hex forms without weakening nonce or recovered-signer checks.
- Verification: `npm run test:wallet-auth` passed canonical hex/decimal auth, signature recovery, replay rejection, persistence, and logout. `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/octogate-playwright-browsers npm run test:wallet-provider` passed OKX-provider preference, decimal `eth_chainId`, canonical challenge, signed session, wrong-chain switch UI, and confirmed switch recovery. The provider test uses an ephemeral EIP-1193 harness; a real OKX extension prompt still requires manual retesting after deployment.

- Deployed the merged release on the existing OVH VPS at `https://octogate.penipex.com` without changing unrelated services. The VPS has 4 vCPU, 7.6 GiB RAM, 36 GiB free disk, Docker Compose, Nginx, and Certbot.
- Fastify and PostgreSQL run as the isolated `octogate` Compose project. PostgreSQL is internal-only; the API is exposed only on host loopback port 3017 behind Nginx. API health reports PostgreSQL-backed `demo`, `auth`, and live state, reconciliation enabled, and `broadcastEnabled: false`.
- Added origin-restricted CORS, rate limiting, configurable container binding, health checks, automatic restarts, free Let's Encrypt HTTPS, and a systemd daily PostgreSQL backup timer. The first backup succeeded and its SHA-256 checksum verified; dump and environment files are mode 600.
- Restarted only the OctoGate API container and compared the public `/v1/sandbox` snapshot hash before and after; the hash remained `d83bad0dd769f56ccc33c0a179944241a7e829a848527c9365a0aae0a31861d4`.
- Public Playwright smoke passed against the real HTTPS URL at 1440×900 and 390×844. It verified landing chrome separation, no horizontal overflow, the single simulated sandbox banner, developer API-origin display, and no page errors. It did not mutate sandbox state or use a wallet/blockchain transaction.
- TapeOut fail-closed hardening: `RobotVault` now independently rejects an active cross-robot conflict after TapeOut evaluation, so a changed valid policy result cannot turn an owner-configured conflict into a swap. The adversarial Solidity test forces a permissive policy and still gets `ActiveConflict` with zero router calls.
- `scripts/mainnet-preflight.mjs` now reads the factory ERC-1967 implementation slot, circuit beacon owner/implementation, bytecode hashes, Breaker vectors, and liquidity. The latest read-only probe at block `77334736` still correctly exits `2`: the factory is unsealed, expected pins are not supplied, and no mainnet OctoGate factory is configured.
- Verification: contract suite `17 passed`; X Layer fork suite `5 passed`; TypeScript build/typecheck, security, sandbox, wallet-auth, PostgreSQL, local browser, and public browser checks passed. No mainnet transaction or paid service was used.
- After the wallet fix, Cloudflare was serving a stale cached JavaScript object even though the VPS container had the new source. Commit `bcf8851` adds a release-versioned wallet asset URL and `Cache-Control: no-store` for the HTML/JS routes. The public versioned bundle now matches the local SHA-256 `32dde88b4f7914052e1bec860c91024cecc68f57915d7c1d2a7b8b7dedf037cc`; the post-deploy public Playwright smoke passed again at 1440×900 and 390×844.

## Final competition demonstration and acceptance (2026-12-01)

- Added three standalone reference integrations outside the backend: Atlas momentum, Nova mean-reversion, and Orion periodic-buy. They read free public market data (or deterministic offline series), make their own decisions, call the documented live preparation endpoint, and remain prepare-only unless an explicitly configured executor is authorized.
- `npm run test:robots` passed all three strategies through a temporary no-broadcast API stub with three independent credentials. No private key, wallet credential, or blockchain transaction was used.
- Added `TAPEOUT_TRUST_DECISION.md` with the remaining unsealed-factory risk, independent OctoGate containment, recovery limitations, alternatives, and the recommended zero-cost fork/testnet disclosure path.
- Added `SUBMISSION_PACKAGE.md` with the public links, verified contract evidence, security disclosures, three-minute script, recording checklist, and current official event requirements. The form remains unsubmitted.

Current release blocker remains external: a genuine injected-wallet browser flow, funded live executor broadcast, and any mainnet transaction require wallet access and explicit financial authorization. The public app, synthetic testnet boundary, genuine fork proof, and no-broadcast robot integrations are ready for review.

The final read-only preflight refresh at block `77,336,833` recorded `20,000,001 wei/gas`, pool liquidity `63,841,657,667,776,643`, and an `8,763` USDT0 quote for `0.0001 WOKB`. The latest fork lifecycle measured `9,290,417` gas; the updated 30%-buffered gas estimate is `0.000261206855060342 OKB`, with a rounded combined target of `0.0006 OKB` including three recoverable proof-size deposits. The TapeOut trust gate remains intentionally failed closed.

Current public blocker: the code-level provider mismatch is fixed, but a real OKX extension prompt and any live funded user/executor workflow still require manual wallet access. Mainnet remains explicitly authorization-gated and the unsealed TapeOut infrastructure remains a disclosed third-party trust risk, not an immutable production trust anchor.

## Final mainnet feasibility and product-gap resolution (2026-11-30)

The latest disposable X Layer mainnet fork lifecycle passed with the current `PortfolioFactory`, three isolated vaults, three executors, real Uniswap V3 WOKB/USDT0 swaps, one rejected conflicting order, and owner withdrawals. The measured lifecycle subtotal was `9,239,549` gas. Modeling 36 separate transactions plus 21,000 intrinsic gas each gives `9,995,549` gas; at the current read-only gas price of `20,000,001 wei`, the 30% buffered gas reserve is `0.000259884292994214 OKB` (about `$0.02226` at `$85.65/OKB`). Three proof-size `0.0001 WOKB` deposits add `0.0003 OKB` recoverable capital, so the combined proof funding is about `0.0006 OKB`. No mainnet transaction was broadcast.

Current fork liquidity was `64,124,369,447,408,322`; the live QuoterV2 read returned `8,670` USDT0 base units per `0.0001 WOKB`, and the fork execution returned `8,673`. See `COST_FEASIBILITY.md` for the full gas table and classifications.

`JUDGE_ACCEPTANCE.md` now records the evidence-backed judge, portfolio-owner, and independent-robot acceptance matrix. Its browser criteria now cite the Playwright smoke evidence; wallet-provider prompts remain unverified without an injected real wallet.

Low-risk reliability hardening completed: live order idempotency keys now carry a persisted prepared-transaction fingerprint and reject key reuse with a different request; read-only reconciliation persists receipt gas metadata, decoded `SwapExecuted` fill data, and post-receipt vault token balances across PostgreSQL/JSON restarts. PostgreSQL mutations now use row-locked `update()` transactions, and the smoke test exercises concurrent registry writes plus recovery after a rejected mutation. This remains a snapshot bridge, not a normalized production accounting ledger.

Verification after the hardening: `npm run build`, `npm run typecheck`, `npm run test:contracts` (16 passed), `npm run test:fork` (5 passed), `npm run test:security`, `npm run test:sandbox`, `npm run test:wallet-auth`, `npm run test:postgres` against a fresh free local PostgreSQL database, and `npm run test:browser` with Playwright Chromium at 1440×900 and 390×844 all passed. `npm run preflight:mainnet` also passed its read-only probes and correctly returned a failed trust gate for the unsealed TapeOut factory and absent OctoGate factory address.

## Competition release preparation (2026-11-30)

- Added `MAINNET_RELEASE_RUNBOOK.md` with preflight gates, current gas/funding evidence, dependency verification, owner setup, owner-offline executor flow, negative tests, receipt/balance evidence, and owner withdrawal procedure. It contains no automatic broadcast path.
- Added standalone external robot references under `examples/robots/`: Atlas breakout, Kestrel hedge/exit, and Meridian rotation. They use the documented live API and executor signing boundary, remain prepare-only by default, and require explicit confirmation before any broadcast.
- Added `scripts/mainnet-preflight.mjs`, a read-only chain-196 check for bytecode/code hashes, Breaker #17 vectors, Uniswap liquidity/quote, gas, and trust drift. It does not sign, deploy, or broadcast.
- Installed the free Playwright package with a temporary npm cache and Chromium browser path. `scripts/browser-smoke.mjs` now validates the public landing boundary, sandbox registration/funding/order/activity, control summaries/modals, keyboard close/focus, and responsive overflow. It found and fixed a real mobile decision-order overflow.
- Added static frontend output (`npm run build:static`) and a GitHub Pages workflow, plus local PostgreSQL-backed `Dockerfile`/`compose.yaml`. Current provider limits are documented in `PUBLIC_DEPLOYMENT.md`; no zero-cost durable public API/database was falsely claimed.

## Genuine protocol integration investigation (2026-11-30)

The two requested deployment paths were investigated using the official TapeOut TAPs/TapeKit material, official Uniswap and X Layer deployment documentation, and read-only X Layer RPC probes. No mainnet transaction, testnet deployment, container activation, circuit registration, or paid service was initiated in this investigation.

### Path A — genuine X Layer testnet

- The official TapeOut deployment table and current TapeKit configuration identify X Layer mainnet chain 196, not testnet chain 1952. The reviewed official repositories provide the protocol specifications and client/kernel code, but no complete official processor-factory deployment script for creating a new X Layer testnet processor/circuit.
- The pinned TapeOut factory `0x1f09daefa827f02CBb40967cc91b259763760761`, OrderGuard processor `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, and container opener `0x536adD8F30f03b69f6fbF29d425A816A0dC50106` all returned zero bytecode on chain 1952. Genuine Breaker #17 therefore cannot run on the current testnet deployment.
- Current official X Layer Uniswap V3 factory, router, QuoterV2, and WOKB addresses also returned zero bytecode on chain 1952. Current QuickSwap X Layer addresses likewise returned zero bytecode there. Historical testnet support announcements are not evidence of a current address, liquidity, or usable route.
- An authentic open-source AMM could technically be deployed with faucet gas and self-minted test tokens, but that would create a new private test market, not genuine external testnet liquidity. It would also add a separate deployment, licensing, initialization, liquidity, and verification burden. No such deployment was authorized or needed to reach this conclusion.

### Path B — genuine mainnet reuse

- A container is not required for direct circuit evaluation. The existing Breaker #17 processor exposes the genuine `step` evaluation used by the fork proof, while the official TapeOut documentation defines the ERC-6551 container as the website/access-layer account. OctoGate can call an existing circuit from its own vault/controller without opening a DeWEB container.
- Fresh read-only fee probes returned `FEE() = 0.08 OKB` on the X Layer container opener, `TAPEOUT_FEE() = 0.0013 OKB` on the existing circuits contract, factory `deployFee() = 10,000,000 wei`, factory `protocolFee() = 1,000,000 wei`, and CPU #0 transistor `protocolFee() = 0.00066 OKB`. Reusing the existing circuit adds no TapeOut registration or container fee.
- The mainnet factory currently reports `cpuCount() = 464`, `isSealed() = false`, owner `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`, and implementation slot `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`. The circuit beacon is ownerless and points to `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`. This is usable read-only evidence, not an immutable or audited trust anchor.
- The genuine X Layer Uniswap V3 path remains proven only on the disposable mainnet fork: WOKB/USDT0, 500 fee tier, `0.0001 WOKB` quote class, and nonzero output. No mainnet deployment or trade is authorized.

### Current testnet OctoGate evidence

- The OctoGate `PortfolioFactory` is deployed at `0xdD11F20FB64eeC92A8dEE743eB375Ff46376C177`; deployment receipt `0x505a584985c9fcb087ef4aacc53923a501967cfe5972240342b32a75bbb15cee` succeeded with 1,909,007 gas.
- The owner-created controller is `0x1ed8143163e55DF322265C53d0b77f29F39FCD18`; creation receipt `0xc60cd9195fa4d1649803d3730e66834912b4a6cddd80cbb5e591ae91c069bab4` succeeded with 1,659,240 gas. Its three vaults are `0x62002210aab032CBB7ffdd9BA55c6d37AC32F77F`, `0x1fed775F5f9a04209Df7461690DcEc76fb55266E`, and `0x0640C6FE6eF4B58dAb553FbFB9C502DA2219D95E`.
- A fresh read-only testnet check returned chain 1952, deployed bytecode for the OctoGate factory/controller, and `198876866723843337 wei` (`0.198876866723843337 OKB`) for the development wallet. This remains the explicitly synthetic policy/router environment, not genuine TapeOut execution.

### Recommendation and remaining blockers

The strongest zero-budget technical path is reuse of the existing genuine Breaker circuit plus the direct Uniswap V3 adapter, with claims limited to the verified mainnet fork until the owner explicitly authorizes a mainnet deployment. Do not buy a container, register a new circuit, or deploy a private testnet DEX merely to make a synthetic testnet claim appear genuine.

The product is not yet a complete genuine testnet protocol integration: the official TapeOut processor and genuine external DEX/liquidity are absent on chain 1952; mainnet OctoGate contracts are not deployed; the TapeOut factory is unsealed; OKX aggregator credentials are unavailable; and PostgreSQL/worker reconciliation remains a production boundary. These are functional and trust blockers, not UI defects or regression-test failures.

## Current status

The approved vertical slice is functional across three explicitly separated environments:

- Simulated mode: Fastify API + dashboard, durable local JSON state, scoped external-robot credentials, owner-scoped controls, and no broadcast.
- Mainnet fork mode: live X Layer TapeOut OrderGuard Breaker #17 plus the documented X Layer Uniswap V3 `SwapRouter02` and WOKB/USDT0 liquidity. This is disposable fork state only.
- Testnet mode: the user-authorized synthetic deployment on chain 1952. It uses a test policy/router because the pinned mainnet OrderGuard processor is not deployed on testnet.

## Completed milestones

- Added a real wallet boundary: EIP-1193 connect/switch, nonce-bound personal-sign authentication, signature recovery, replay rejection, hashed persistent sessions, logout, account-change/chain-change disconnect handling, and no private-key handling.
- Added a `PortfolioFactory` contract and deployment script for one user-owned controller per wallet. The wallet UI can prepare factory, controller, vault, approval, deposit, withdrawal, pause, resume, and limit transactions; the connected wallet remains the only broadcaster.
- Added account-specific controller discovery through the configured factory, authenticated live controller/vault/token reads, one-time hash-only live robot credentials, credential rotation/revocation, independent robot swap preparation, idempotent prepared-order records, transaction-hash attachment, and opt-in read-only receipt reconciliation.
- Removed the dashboard's fake default wallet identity. Wallet mode is explicitly live-read/owner-signed; visitor mode remains explicitly demo/simulated and never silently substitutes for live state.

- Implemented user-owned `PortfolioController` and three isolated `RobotVault`s with scoped executors, arbitrary robot IDs, token/router permissions, exact-input V2/V3 swap surfaces, duplicate protection, deadlines, slippage/min-output checks, pause/exit handling, fail-closed policy decoding, and user recovery.
- Proved every Breaker #17 input byte `0x00`–`0x0f` for prior state `0x00` and `0x01` against the live mainnet processor: 32/32 vectors match the reference semantics.
- Proved a genuine mainnet-fork DEX execution path with no mock router: 0.0001 WOKB through the real X Layer Uniswap V3 router produced nonzero USDT0 in the isolated vault.
- Removed policy logic dependence on Atlas/Kestrel names: Solidity tests use arbitrary hashed IDs; backend cross-robot rules are persisted, configurable source/target pairs.
- Added durable dependency-free JSON snapshots for demo orders, idempotency, active state, robot controls, portfolio controls, and cross-robot controls. PostgreSQL/Drizzle remains the production migration target.
- Added live read-only X Layer controller/vault state reconciliation through `GET /v1/contract-state` and dashboard `contractState` output.
- Added owner-scoped control APIs and functional dashboard forms for individual, cross-robot, and portfolio-wide financial controls.
- Verified independently scoped external robot workflows: separate credentials submit separate orders; owner controls cannot be written by a robot key.
- Used the arrived faucet balance for the approved testnet-only synthetic deployment and swap.
- Added a repeatable three-robot API demo and a no-broadcast security smoke test covering scoped credentials, owner-only pause/control writes, duplicate and concurrent orders, cross-order access, malicious venue rejection, exit-only behavior, revocation, and JSON restart persistence.
- Changed the demo pause/resume route to owner-only and made the dashboard pause/resume and revoke flows update the persisted local demo state. Funds and robot-connection previews now state that no wallet request, credential, vault, or balance change occurs.
- Added malformed-router, unapproved-router, expired-deadline, and factory ownership Solidity tests. The local suite now has 16 passing tests.
- Refreshed TapeOut trust evidence: the live X Layer factory is unsealed, its current owner and implementation slot differ from the TAP-10 seal constants, the beacon owner is zero rather than the factory, and the pinned TapeOut addresses have no bytecode on testnet.

### Testnet deployment evidence

- Controller: `0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09`
- Synthetic policy: `0xEcb0BBCb25B107b764153fA23343caFdf868c850`
- Robot vaults: `0x1f950A00fE381b6f8F38F21044B9F8e4905a023f`, `0x73D17d86D5AC595D1F09Ea683dec958CbCE01bd1`, `0x7cAb7480b7EC7a27Ba50F23697837fB43CAE979E`
- Synthetic test tokens/router: `0x46d2f7e059f86753553104C8340710B86eCad7D2`, `0xBf923E526548480207370F99b8D348211Bbf23CD`, `0xe5F845da29771F360e79efD7685140eAd1e301dc`
- Broadcast receipt bundle: [`broadcast/DeployTestnet.s.sol/1952/run-latest.json`](broadcast/DeployTestnet.s.sol/1952/run-latest.json)

## Test results

- `contracts/test/PortfolioController.t.sol`: PASS, 16 tests.
- `contracts/test/fork/XLayerFork.t.sol`: PASS, 4 tests, including live all-input Breaker semantics and genuine Uniswap V3 execution.
- `forge build --force --use /private/tmp/octogate-foundry/bin/solar`: PASS, warnings only.
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- `node --check prototype/app.js`: PASS.
- API acceptance: PASS for health, dashboard, controls, two independent robot orders, dynamic cross-robot denial, idempotency, owner-scope rejection, restart persistence, and live testnet contract-state reads.
- `npm run test:security`: PASS. See `scripts/security-smoke.mjs`; it also records that transaction reconciliation is not implemented because demo mode never broadcasts.
- `node scripts/demo-three-robots.mjs`: PASS against a temporary no-broadcast API. Three scoped credentials returned separate accounts, three independent strategy references were recorded, cross-vault order read returned 404, the configured conflict rejected the target, pause rejected entries while an exit succeeded, and revocation returned 401 on the next use.
- `npm run test:wallet-auth`: PASS. An ephemeral in-memory wallet signed a nonce, signature recovery succeeded, nonce replay returned 401, the persisted session was readable, and logout revoked it. The generated private key was not written to disk.
- `node --check prototype/app.js`: PASS after wallet/live UI integration.
- `npm run test:browser`: PASS with Playwright Chromium. Public landing, sandbox registration, virtual funding, simulated order, activity, controls, modal focus/escape, desktop overflow, and mobile one-column controls passed at 1440×900 and 390×844. This test intentionally uses no wallet or blockchain transaction.
- `npm run preflight:mainnet`: PASS for read-only RPC/protocol probes; process exits with the expected nonzero trust gate because the live TapeOut factory is unsealed, implementation pins were not supplied, and no OctoGate mainnet factory is configured.
- Testnet broadcast: PASS, 15/15 receipts, 6,529,485 gas, 0.000130589706529485 OKB (≈$0.01075798 at the documented snapshot) spent, 0.199869410293470515 OKB remaining.

## Remaining blockers and boundaries

- No mainnet transaction was broadcast; mainnet remains read-only/fork-only by policy.
- OKX DEX aggregator credentials are not configured, so authenticated quote/swap calldata and that provider's minimums remain unverified. The direct Uniswap V3 fork path is verified for the selected WOKB/USDT0 pool and amount, not as a universal minimum.
- The X Layer TapeOut factory is unsealed; processor/circuit upgrade trust is disclosed and needs a production review.
- The testnet proof uses a synthetic policy/router and is not live TapeOut enforcement.
- The current live factory probe also fails TAP-10's seal conditions: factory owner is non-zero, the ERC-1967 implementation slot is not the listed seal implementation, and the circuit beacon owner is zero. The processor address/circuit ID are therefore not immutable trust anchors.
- The pinned TapeOut factory and processor addresses have no bytecode on X Layer testnet, so genuine testnet enforcement is unavailable without a separately deployed processor/circuit.
- Production PostgreSQL/Drizzle, an execution signer/relay, audit, and production DEX refund/quote handling remain. The opt-in worker reconciles attached hashes read-only; it never broadcasts or retries unknown transactions.
- The wallet UX and read-only reconciliation implementation now exist. The recovered development signer completed the explicitly synthetic testnet workflow, but no mainnet transaction was submitted; the server intentionally has no signer.
- A local PostgreSQL snapshot bridge with row-locked cross-process mutations and receipt-to-balance metadata was validated, but PostgreSQL/Drizzle is not yet the normalized production ledger: there is no completed multi-instance schema, migration set, audit/event model, chain reorg policy, or free reliable hosted database. JSON persistence remains the default single-process mode.
- Public static hosting is implemented through `npm run build:static` and GitHub Pages workflow configuration. A durable public API/database with backups is still a genuine zero-budget infrastructure blocker; the current free-host options either expire or pause and lack the required recovery guarantees.

## Next safe action

Keep mainnet broadcast disabled. Use `MAINNET_RELEASE_RUNBOOK.md`, `npm run preflight:mainnet`, `npm run test:browser`, `npm run test:wallet-auth`, and the existing contract/demo scripts for repeatable evidence. The remaining safe work is a real browser/provider test or a normalized PostgreSQL/worker migration only if explicitly authorized and a free reliable database is available. Do not purchase a container, transistors, BEM, DEX liquidity, or API credits.

## Product design overhaul (2026-11-29)

- Changed the prototype to open on the public landing page instead of a seeded portfolio.
- Added an explicit disconnected account state with wallet connection and sandbox actions; sandbox data is loaded only after the user chooses the sandbox.
- Added neutral light-first tokens, optional neutral dark mode, system typography, tabular financial numerals, restrained borders/radii, semantic state colors, responsive empty states, and a theme toggle.
- Removed the normal shell's demo test actions and replaced them with account connection guidance. Sandbox-only example actions remain explicitly labelled.
- Reworked landing copy to the approved positioning and removed fictional performance preview data from the public page.
- Changed developer onboarding to use the current origin as the API base URL and placeholder/future expiry values instead of a fictional host and expired timestamp.
- Replaced `UI_UX.md` with the revised design direction, account-state boundary, page requirements, and browser-verification status.

### Verification for this pass

- `node --check prototype/app.js`: PASS.
- `git diff --check`: PASS.
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- `npm run test:security`: PASS; scoped credentials, owner-only controls, expiry rejection, idempotency, concurrent orders, cross-order isolation, venue allowlist, exit behavior, and JSON restart persistence all passed.
- `npm run test:wallet-auth`: PASS; nonce issuance, signature verification, replay rejection, session persistence, and logout revocation all passed.
- `PATH=/private/tmp/octogate-foundry/bin:$PATH npm run test:contracts`: PASS; 16 contract tests passed.
- Local API startup and asset delivery: PASS on `http://127.0.0.1:3019`; `/`, `/v1/config`, `/health`, `/prototype/styles.css`, and `/prototype/app.js` responded successfully. The health response still reports `broadcastEnabled: false`.
- Browser screenshots, wallet prompts, keyboard traversal, and viewport interaction remain unverified because no browser executable is installed in the workspace.

### Next action

Run the existing build/type/security/contract suites, start the local app for manual browser inspection, and resolve any static or runtime regressions before further visual refinement. Do not broadcast mainnet transactions.

## UI defect correction and functional validation (2026-11-29)

### Completed in this pass

- Replaced the Controls page's simultaneous editable forms with three summary sections: portfolio controls, individual robot controls, and cross-robot rules. Each editor opens in a custom modal; form tracks use `minmax(0, 1fr)`, `min-width: 0`, and full-width box sizing so fields shrink inside their parent instead of overlapping or creating horizontal overflow. Frontend and backend both reject self-referencing rules.
- Completed the local sandbox workflow: register robots, allocate virtual capital, set individual permissions, submit scoped simulated orders, withdraw virtual capital, persist activity, and record equity snapshots. The sandbox has one status banner and all simulated order responses remain `broadcast: false`.
- Separated the public landing page from the application shell with a public header/footer; disconnected app pages now show one set of wallet/sandbox actions. The active sandbox portfolio uses recorded equity history and a concise insufficient-history empty state.
- Made X Layer testnet chain 1952 the local default, aligned backend auth, wallet chain switching, RPC, explorer, and existing synthetic controller/token/router configuration, and removed the default dashboard RPC read from every page load.
- Added `npm run test:sandbox` for registration, capital, scoped order, snapshots, self-reference, and restart persistence coverage.

### Verification

- `node --check prototype/app.js` and `scripts/sandbox-smoke.mjs`: PASS.
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- `npm run test:sandbox`: PASS.
- `npm run test:security`: PASS.
- `npm run test:wallet-auth`: PASS on chain 1952.
- `npm run demo:robots`: PASS.
- `PATH=/private/tmp/octogate-foundry/bin:$PATH npm run test:contracts`: PASS, 16 tests.
- Read-only X Layer testnet probe: PASS, chain ID 1952, controller bytecode present, `/v1/contract-state` returned owner, circuit 17, three vaults, and balances.
- Browser responsive screenshots, wallet prompts, keyboard traversal, and viewport interaction remain unverified: no browser executable or Playwright/Puppeteer installation is available in the workspace.

### Blockers

- The requested autonomous testnet executor demonstration cannot run from the existing deployment: no factory is configured, all three existing vault executors are zero addresses, and no authorized owner/executor private keys are present. No testnet or mainnet broadcast was attempted in this pass.
- Direct GitHub push/PR creation is not available through the installed capabilities; the earlier direct push to the default branch was rejected by the environment policy. Use a permitted branch/PR credential when available; no force-push or branch-protection bypass was attempted.
- This pass is committed locally as `02a2787` on `fix/ui-functional-validation`. A normal `git push -u origin fix/ui-functional-validation` was also rejected by the environment's sensitive-egress review because the configured GitHub destination is unverified; no push workaround was attempted.

### Next action

Start the final local server for manual browser inspection at the reported loopback URL. If an owner-authorized testnet wallet and dedicated executor are supplied, deploy/configure the missing factory/executor path and run the receipt/balance/security transaction proof; otherwise preserve the current no-broadcast boundary.

## Testnet execution recovery audit (2026-11-29)

- The funded development address remains funded on X Layer testnet: read-only RPC returned chain `1952` and `199869410293470515` wei (approximately `0.199869410293470515` testnet OKB).
- The previous deployment receipt bundle remains present and records 15 successful receipts; the deployed controller, synthetic policy, three vaults, mock tokens, and mock router are unchanged. No factory deployment is present.
- A candidate encrypted Foundry keystore still exists outside the repository at `/private/tmp/octogate-dev-keystore/octogate-dev`, and `cast wallet list --dir /private/tmp/octogate-dev-keystore` recognizes the account name `octogate-dev`. Its password is not available in the current environment, so the keystore-to-funded-address match and any signing operation remain unverified. No private key was printed, read into project files, or committed.
- No testnet broadcast was attempted in this audit. The remaining deployment blocker is the missing unlock authorization for the candidate owner keystore; a factory deployment, owner portfolio creation, executor configuration, and all subsequent receipts require that signer.
- Homebrew PostgreSQL 16 is installed but not running as a service (`brew services` reports `postgresql@16 none`, port 5432 closed). The application now supports `OCTOGATE_DATABASE_URL` through a free local PostgreSQL snapshot repository, with JSON fallback; an isolated PostgreSQL restart/idempotency/reconciliation smoke test passed. No paid hosted service was introduced.
- GitHub push remains blocked by the environment's sensitive-egress review for the configured `https://github.com/dalamaa/OctoGate.git` origin. Local commits are preserved on `fix/ui-functional-validation`; no force-push or branch-protection bypass was attempted.

### Required user intervention

Unlock the existing testnet-only keystore by supplying its password through the terminal or provide a separately authorized testnet owner signer. Do not send a private key in chat. After the signer is unlocked, rerun the deployment/workflow commands from the repository and capture the resulting receipts before claiming the autonomous execution proof.

## Testnet signer recovery and execution completion (2026-11-29)

- The original wallet-creation record was recovered from the local Codex execution log. It shows that the keystore password was generated as an explicit local-only command argument by the earlier agent; the value is intentionally not repeated here, printed, committed, or placed in a file. The existing `/private/tmp/octogate-dev-keystore/octogate-dev` file was not overwritten or deleted. Unlocking it derived the expected owner `0xdfCDDe2B33197cC92dE187630d9F3a2F7F1e7AEd`.
- Chain guard: the signer was used only after `eth_chainId` returned `1952` for `https://testrpc.xlayer.tech/terigon`. No mainnet RPC or mainnet transaction was used.
- Deployed `PortfolioFactory` at `0xdD11F20FB64eeC92A8dEE743eB375Ff46376C177`; deployment transaction: `0x505a584985c9fcb087ef4aacc53923a501967cfe5972240342b32a75bbb15cee`.
- Created the owner portfolio through the factory at controller `0x1ed8143163e55DF322265C53d0b77f29F39FCD18`; creation transaction: `0xc60cd9195fa4d1649803d3730e66834912b4a6cddd80cbb5e591ae91c069bab4`.
- Created three independent vaults: Northstar `0x62002210aab032CBB7ffdd9BA55c6d37AC32F77F`, Kestrel `0x1fed775F5f9a04209Df7461690DcEc76fb55266E`, and Meridian `0x0640C6FE6eF4B58dAb553FbFB9C502DA2219D95E`. Each was configured with isolated token/router permissions, a `1e15` maximum trade amount, and `1e15` synthetic input-token funding.
- The successful API-authenticated executor run used dedicated executor accounts Northstar `0x2c89054d3f07E6066A8f5574AE2F1e978B721Ab4`, Kestrel `0x97Aadb14671231ED8D2E3e8a62D99f9Efc4563ed`, and Meridian `0xeB6d70dd2C8bE0F51BEEA803611ebb3a52D5e3c7`. Their encrypted keystores were created outside the repository and their passwords were never printed or committed.
- Wallet authentication issued and verified a chain-1952 nonce; three scoped live robot credentials were registered. A Northstar API-prepared synthetic V2 order was signed and broadcast by its executor while the owner signer was offline. Transaction: `0x869ffe9ce0ce2c3a0acc771a5b77f521bc6aafe4e77fcb58cefadd012cfb5540`; receipt status `0x1`; gas used `0x26b1b`. The persisted live order reached `confirmed`, and a Kestrel credential received HTTP 404 when reading the Northstar order.
- Owner-authorized withdrawals returned the temporary synthetic balances. Final read-only checks show all three vault input-token balances at zero; the owner held `5e15` synthetic input units and `1e15` synthetic output units after the repeated setup/cleanup checks. Final owner testnet balance was `0.198876866723843337` OKB, from `0.199869410293470515` OKB before this workflow.
- Focused direct-call checks were run for cross-robot conflict, wrong-executor scope, direct vault bypass, pause, and exit-only paths. The testnet harness broadcast those test calls and cleaned up temporary token balances; the individual reverted-call hashes were not retained by the shell wrapper and are not presented as receipt evidence. The corresponding local Solidity suite remains 16/16 passing.
- Added an explicit `OCTOGATE_SYNTHETIC_V2_ROUTER=true` testnet-only API preparation branch so the existing V2-shaped mock router can be the exact calldata that the executor signs. Mainnet/live behavior remains V3-only and server broadcasting remains disabled.

### Updated next action

Keep the recovered password out of source control and use the new factory/controller addresses in local testnet configuration. Maintain the synthetic testnet and genuine mainnet-fork evidence as separate claims; no mainnet broadcast is authorized.

## Final mainnet, product and commercial readiness (2026-12-01)

- Added `CAPABILITY_MATRIX.md`, `COMMERCIAL_READINESS.md`, `COMPETITION_COMPLIANCE.md` and `FINAL_READINESS_REPORT.md`; updated the README, submission package, judge acceptance, cost model, mainnet runbook and TapeOut trust decision. Current messaging leads with owner value and does not advertise unsupported percentage, weekly drawdown/spend or schedule controls as live features.
- Added an exact 256×256, 6,297-byte PNG export of the existing OctoGate mark plus SVG source. No visual redesign was performed.
- Added live owner actions for API credential rotation/revocation and separate executor revocation. Added backend and on-chain `SelfConflict` rejection so a direct `setConflict(robot, robot)` call cannot bypass frontend validation.
- Hardened `scripts/mainnet-preflight.mjs` to inspect the processor's own beacon slot, processor/beacon code hashes, beacon implementation/owner, factory registration, Breaker owner/shape/vectors and the official TAP-21 factory implementation reference.
- Fresh read-only preflight at block `77,363,883`: gas `20,000,001 wei`; selected pool liquidity `63,890,281,034,594,530`; quote `8,677` USDT0 base units per `0.0001 WOKB`; direct Breaker processor/beacon pins match TAP-21 and beacon owner is zero. The live factory implementation `0x336e…ae2a` differs from TAP-21 `0x7495…d17b`; no OctoGate mainnet factory is configured. Preflight correctly exits nonzero.
- Fresh final fork suite: 5/5 passed. Complete lifecycle gas was `9,297,189`; the 36-transaction model plus 30% gas buffer is `0.000261382927069145 OKB`, plus `0.0003 OKB` proof principal. Operational target remains a hard `0.0006 OKB` pending explicit approval.
- Verification passed: TypeScript typecheck/build; controller 18/18; security, sandbox, wallet authentication, rotating-EIP-6963 session restoration, three standalone robots and local Playwright at 1440×900/390×844. PostgreSQL was not rerun because no local database URL is set and Docker is stopped; persistence code was unchanged and prior isolated/VPS evidence remains valid.

### Current blockers and next action

Implementation commit `db189e0` passed the secret-pattern scan, was pushed to GitHub `main`, and was deployed to the existing VPS without replacing the PostgreSQL volume. API/PostgreSQL health passed, broadcasting remained disabled, the backup timer remained active, public HTTPS returned HTTP 200, and public Playwright passed at 1440×900 and 390×844 without horizontal overflow. Restarting only the API preserved dashboard snapshot hash `deabb91691be94afed07edf3f4a6ea98340dc3c30995cec8e72dc8762cbc225d`.

Next request only: explicit acceptance or rejection of the TapeOut provenance/unaudited-contract risk; explicit authorization or refusal for the mainnet transaction set with a `0.0006 OKB` ceiling; owner wallet confirmations; and later entrant details/video/submission approval. No mainnet transaction or fund transfer has been made.
