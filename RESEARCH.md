# OctoGate research and validation log

## Competition requirements and evidence boundary refresh (2026-12-05)

The current [official X Layer TapeOut Accelerate page](https://web3.okx.com/xlayer/build-x-series) lists a *provisional* December 7, 2026 23:59 UTC submission deadline, recommends a video of no more than three minutes, allows existing circuits, and asks for an accessible product, clear TapeOut/X Layer use, target users, acquisition, retention, revenue proposal and substantive work. The Google application form could not be read by the automated client; form-only details in [COMPETITION_COMPLIANCE.md](COMPETITION_COMPLIANCE.md) require human confirmation. No form submission, video upload or social action has been performed.

The published judging criteria are user value/commercial potential, innovation, ecosystem integration and product readiness/user experience. The same page says an app may reuse an existing processor/circuit and need not already generate revenue. It does not publish criterion weights, a scoring formula or an AI-review procedure; none is inferred. The criteria-to-feature/customer-benefit/implementation/evidence map is in [COMPETITION_COMPLIANCE.md](COMPETITION_COMPLIANCE.md).

The bounded mainnet evidence ledger already records three genuine TapeOut-gated Uniswap swaps and one failed Nova conflict transaction. Its failed receipt proves a reverted transaction, while the internal `step(17, 0x00, 0x0c)` deny output is shown by the documented previous-block replay, not an emitted event. The public `/demo` is a separate browser-local simulation and cannot serve as on-chain evidence.

## OKX mainnet DApp network mismatch (2026-12-05)

**Real observed evidence:** The owner selected X Layer mainnet in the OKX extension, but both exposed OKX provider interfaces returned `eth_chainId = 0x7a0` (`1952`) to OctoGate. The deployed expected chain is `0xc4` (`196`). The provider response, not the extension's asset-view label, is authoritative for DApp network validation. A separate per-DApp chain state is a plausible explanation, not a verified OKX implementation fact; the actual `wallet_switchEthereumChain` response and `chainChanged` behavior still require a real extension trace.

**Verified implementation gap:** `connectWalletWithCandidate` previously called `switchToConfiguredChain(provider)` during wallet selection, issuing a switch request before a dedicated switch action. OKX's [switch network documentation](https://web3.okx.com/it/onchainos/dev-docs/wallet/dapp-connect/chains/evm/web-add-network) says this method should be invoked after direct user action, takes a hex `chainId`, and uses `wallet_addEthereumChain` on `4902`. Its [chain detection documentation](https://web3.okx.com/fi/onchainos/dev-docs/wallet/dapp-connect/chains/evm/web-detect-user-network) identifies `eth_chainId` and `chainChanged` as the network signals. [Official X Layer network information](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information) identifies mainnet `196` and testnet `1952`.

**Implemented / local proof only:** A mismatched selected wallet now blocks account request, nonce request and signing until its explicit Switch button requests `0xc4` and `eth_chainId` confirms `196`. Diagnostics let the owner compare switch outcomes from native and EIP-6963 OKX independently, including sanitized RPC errors and post-switch chain state. Local Playwright tests verify the button-driven flow and `4902` fallback; they do not establish the real OKX extension's response or settle whether its DApp-specific network state caused the warning. No mainnet transaction is involved.

## Final OKX compatibility review (2026-12-03)

**Verified / official mainnet configuration:** OKX's current X Layer documentation lists mainnet chain `196` (`0xC4`), RPC `https://rpc.xlayer.tech`, native token `OKB`, and the OKX explorer. It separately lists testnet chain `1952` (`0x7A0`). The deployed OctoGate `/v1/config` reports chain `196` and the confirmed mainnet contract addresses. Sources: [OKX X Layer network information](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information), [OKX RPC endpoints](https://web3.okx.com/it/onchainos/dev-docs/xlayer/developer/rpc-endpoints/rpc-endpoints), and [OKX EVM provider API](https://web3.okx.com/ua/onchainos/dev-docs/wallet/dapp-connect/chains/evm/provider).

**Confirmed root cause of the supplied historical trace:** the EIP-6963 OKX adapter returned authoritative `eth_chainId = 0x7a0` but failed the optional `net_version` call with `-32603` after a delay. That is an adapter compatibility failure, not a chain mismatch. OctoGate authentication never calls `net_version`; it uses the selected provider's `eth_chainId` and `chainChanged`, signs with `personal_sign([message,address])`, and verifies the nonce-bound message and recovered signer on the backend. The earlier persistent OKX warning was not proven to be caused by OctoGate because both provider paths reported the correct chain and the real extension warning was not reproduced in this workspace.

**Implemented / current-release correction:** the isolated wallet diagnostics page previously hard-coded testnet chain `1952`, which made the public diagnostic misleading after the VPS moved to mainnet. It now loads `/v1/config`, displays the configured network, uses canonical `0xc4`/`196` and the configured RPC/explorer for switching, and fails closed with “configuration unavailable” if the API cannot provide a network. The dashboard provider-selection and authentication path was not broadened or weakened.

**Verified / regression:** `npm run test:wallet-provider` passes explicit OKX/MetaMask selection, native and EIP-6963 provider binding, one account request and one signature, optional `net_version` failure, delayed/rotating-provider restoration, network switching, and a mainnet-configured diagnostics case. `npm run test:wallet-auth` passes canonical chain normalization, signer recovery, nonce replay rejection, persistence, expiry and logout. These are controlled EIP-1193 tests; they do not constitute real OKX extension acceptance.

**Verified / deployment:** Commit `f5d3b32` is synchronized to GitHub and the existing VPS. The API and PostgreSQL containers are healthy, public HTTPS returns `200`, public `/v1/config` reports chain `196`, `serverBroadcastEnabled` remains `false`, and the public diagnostics page serves the versioned dynamic-config assets.

**Remaining external verification:** a real OKX extension must be tested against `https://octogate.penipex.com` on X Layer mainnet. The result must be classified from the sanitized trace rather than from the wallet’s display label alone. No mainnet transaction, wallet funding, credential access or paid service is needed.

## Authorized mainnet pre-broadcast refresh (2026-12-03)

**Verified / read-only:** At blocks `77,516,795–77,516,828`, X Layer reported chain `196`, `20,000,001 wei/gas`, WOKB/USDT0 pool liquidity `63,966,387,684,087,333`, and a `0.00005 WOKB` quote of `4,191` USDT0 base units with `87,775` quoted gas. The Breaker processor proxy hash, beacon slot/hash, implementation, zero beacon owner, registration, circuit shape and allow/deny vectors matched the accepted direct-processor path. With the accepted live factory implementation explicitly pinned, the only preflight failure was the expected absence of a not-yet-deployed OctoGate factory. The factory remained unsealed and its live implementation remained different from TAP-21, as explicitly accepted for this bounded demonstration.

**Verified / permanent signers:** Foundry generated one permanent owner and three executor wallets. Encrypted primary and backup keystores are outside the repository in an access-restricted macOS application-support directory; distinct generated passwords are in macOS Keychain. Every primary and backup passed address derivation and local sign/verify. Public addresses are recorded in `deploy/mainnet-demo-addresses.json`; all four mainnet balances were zero. The missing temporary testnet keystore was not modified, and its historical evidence remains unchanged.

**Verified / current fork and budget:** Five mainnet-fork tests passed with the permanent executor addresses. The conservative complete-lifecycle test gas was `15,925,933`. Including `903,000` modeled intrinsic gas, a 30% buffer and `0.00015 OKB` proof principal gives `0.000587552279877613 OKB`, below the authorized `0.0006 OKB` ceiling. The owner transfer is `0.000587006279850313 OKB`; the source separately pays the initial transfer fee, expected at `0.000000420000021 OKB` and capped in the model at `0.000000546000027300 OKB`.

## Release evidence refresh (2026-12-03)

- Read-only chain-196 evidence at blocks `77,512,520–77,512,523`: main wallet `0x414d…9c29` held `0.00257346906261812 OKB`, dedicated wallet `0xdfCD…7AEd` held `0 OKB`, gas was `20,000,001 wei`, selected-pool liquidity was `63,975,798,063,438,910`, and QuoterV2 returned `8,460` USDT0 base units for `0.0001 WOKB` with quoted gas `88,721`.
- Processor proxy/beacon hashes, beacon address `0xf70d…991C`, implementation `0x977f…29B2`, zero beacon owner, processor registration and Breaker #17 vectors matched. The factory remained unsealed and its `0x336e…ae2a` implementation still differed from TAP-21 `0x7495…d17b`; no OctoGate mainnet factory was configured. Preflight therefore failed closed.
- The Solc `0.8.24` fork suite passed 5/5 after adding three executor revocations and reducing proof capital to `0.00005 WOKB` per vault. The exact 43-transaction model is `15,922,063` execution gas, `16,825,063` total modeled gas, `0.000437451659872581 OKB` buffered gas and `0.00015 OKB` proof principal: `0.000587451659872581 OKB` total. No mainnet transaction was broadcast.

## Competition and current release evidence refresh (2026-12-01)

- The official X Layer TapeOut Accelerate page currently lists the event window as October 16 through December 7, 2026 at 23:59 UTC and calls the deadline provisional. It requires use of TapeOut circuits, contracts or on-chain data on X Layer (or X Layer DeWEB), an access link, an explanation of TapeOut usage and substantial new development for an existing project. Existing processors/circuits/tools may be reused; every feature does not need to be a circuit. Judging emphasizes user value/commercial potential, innovation, ecosystem integration and product readiness/UX; the recommended video is no more than three minutes. Source: <https://web3.okx.com/xlayer/build-x-series>.
- A read-only mainnet preflight at block `77,359,751` observed gas price `20,000,001 wei`, WOKB/USDT0 pool liquidity `63,601,752,243,497,131`, and QuoterV2 output `8,738` USDT0 base units for `0.0001 WOKB`. All named TapeOut/Uniswap dependencies had bytecode and Breaker #17 allow/deny vectors remained correct.
- The preflight correctly exited nonzero: the official TapeOut factory remains unsealed, implementation/code-hash pins were not supplied for owner review, and no OctoGate mainnet factory exists. This is the required fail-closed state, not a test failure.
- The measured lifecycle plus intrinsic transaction allowances and a 30% reserve needs `0.000261206855060342 OKB` non-refundable gas plus `0.0003 OKB` recoverable proof principal. The combined measured need is `0.000561206855060342 OKB`; the practical target remains `0.0006 OKB`.
- The official OKX price page reported approximately `$87.35/OKB` during this refresh. At that volatile reference, buffered gas is about `$0.022816`, recoverable principal `$0.026205`, measured combined funding `$0.049021`, and the rounded target `$0.052410`. Reprice immediately before any future authorization.

## EIP-6963 provider identity across reloads (2026-12-01)

**Verified / specification:** The official [EIP-6963 specification](https://eips.ethereum.org/EIPS/eip-6963) says `ProviderInfo.uuid` uniquely distinguishes provider sessions during the lifetime of a page. It describes `rdns` as intended to remain stable between sessions, while warning that this metadata is self-attested. The DApp must register its announcement listener before dispatching `eip6963:requestProvider` and keep that listener for the page lifetime.

**Confirmed defect:** OctoGate persisted `uuid`, and `findStoredWalletCandidate()` used an early UUID-only return whenever it was present. A provider re-announced after reload with the same `rdns`/brand but a new conforming UUID could never reach the source/brand fallback. The real trace's `wallet-provider-unavailable` timeout is therefore consistent with, and directly reproduced by, the implementation defect.

**Implemented boundary:** Cross-page restoration uses `rdns` plus detected brand as a non-authoritative discovery hint and requires a unique match. Legacy injected providers use exact source plus brand. A hint alone never authenticates a user: OctoGate still requires the current provider's exposed account, authoritative `eth_chainId`, a valid backend session, and exact account/chain agreement. Ambiguous hints require explicit wallet selection before any provider RPC call. Current-page provider objects and UUIDs remain in memory only.

**Verified regression:** `npm run test:wallet-provider` authenticates against MetaMask provider object/UUID A, inserts the legacy persisted UUID shape, reloads with provider object/UUID B, and proves restoration through stable metadata followed by `eth_accounts`, `/v1/auth/session`, and `eth_chainId` without `eth_requestAccounts` or `personal_sign`. A second case announces two same-rdns/brand candidates and proves neither is contacted until explicit selection. Sanitized diagnostics identify every candidate match or rejection without storing UUID values.

## Production restoration diagnostics and invalidation boundary (2026-12-01)

**Verified / current code path:** The deployed symptom had two independent causes in the previous build. `wallet-diagnostics.js` dispatched `octogate:wallet-diagnostic` events, but the dashboard never subscribed to them, and its event array was page-memory only. The dashboard rendered its diagnostic panel before asynchronous bootstrap/restoration events were emitted, so a real reload could show “No diagnostic events yet” even when restore work had run. Separately, `restoreWalletSession()` cleared both `sessionStorage` keys on provider-discovery timeout and on an empty `eth_accounts` result, treating temporary provider unavailability as confirmed invalidation.

**Implemented / evidence boundary:** The diagnostics script now initializes before the application, records a sanitized `diagnostics-ready` event, persists at most 100 safe entries in a dedicated local-storage key, and exposes a clear operation. The dashboard subscribes to diagnostic events and records app initialization, config loading, first render, restore start/result, provider discovery, storage writes/clears, API statuses, and auth stages. It never stores tokens, signatures, nonces, full messages, private keys, or unredacted addresses. Authentication storage remains in `sessionStorage`; local storage is diagnostics-only.

**Implemented / security boundary:** A missing provider, provider timeout, empty account response during restoration, RPC failure, or non-401 API failure now retains the browser session and enters `restore-deferred` with Retry restore and explicit Choose wallet actions. A later matching EIP-6963 announcement retries validation without requesting accounts or signatures. Session keys are cleared only after explicit logout, backend 401 expiry/revocation, or a confirmed account/session mismatch; active `accountsChanged` behavior remains fail-closed, while an account event during restoration is retained for validation.

**Verified / local reproduction:** `npm run test:wallet-provider` now covers an unavailable wallet session retained without provider RPC calls, a stale backend session cleared only after `/v1/auth/session` returns 401, delayed EIP-6963 restoration without a new prompt, sanitized diagnostics surviving reload, explicit disconnect, and the existing multi-wallet/security cases. This remains a controlled EIP-1193 harness. The exact MetaMask extension announcement/session timing still requires the user's real browser for final classification; the deployed persistent trace is intended to capture that next lifecycle without exposing credentials.

## Asynchronous provider discovery and onboarding race (2026-12-01)

**Verified / root cause:** The previous restore path treated “no matching provider found at this instant” as “the selected wallet is unavailable.” On a real reload, MetaMask's EIP-6963 announcement can arrive after application bootstrap; the local synthetic provider announced synchronously, which is why the earlier restore test passed. The application consequently removed both browser session keys before it could validate the already-authenticated backend session.

**Implemented / bounded recovery:** Restoration keeps the stored token and provider metadata while it waits up to 2.5 seconds for the exact EIP-6963 UUID/source, explicitly re-requests announcements, and polls injected provider lists. After the window, an unavailable selected wallet is deferred rather than cleared; a later matching announcement retries validation and no other wallet may inherit the session. Provider account discovery, `/v1/auth/session`, and `eth_chainId` validation still run before the UI becomes connected. A non-401 API/provider failure is visible as a restore-deferred state and leaves the session available for retry; 401 expiry/revocation still clears it.

**Implemented / state boundary:** Authentication and portfolio availability are separate. A controlled `LIVE_PORTFOLIO_NOT_FOUND`/owner-mismatch result displays Create portfolio when a factory is configured. A transport or other live-read error displays Retry portfolio. The UI never falls back to the globally configured controller for a different wallet or to synthetic balances after wallet authentication.

**Additional onboarding finding:** The first-time Create portfolio action was previously routed through the generic live transaction guard, which requires a hydrated portfolio and therefore rejected the only action that can create one. The guard now permits only `createPortfolio` with a genuine authenticated owner session; all subsequent live actions still require the owner-verified hydrated portfolio and selected provider.

**Verification:** `npm run test:wallet-provider` passed a delayed EIP-6963 MetaMask reload with no `eth_requestAccounts` or `personal_sign`, preserved both storage keys until exact-provider validation, recorded sanitized storage stages, showed Create portfolio for an empty wallet-owned portfolio, and verified the factory preparation request. It also passed no-wallet, unavailable-session, explicit disconnect, multiple-wallet selection, optional `net_version` failure, and network-switch cases. `npm run test:wallet-auth` passed expiry after restart and logout revocation; `npm run test:security` and `npm run test:browser` passed. These provider tests are synthetic and do not replace manual extension verification.

## Authenticated session versus portfolio hydration (2026-12-01)

**Verified / production root cause:** A disposable wallet against `https://octogate.penipex.com` received a `200` nonce challenge, a `200` verified session, and a `200` authenticated session restoration response. Its subsequent `/v1/live/portfolio` call returned `403 PORTFOLIO_OWNER_MISMATCH`, because the generated address did not own the VPS-configured controller. The API logs show the same nonce → verify → session → portfolio → logout sequence with no request bodies.

**Frontend defect:** The wallet header used `isLiveMode()` for its label. That predicate intentionally requires a hydrated live portfolio in addition to a valid session, so a genuinely authenticated owner with no discovered portfolio was displayed as `Connect wallet`. This was a state derivation defect, not a nonce, signature, chain, cookie, CORS, or reverse-proxy failure.

**Implemented boundary:** Authentication now has explicit `connecting`, `awaiting-signature`, `verifying`, `connected`, and visible error states. Global wallet chrome uses the authenticated session as its source of truth; portfolio hydration remains an independent live-data state. Session restoration still validates the selected provider account, `/v1/auth/session`, and `eth_chainId`, and disconnect still revokes the server session and clears both browser keys.

**Verification:** The expanded Playwright provider regression proves one account request and one signature, ordered auth stages, an authenticated navbar when live portfolio hydration returns a controlled 404, reload restoration without `eth_requestAccounts` or `personal_sign`, and explicit disconnect. `npm run test:wallet-auth` separately proves canonical chain IDs, signer recovery, nonce replay rejection, persistence, rejection of an expired persisted session after restart, and logout. These are synthetic/local tests; real MetaMask extension retesting remains required.

**Production persistence:** Runtime commit `eba4da8` and final session-restore error commit `56d9065` are deployed to the VPS. A disposable production session returned `200` before an API-container restart, remained `200` after restart through PostgreSQL, and returned `401` after explicit logout. The public HTTPS browser smoke passed at 1440x900 and 390x844; no user data, keys, funds, or mainnet transaction were used.

## Multi-wallet provider selection (2026-12-01)

**Verified / implementation boundary:** EIP-6963 announcements now remain candidates instead of being reduced to an OKX preference. The picker coalesces repeated references to the same provider object, while distinct native/EIP-6963 objects remain explicitly selectable and are labeled by interface. Legacy injected providers remain available when no EIP-6963 announcement exists.

**Verified / authentication binding:** The selected provider object is passed unchanged through `eth_chainId`, optional chain switching/addition, `eth_requestAccounts`, nonce challenge, `[message,address]` `personal_sign`, backend verification, event handlers, and user-submitted transaction calls. No provider is selected during bootstrap or silently substituted after the picker action. A connection-in-flight guard limits each attempt to one account request and one signature request.

**Verified / stale-session rule:** The browser stores only provider metadata (`uuid`/source/brand/name), never a provider object, signature, token, or key. Restoration requires an exact EIP-6963 UUID or exact legacy source plus detected brand. Missing or disabled wallets do not inherit through another provider; the session remains deferred and retryable until a confirmed 401, account/session mismatch, or explicit logout provides evidence that it must be cleared.

**Verified / synthetic coverage:** `npm run test:wallet-provider` passed simulated OKX-only, MetaMask-only, multiple-wallet, no-wallet, legacy fallback, unavailable-session, mismatch-switch, duplicate-prompt, and EIP-6963 `net_version` failure cases. This proves the application flow against controlled EIP-1193 objects, not real extension compatibility. Manual OKX and MetaMask extension verification is still required before claiming live wallet compatibility.

**Verified / release deployment:** Commit `6497ebe` is pushed to GitHub `main` and deployed to `https://octogate.penipex.com`. The isolated VPS Compose project reports healthy API/PostgreSQL services, the API remains `broadcastEnabled: false`, and the public read-only Playwright smoke passed at desktop and mobile viewports with no horizontal overflow. The PostgreSQL smoke was not run because no local `OCTOGATE_DATABASE_URL` is configured; this wallet-only change did not alter persistence code.

## OKX EIP-6963 `net_version` failure (2026-12-01)

**Verified from the supplied real trace:** The EIP-6963 candidate identified as `com.okex.wallet` returned `eth_chainId = 0x7a0`, which normalizes to the configured X Layer testnet chain `1952`. Its `net_version` request failed after approximately five seconds with code `-32603` and message `JsonRpcEngine: Response has no error or result for request`. Because the authoritative chain response is correct, this specific result is not a network mismatch.

**Protocol comparison:** [EIP-6963](https://eips.ethereum.org/EIPS/eip-6963) is a discovery mechanism that announces an EIP-1193 provider object; the native `window.okxwallet` object and the EIP-6963 announced object may be identical or may be separate wrappers. [EIP-1193](https://eips.ethereum.org/EIPS/eip-1193) requires `request()` to resolve with a method result or reject with an error, and defines `4200` for an unsupported method. A delayed `-32603` with neither an RPC result nor a structured unsupported-method response is a provider-adapter compatibility failure. It does not change the EIP-6963 provider's `eth_chainId` result.

**OKX/X Layer comparison:** OKX's [EVM provider documentation](https://web3.okx.com/ua/onchainos/dev-docs/wallet/dapp-connect/chains/evm/provider) requires DApps to follow `chainChanged` and use the currently connected chain for requests. Its [network-detection guidance](https://web3.okx.com/fi/onchainos/dev-docs/wallet/dapp-connect/chains/evm/web-detect-user-network) recommends `eth_chainId` for chain detection. The [X Layer RPC documentation](https://web3.okx.com/it/onchainos/dev-docs/xlayer/developer/rpc-endpoints/rpc-endpoints) lists `net_version` on the direct testnet RPC, but direct-node support does not prove that every injected-wallet wrapper forwards it correctly. OctoGate therefore uses `eth_chainId`/`chainChanged` for validation and retains `net_version` only as a bounded diagnostic cross-check.

**Implemented:** The isolated page now compares EIP-6963 and native `window.okxwallet` candidates separately, reports whether they are the same page-local provider object, and runs separate probe/sign-in flows. A failed or timed-out `net_version` records a sanitized diagnostic event and proceeds to `eth_accounts`; the actual application authentication flow does not call it. Every sign-in RPC call retains the selected provider object, uses `personal_sign([message,address])`, and still requires backend signature recovery and chain-1952 validation.

**Verified / synthetic harness:** `npm run test:wallet-provider` proves that an EIP-6963 provider with correct `eth_chainId` and failing `net_version` continues through account discovery and verified signing, that native OKX signing uses its own provider, that application authentication does not mix provider instances, and that no `net_version` call is required by authentication. This is a controlled EIP-1193 harness, not a claim that the local browser exercised the OKX extension.

**Current classification:** The supplied trace proves the EIP-6963 `net_version` path is broken or unsupported, but does not by itself prove that this caused the OKX `personal_sign` warning. Normal OctoGate authentication never depends on `net_version`; the deployed isolated page can now test native and EIP-6963 signing independently. If both paths have `eth_chainId = 1952`, the same provider ID across their own sign-in sequences, correct `[message,address]` ordering, and backend verification succeeds while OKX still displays the warning, the remaining warning is in the OKX extension/session UI rather than OctoGate's chain validation. A provider-ID change, wrong chain response, or signature verification error remains an actionable integration defect.

**Deployment evidence:** Commit `63e07ef` is pushed to the authorized GitHub `main` branch and fast-forwarded on the VPS. Public `wallet-diagnostics-page.js` and `wallet-diagnostics.js` hashes match the local reviewed files, the API remains `broadcastEnabled: false`, and the existing public Playwright smoke passed at desktop and mobile viewports. No extension-specific claim is made until the manual procedure is run with OKX installed.

## OKX wallet warning diagnostic findings (2026-12-01)

**Verified / official OKX network configuration:** OKX's X Layer developer documentation lists testnet chain ID `1952` (`0x7A0`), native symbol `OKB`, and `https://testrpc.xlayer.tech/terigon` (with `https://xlayertestrpc.okx.com/terigon` as an alternate). Its EVM provider documentation recommends `eth_chainId`, `chainChanged`, `accountsChanged`, and explicit `eth_requestAccounts`; its `personal_sign` example uses `[message, address]`. Sources: [OKX X Layer network information](https://web3.okx.com/id/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information), [OKX X Layer RPC endpoints](https://web3.okx.com/it/onchainos/dev-docs/xlayer/developer/rpc-endpoints/rpc-endpoints), and [OKX EVM provider API](https://web3.okx.com/ua/onchainos/dev-docs/wallet/dapp-connect/chains/evm/provider).

**Implemented / diagnostic boundary:** The app now records the selected provider's page-local identity and source for each wallet RPC call, compares `eth_chainId` with diagnostic-only `net_version`, records `chainChanged`/`accountsChanged`/connect/disconnect events, records auth endpoint status and challenge chain fields without nonce/signature/token values, and marks `personal_sign` shape as `[message,address]`. `eth_chainId` remains the only chain validation source; `net_version` cannot weaken the fail-closed check. Session restoration still uses only `eth_accounts`, `/v1/auth/session`, and chain reads; it does not call `eth_requestAccounts` or `personal_sign`.

**Verified / no automatic signature:** `scripts/wallet-provider-smoke.mjs` proves the isolated diagnostic page issues zero provider methods at load, then uses `eth_chainId`, `net_version`, and `eth_accounts` only after the explicit read action. The explicit sign-in action is the only path that calls `personal_sign`, and the trace contains only signature presence/length metadata. This is a local EIP-1193 harness, not evidence from a real OKX extension.

**Pending / real extension classification:** No OKX extension was installed in the local browser environment. The diagnostic page is deployed at `https://octogate.penipex.com/wallet-diagnostics` and is the required evidence path for the reported warning. Same provider ID across account/chain/signing plus `eth_chainId=1952` and `net_version=1952` on both the dashboard and isolated page would exonerate the app's provider/chain sequence; a warning that persists only in OKX would then be an extension permission/session display issue. Any provider-ID change, chain disagreement, or RPC error is an application/provider-selection defect to fix from the captured trace.

## Final competition acceptance refresh (2026-12-01)

**Verified / standalone integrations:** Atlas momentum, Nova mean-reversion and Orion periodic-buy are independent processes outside the backend. Each can read a free public market-data endpoint or an offline series, make its own decision, use one scoped credential, call `/v1/live/orders/prepare`, and sign only from its own executor when explicitly enabled. `npm run test:robots` passed all three through a local no-broadcast API-shape stub with distinct credentials. This verifies the integration boundary, not a funded live execution.

**Verified / official requirements:** The official [X Layer TapeOut Accelerate page](https://web3.okx.com/xlayer/build-x-series) requires TapeOut circuits, contracts or on-chain data on X Layer (or X Layer DeWEB), an access link, an explanation of ecosystem use, a product/target-user/revenue description, and substantial new development for existing projects. It lists user value/commercial potential, innovation, ecosystem integration, product readiness/UX and a recommended video of no more than three minutes. The page currently lists December 7, 2026 at 23:59 UTC as the provisional deadline. The form was not submitted.

**Decision / trust boundary:** The current unsealed mainnet factory remains a third-party trust assumption. `TAPEOUT_TRUST_DECISION.md` records the exact upgrade/sealing risk and why OctoGate's owner-only withdrawals, narrow router surface, allowlists, limits, pause/exit path and independent conflict guard contain custody and policy-bypass classes without making TapeOut immutable or audited. The recommended no-cost submission uses genuine Breaker #17/Uniswap evidence on a disposable fork and labels chain-1952 execution synthetic.

## Final VPS release and TapeOut trust hardening (2026-12-01)

**Verified / public VPS:** `https://octogate.penipex.com` is publicly reachable through Cloudflare and Nginx with a Let's Encrypt certificate. Fastify and PostgreSQL run in an isolated Docker Compose project on the existing OVH VPS; PostgreSQL is not publicly exposed. API health reports `broadcastEnabled: false`, PostgreSQL-backed logical stores, and the reconciliation worker enabled. A read-only public Playwright smoke passed at 1440×900 and 390×844, and an API restart preserved the public sandbox snapshot hash.

**Verified / recovery operations:** A systemd timer is enabled for daily PostgreSQL custom-format backups at 03:15 UTC. The first dump and SHA-256 sidecar were created under `/var/backups/octogate`; the dump checksum passed and the dump/config files are restricted. The VPS contains no OctoGate private key, keystore, seed phrase, or executor signer.

**Verified / independent financial guard:** The vault now rejects an active owner-configured cross-robot conflict after TapeOut returns an allow result. The adversarial Solidity test forces a permissive mock policy and proves `ActiveConflict`, zero router calls, and unchanged input balance. Existing pause, limit, token/router allowlist, executor scope, duplicate request, and owner withdrawal checks remain outside TapeOut.

**Verified / drift detection:** The read-only mainnet preflight now records the TapeOut factory ERC-1967 implementation slot, circuit beacon owner/implementation, factory/beacon/processor bytecode hashes, Breaker metadata/vectors, liquidity, and quote. The latest run at block `77334736` exits `2` as intended because the factory is unsealed, pins are not supplied, and the OctoGate mainnet factory is not configured. This is a fail-closed trust decision, not a claim that the third-party infrastructure is immutable.

## Competition release preparation (2026-11-30)

**Verified / browser:** Playwright Chromium is installed through the free project dependency with a temporary cache/browser path. `npm run test:browser` passed against a disposable local server at 1440×900 and 390×844, covering public landing separation, sandbox robot registration, virtual funding, simulated order submission, activity persistence, controls summaries, modal focus/Escape close, and the underlying mobile overflow fix. The smoke test used no wallet and broadcast no transaction.

**Verified / read-only mainnet preflight:** `npm run preflight:mainnet` read chain 196, current block/gas, dependency bytecode/code hashes, TapeOut factory seal/fees, Breaker #17 metadata and vectors, Uniswap pool liquidity, and a QuoterV2 result. The vector ABI is `step(uint256,bytes,bytes) returns (bytes,bytes)`: allow `0x00 / 0x01` for `0x04`, deny `0x01 / 0x00` for `0x0c`. The trust gate correctly remains failed because the TapeOut factory is unsealed, implementation pins are not supplied, and no OctoGate mainnet factory is configured.

**Verified / persistence hardening:** PostgreSQL `AsyncStateStore.update()` now locks the logical snapshot row with `SELECT ... FOR UPDATE`, applies the domain mutation against the latest state, and commits atomically. Live registry reads refresh from the store, and live mutations use this path. A fresh local PostgreSQL smoke test passed concurrent registry updates, idempotency mismatch rejection followed by a valid update, restart recovery, receipt fill persistence, and post-receipt balance metadata. This is still a snapshot bridge, not a normalized accounting schema.

**Implemented / external robot references:** `examples/robots/` contains three independent processes that call `/v1/live/orders/prepare`, verify chain/from scope, and can sign/broadcast the returned transaction through their own executor key only when explicitly enabled. They are prepare-only by default, refuse mainnet without a separate confirmation string, and do not contain credentials.

**Verified / public deployment boundary:** `npm run build:static` generates a same-origin or configured-API-origin frontend for static hosting. `Dockerfile` and `compose.yaml` provide a free local PostgreSQL/API deployment. Current official free-host limits are recorded in `PUBLIC_DEPLOYMENT.md`; no durable zero-cost public backend/database was falsely claimed because current free database options expire or pause and lack the required backup guarantees.

## Final mainnet cost and acceptance refresh (2026-11-30)

**Verified / read-only current chain state:** `cast gas-price --rpc-url https://rpc.xlayer.tech` returned `20,000,001 wei/gas`. The X Layer WOKB/USDT0 500 pool `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082` returned liquidity `64,124,369,447,408,322`. QuoterV2 `0xd1b797d92d87b688193a2b976efc8d577d204343` returned `8,670` USDT0 base units for `100,000,000,000,000` WOKB base units. These are volatile read-only observations.

**Verified / disposable fork lifecycle:** `contracts/test/fork/XLayerFork.t.sol::testCompleteMainnetForkLifecycleGasLedger` passed using the real X Layer Uniswap V3 router and the live OrderGuard processor. It measured `9,239,549` gas across the lifecycle segments documented in `COST_FEASIBILITY.md`; the latest fork returned `8,673` USDT0 base units for each successful `0.0001 WOKB` swap. It also proved a conflicting Kestrel order reverted before a router call and that all three owner withdrawals left the vault token balances at zero. This is not a mainnet broadcast.

**Verified / cost classification:** With 36 separately submitted transactions modeled as the same lifecycle, 21,000 intrinsic gas per transaction produces `9,995,549` gas before buffer. A 30% buffer at the observed gas price is `0.000259884292994214 OKB`, while `0.0003 OKB` of proof-size WOKB principal is recoverable capital. No TapeOut container, circuit registration, transistor, or OKX fee is included.

**Verified / persistence boundary:** PostgreSQL restart, scoped credential persistence, idempotent replay, lifecycle status persistence, receipt gas metadata, and decoded `SwapExecuted` fill metadata are implemented and covered by the local PostgreSQL smoke path. The implementation is still a single-row JSON snapshot bridge: it lacks normalized accounting/event tables, cross-process CAS/row locking, migrations, reorg handling, and balance journal reconciliation. “Implemented and tested” therefore means durable MVP behavior, not production accounting hardening.

**Verified / external robot boundary:** The missing OKX API key is unrelated to direct Uniswap V3 execution. Direct Uniswap has verified X Layer mainnet bytecode, liquidity, quote, and fork execution; OKX quote/swap calldata remains unavailable until credentials are supplied. The independent robot API can prepare direct-router calldata and accepts executor-signed hashes, but no live external executor transaction was broadcast in this zero-budget review.

See [`JUDGE_ACCEPTANCE.md`](JUDGE_ACCEPTANCE.md) for workflow acceptance tests and explicit testnet/mainnet/browser boundaries.

## Verification legend

- **Verified**: directly supported by a primary source or a read-only probe recorded here.
- **Partially verified**: the component exists, but the exact OctoGate flow is not proven.
- **Pending**: requires credentials, local tooling, fork tests, or explicit authorization.
- **Blocked**: a required environment/tooling dependency is unavailable.

## Genuine protocol integration investigation (2026-11-30)

### TapeOut source, registration, and container boundary

**Verified / official source review:** The official [TapeOut TAPs repository](https://github.com/TapeOutProtocol/TAPs) supplies the protocol proposals/specifications, and the official [TapeKit repository](https://github.com/TapeOutProtocol/TapeKit) supplies the MIT-licensed client/kernel and chain configuration. The reviewed official material documents the X Layer TapeOut deployment on chain 196. It does not provide a complete processor-factory deployment path for creating a new processor and registered circuit on chain 1952. TapeKit's contract material is for the DeWEB hub layer, not a complete TapeOut processor deployment.

**Verified / authorization boundary:** TAP-02 circuit evaluation and the existing OrderGuard processor's `step` call do not require an ERC-6551 DeWEB container. A container is the access-layer account for a circuit website/service; its one-time opener fee is separate from circuit registration/evaluation. OctoGate's direct controller/vault call to the existing genuine Breaker #17 circuit is therefore technically possible without a container. A raw `step` call is a policy computation, not caller authentication or a self-enforcing trade authorization; OctoGate's own vault/controller remains the financial enforcer. This does not make a direct call a TapeOut website/service or remove the processor's upgrade/trust assumptions.

**Verified / current fees:** Fresh read-only calls on X Layer mainnet returned:

- opener `0x536adD8F30f03b69f6fbF29d425A816A0dC50106`: `FEE() = 80,000,000,000,000,000 wei = 0.08 OKB`;
- CPU #0 circuits: `TAPEOUT_FEE() = 1,300,000,000,000,000 wei = 0.0013 OKB`;
- TapeOut factory: `deployFee() = 10,000,000 wei` and `protocolFee() = 1,000,000 wei`;
- CPU #0 transistor contract: `protocolFee() = 660,000,000,000,000 wei = 0.00066 OKB`.

These values can change because the relevant infrastructure is not sealed. The 0.08 OKB opener fee is not evidence that a container is mandatory for direct circuit authorization; it is evidence of the separate container path.

### Path A — X Layer testnet

**Verified / read-only availability probe:** On chain 1952, `eth_getCode` returned empty code for the official TapeOut factory `0x1f09daefa827f02CBb40967cc91b259763760761`, the existing OrderGuard processor `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, and the official X Layer container opener `0x536adD8F30f03b69f6fbF29d425A816A0dC50106`. Genuine Breaker #17 therefore cannot be invoked at its official address on testnet.

**Verified / DEX availability probe:** The official Uniswap X Layer mainnet deployments — factory `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804`, `SwapRouter02` `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA`, QuoterV2 `0xd1b797d92d87b688193a2b976efc8d577d204343`, and WOKB `0xe538905cf8410324e03A5A23C1c177a474D59b2b` — returned empty code on chain 1952. The current QuickSwap X Layer V3 Algebra factory `0xd2480162Aa7F02Ead7BF4C127465446150D58452` and router `0x4B9f4d2435Ef65559567e5DbFC1BbB37abC43B57` also returned empty code. Current official Uniswap documentation lists X Layer as chain 196 support, while its published testnet list does not include X Layer. A historical X Layer testnet support announcement for QuickSwap is not sufficient evidence of a current deployment or liquidity.

**Assessment:** A genuine testnet path is not currently available from the discovered deployed dependencies. It could be engineered only by obtaining a complete compatible TapeOut deployment source/registration process and deploying an authentic AMM plus tokens and liquidity. An AMM seeded solely with OctoGate-created test tokens would be an authentic open-source contract deployment but not genuine external market liquidity. No such deployment was made under the zero-budget/no-unnecessary-broadcast boundary.

### Path B — X Layer mainnet

**Verified / trust refresh:** The live factory currently reports `cpuCount() = 464`, `isSealed() = false`, owner `0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`, and ERC-1967 implementation `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`. The circuit beacon owner is zero and its implementation is `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`. The processor/factory system must therefore be described as upgradeable third-party infrastructure, not an immutable authorization root. TapeKit also identifies its kernel and hub as not independently audited.

**Verified / reuse candidate:** OrderGuard processor `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, circuit 17 remains the strongest existing candidate. `circuitInfo(17)` returned 4 inputs, 1 output, 1 state byte, and 11 gates. Read-only `step(17, 0x00, 0x04)` returned allow (`0x00 / 0x01`), while `step(17, 0x00, 0x0c)` returned deny (`0x01 / 0x00`). The disposable fork then proved the result gates the real X Layer Uniswap V3 router. No new transistor, circuit registration, or container is needed for this reuse path.

**Cost conclusion:** At the read-only OKB snapshot used for this investigation, `0.08 OKB` is approximately $6.85, so a container alone is outside a $1–$2 demonstration budget. Reuse-only OctoGate contract gas is materially below that threshold in OKB terms, but trading principal, pool fees, slippage, audit, and mainnet deployment authorization are separate requirements. The direct Uniswap fork trade proves functionality, not a mainnet launch or a universal practical minimum trade size.

### Product acceptance

- **Hackathon judge:** The strongest evidence is a real isolated-vault workflow, live Breaker semantics, and real-router fork execution with explicit synthetic boundaries. It is not yet a genuine end-to-end X Layer testnet TapeOut/DEX demonstration.
- **Portfolio owner:** Ownership, isolated vaults, scoped executors, policy gates, pause/exit behavior, and withdrawals are meaningful. The unsealed third-party processor, lack of mainnet deployment, and non-production persistence/reconciliation prevent a production-trust claim.
- **Robot developer:** Scoped credentials, account-specific factory discovery, order preparation, idempotency, and receipt attachment are useful integration primitives. A durable multi-instance PostgreSQL ledger/worker and authenticated DEX adapter remain required for a genuinely usable service.

**Recommendation:** Keep the existing direct-circuit/mainnet-fork path as the strongest feasible zero-budget implementation, keep testnet synthetic mode explicitly labelled, and do not purchase a container, register paid circuits, broadcast mainnet transactions, or deploy a new testnet DEX unless a new user-authorized requirement justifies the cost and trust trade-off.

## TapeOut

**Verified / source:** The official TapeOut TAP-10 deployment table lists the X Layer processor factory at `0x1f09daefa827f02CBb40967cc91b259763760761` and the X Layer circuit beacon/implementation addresses. TAP-02 defines stored circuits as NAND/LATCH/REF netlists and documents one-beat evaluation semantics, including inputs, outputs, state, and REF circuits. Source: [TAP-10](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md) and [TAP-02](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md).

**Verified / read-only probe:** On 2026-11-28, `https://rpc.xlayer.tech` returned non-empty code for the factory, `cpuCount()` = `0x1cb` (459), `cpuAt(0)` = `0x839bdd6fa7a66416a609a735e11de5411b98574e`, and `isSealed()` = `false`. The same chain identity was confirmed on `https://xlayerrpc.okx.com`.

**Implication:** TapeOut is technically present and has a documented circuit model. The unsealed factory means upgradeability/immutability must be disclosed and rechecked. The Solidity-to-processor-to-vault allow/deny proof is now verified on a disposable fork for the existing OrderGuard Breaker circuit 17; this does not make the unsealed processor production-grade.

**Verified / read-only cost probe (2026-11-29):** X Layer `eth_gasPrice` was 20,000,001 wei/gas (0.020000001 gwei). The TapeOut factory returned `deployFee() = 10,000,000 wei` and `protocolFee() = 1,000,000 wei`; the existing CPU #0 transistor contract returned `protocolFee() = 660,000,000,000,000 wei` (0.00066 OKB). CPU #0's circuits contract returned `TAPEOUT_FEE() = 1,300,000,000,000,000 wei` (0.0013 OKB). The opener's `FeeTooLow` revert for an un-opened circuit encoded a required fee of 0.08 OKB. These values are live and can change while the factory/opener remain unsealed.

**Verified / disposable fork:** A local Anvil fork on chain ID 196 read Tape Pool Policy circuit 1 as 12 inputs, 1 output, 0 state bits, 44 gates, and Forgeout OrderGuard circuit 6 as 4 inputs, 4 outputs, 0 state bits, 56 gates. Read-only `eval` calls succeeded for both. Additional read-only probes found OrderGuard Breaker circuit 17 at processor `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`: 4 inputs, 1 output, 1 state byte, 11 gates. `step(17, 0x00, 0x04)` returned `0x00 / 0x01` (allow); `step(17, 0x00, 0x0c)` returned `0x01 / 0x00` (deny). The fork test deploys the OctoGate controller/vault pair locally and proves the denied call reaches no router and the allowed call executes. This proves reuse and meaningful enforcement without buying transistors, BEM, or a container.

## X Layer

**Verified / source:** Official OKX documentation lists X Layer mainnet chain ID 196, OKB as the native token, explorer `https://www.okx.com/web3/explorer/xlayer`, and two mainnet RPC endpoints. It lists testnet chain ID 1952 with `/terigon` RPC paths. Source: [OKX X Layer network information](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/network-information).

**Verified / read-only probe:** On 2026-11-28, both official RPC endpoints returned `0xc4` for `eth_chainId` and a current block number. The primary endpoint also returned deployed TapeOut factory bytecode.

**Pending:** RPC rate limits, websocket behavior, production provider quotas, gas measurements, and confirmation latency must be measured with a controlled test harness. No public testnet dependency should be assumed.

## Testnet faucet

**Verified / read-only:** The official OKX X Layer faucet is available at [web3.okx.com/xlayer/faucet/xlayerfaucet](https://web3.okx.com/xlayer/faucet/xlayerfaucet). Its public configuration endpoint returned a testnet OKB allocation of 0.2 OKB per 43,200-second period for chain ID 1952 and its status endpoint reported a funded faucet queue. The claim bundle requires a wallet address plus a GeeTest verification payload (`lotNumber`, `captchaOutput`, `passToken`, `genTime`, `scene`, and `devId`).

**Attempt status:** A disposable development-only keystore was created outside the repository; its public address is `0xdfCDDe2B33197cC92dE187630d9F3a2F7F1e7AEd`. The user completed the faucet verification and queued 0.2 OKB. A read-only balance check later confirmed the full 0.2 OKB arrived. No private key is stored in the project or exposed, and this testnet funding was not treated as mainnet authorization.

## DEX execution

**Verified / source:** OKX Onchain OS documents a quote endpoint and a swap endpoint. The swap response includes transaction data; the docs require authenticated headers with an HMAC-SHA256 signature. The docs also warn that Uni v3 routes can refund a remainder and that integrators must support refunds. Sources: [OKX DEX quote](https://web3.okx.com/onchainos/dev-docs-v5/dex-api/dex-get-quote), [OKX DEX swap](https://web3.okx.com/onchainos/dev-docs-v5/dex-api/dex-swap), and [API access/authentication](https://web3.okx.com/onchainos/dev-docs-v5/dex-api/dex-api-access-and-usage).

**Verified / connection test:** A non-mutating request to the documented quote endpoint on 2026-11-28 reached OKX and returned HTTP 401 with `code: 50103` (`OK-ACCESS-KEY` cannot be empty). This verifies reachability and that auth is required; it does not verify a quote, liquidity, or swap.

**Verified / source:** OKX's quote documentation says the input `amount` is expressed in the token's smallest divisible unit and the response reports route, output, price impact, trade fee, and estimated gas. It does not establish a universal minimum trade amount. The authenticated OKX path remains unverified, but the direct Uniswap path below supplies a verified fork minimum test for the chosen WOKB/USDT0 pool.

**Verified / direct router:** A public X Layer deployment reference lists the Uniswap V3 factory, `SwapRouter02`, and QuoterV2 used above; the project independently verified non-empty bytecode and pool/quote responses by read-only RPC. Read-only calls found WOKB/USDT0 pools at fee tiers 100, 500, and 3000; the 500 pool had nonzero liquidity. A 0.0001 WOKB quote returned 8,230 USDT0 base units, and the 500-fee-tier route executed successfully in `XLayerFork.t.sol`. This proves a selected small trade on the fork, not a universal minimum for every token or future block. Reference: [X Layer deployment reference](https://www.xlaunch.fun/docs).

**Pending:** Obtain approved OKX DEX API credentials, verify the X Layer `chainIndex`, obtain fresh aggregator quotes for the small supported token set, and test OKX calldata against a managed vault on a pinned fork. The direct Uniswap V3 router path is separately verified on the mainnet fork.

## Assets and valuation

**Partially verified:** The official OKX X Layer token list includes WOKB, USDC, USD₮0, DAI, USDG, xETH, xBTC, and other entries on chain 196. Source: [OKX X Layer token list](https://github.com/okx/xlayer-tokenlist/blob/main/xlayer.tokenlist.json).

**Proposal:** Start with WOKB, USDC, and USD₮0 only after contract addresses and liquidity are rechecked. Use shared price/quote snapshots, label price freshness, and fail closed for loss-limit authorization when a required price is stale or unavailable. Do not claim broad token support.

## Robot integrations

**Pending:** Verify two independent strategy interfaces before claiming native compatibility. The first MVP contract should be a generic HTTPS REST adapter with scoped credentials plus one documented adapter example (for example, a webhook-capable strategy runtime). Python and JavaScript examples are SDK/examples, not separate commercial integrations.

**Research leads:** [Hummingbot](https://github.com/hummingbot/hummingbot), [Freqtrade](https://github.com/freqtrade/freqtrade), [TradingView webhooks](https://www.tradingview.com/support/solutions/43000529348-how-to-configure-webhook-alerts/), and OKX Onchain OS docs. These are not yet verified OctoGate integrations.

## Account isolation

**Verified / local and fork tests:** `PortfolioController` creates distinct `RobotVault` addresses with immutable user/controller relationships. The test suite proves one scoped executor cannot call another arbitrary robot vault, the selected vault alone changes balance, malformed/denied TapeOut output never reaches the router, arbitrary robot IDs use the same conflict rule, and the user can withdraw after a pause. This is an MVP proof, not an audit.

## Deployment and tooling

**Verified / unblocked locally:** Foundry/Anvil/cast are installed only into `/private/tmp/octogate-foundry`; `forge` with the free Solar compiler runs the contract suite. The Fastify/TypeScript API typechecks and the demo server was exercised locally. No database, signer, OKX secret, or mainnet write path is configured.

**Pending:** PostgreSQL/Drizzle production migration, wallet provider choice, OKX DEX project credentials, production worker/reconciliation, and explorer publication. The explicitly synthetic testnet deployment and live controller readback are complete.

## Material blockers

1. No OKX DEX API credentials; only endpoint reachability is verified, so minimum trade amount and liquidity remain unknown.
2. No OctoGate contract has been deployed to X Layer mainnet. The testnet deployment is synthetic and must not be confused with live TapeOut enforcement.
3. No approved live transaction authorization; all financial execution remains untested.
4. TapeOut X Layer deployment is currently unsealed; immutability and upgrade risk need explicit treatment.

## Current continuation validation (2026-11-29)

**Verified / genuine mainnet-fork DEX path:** Officially documented X Layer Uniswap V3 contracts were checked by read-only RPC: factory `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804`, `SwapRouter02` `0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA`, WOKB `0xe538905cf8410324e03A5A23C1c177a474D59b2b`, and USDT0 `0x779Ded0c9e1022225f8E0630b35a9b54bE713736`. The WOKB/USDT0 500-fee-tier pool is `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082`; it returned nonzero liquidity (`57,023,902,421,269,278`). QuoterV2 returned `8,230` USDT0 base units for `100,000,000,000,000` WOKB base units (0.0001 WOKB) at the read-only snapshot. The fork test then funded a vault with native OKB, wrapped it through the real WOKB contract, called the real `SwapRouter02` through `RobotVault.executeSwapV3`, and received nonzero USDT0. This is fork-only and uses no mock router.

**Verified / exhaustive Breaker semantics:** Local and mainnet-fork tests evaluate every input byte `0x00` through `0x0f` with prior state `0x00` and `0x01`. All 32 live vectors match `trip = attempt AND suspect`, `next = set OR trip OR (prior AND NOT clear)`, and `allowed = NOT prior AND NOT trip`. Arbitrary hashed robot IDs also pass the same dynamic conflict rule; no robot name or account identity is used by the Solidity policy path.

**Verified / durable controls and external robots:** The API now persists robot states, owner controls, cross-robot rules, orders, and idempotency mappings through atomic JSON snapshots. `PUT /v1/robots/:robotId/controls`, `PUT /v1/cross-robot/controls`, and `PUT /v1/portfolio/controls` require the portfolio-owner credential. Independent robot credentials submitted separate simulated orders; a configured Northstar→Atlas rule rejected Atlas only when Northstar was active; the state and order history survived a server restart; a robot credential received HTTP 401 for an owner-control write.

**Verified / testnet deployment:** After the user reported the faucet queue had arrived, the development wallet `0xdfCDDe2B33197cC92dE187630d9F3a2F7F1e7AEd` was read at chain 1952 with `0.2 OKB`. The testnet-only script deployed a synthetic `MockTapeOut`, `PortfolioController`, three `RobotVault`s, two test tokens, and a test router, then completed one policy-gated swap. Fifteen receipts succeeded; actual total gas was `6,529,485`, actual spend was `130,589,706,529,485 wei = 0.000130589706529485 OKB`, and the remaining balance was `0.199869410293470515 OKB`. The live testnet controller readback reported the funded owner, three distinct vaults, circuit id 17, and the expected token balances. The testnet does **not** contain the pinned mainnet OrderGuard processor, so this proof is synthetic and must not be presented as live TapeOut enforcement.

**Verified / backend contract state:** With `OCTOGATE_CONTROLLER_ADDRESS`, `OCTOGATE_CHAIN_ID=1952`, and the testnet RPC configured, `/v1/contract-state` read the deployed controller and all three vaults from X Layer testnet. Dashboard output carries separate `simulated`, `broadcastEnabled`, `chain`, and `contractState` fields so demo data, testnet state, and mainnet-fork evidence cannot be conflated.

**Remaining material blockers:** OKX DEX credentials and authenticated quote/swap calldata remain unavailable; this blocks the OKX aggregator path, not the verified direct-router fork path. There has been no mainnet broadcast. The TapeOut factory remains unsealed, the backend still needs a production PostgreSQL/worker migration, and the contracts remain unaudited.

## TapeOut trust refresh (2026-11-29)

**Verified / read-only administration probe:** The X Layer factory `0x1f09daefa827f02CBb40967cc91b259763760761` returned `isSealed() = false` and `owner() = 0xB3D85b42A045c1A88D800CAD0F55d2566a4D3138`. Its ERC-1967 implementation slot returned `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a`, not the TAP-10 seal implementation listed for X Layer (`0x74956236Ab64eD143933040B4137E8A352e4d17b`). The X Layer circuit beacon `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` returned owner `0x0000000000000000000000000000000000000000` and implementation `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`. TAP-10 requires the beacon owner to be the factory for its seal condition, so the current deployment is not sealed under that specification. The official TAP-10 administration table documents owner-only `upgradeToAndCall` while unsealed; no write was attempted.

**Security implication:** The processor address and circuit ID alone do not pin the implementation or circuit semantics. Factory/beacon upgrades or circuit ownership changes could alter a valid `step` result while preserving the expected one-byte ABI. OctoGate's shape checks, allowlist, deadline, slippage, duplicate protection, and user withdrawal rights remain defenses, but they do not replace an implementation/code-hash and pinned-vector trust check. The deployment is therefore suitable for a fork demonstration, not an immutable or audited production trust claim.

**Verified / testnet availability probe:** On X Layer testnet, `eth_getCode` returned `0x` for both the pinned TapeOut factory and OrderGuard processor addresses. The testnet deployment consequently cannot call genuine OrderGuard Breaker #17 at those addresses. The approved testnet script uses `MockTapeOut`; its policy-gated swap is synthetic and is labelled as such in the API, dashboard, and docs. Making genuine TapeOut available on testnet would require a testnet processor/circuit deployment or a separately available provider endpoint; neither was found in the zero-budget scope, and no purchase or deployment was attempted.

**Exact OctoGate integration:** The vault sends `step(17, state, 0x04)` for a normal entry and `step(17, state, 0x0c)` when the configured conflicting robot is active. The live fork exercised all 32 combinations for prior state `0x00`/`0x01`, then proved the resulting output gates a real Uniswap V3 router call. Exit-only behavior intentionally bypasses entry policy evaluation only behind the pause/exit-only controller boundary; it does not grant robot withdrawal rights.

## OKX wallet provider compatibility (2026-12-01)

**Verified / implementation root cause:** `prototype/app.js` previously selected only `window.ethereum`, compared the raw `eth_chainId` response to a lowercase hex string, did not verify the active provider chain after switching, and restored a session without matching the exposed account to the signed session address. This is unsafe with multiple injected wallets: OKX supports EIP-6963 provider discovery, and another extension may occupy `window.ethereum`.

**Implemented:** The frontend now prefers an OKX-marked EIP-6963/`window.okxwallet` provider, canonicalizes decimal and hexadecimal chain IDs (including `1952` and `0x7a0`), verifies the chain after `wallet_switchEthereumChain`/`wallet_addEthereumChain`, and pauses wallet-owned UI on a genuine mismatch. `accountsChanged` revokes the cached session; `chainChanged` invalidates live reads and shows a functional Switch network action. Reload restores a session only when the provider account and configured chain match. The backend uses the same canonicalization for `OCTOGATE_CHAIN_ID`, auth nonce, auth verification, live config, and contract-state RPC selection.

**Verified / local browser harness:** `npm run test:wallet-auth` passed hex/decimal challenge normalization, EIP-191 signer recovery, nonce replay rejection, persistence, and logout. `npm run test:wallet-provider` passed OKX preference over a competing `window.ethereum`, decimal `eth_chainId`, canonical challenge payload, signed session completion, wrong-chain switch UI, and confirmed switch recovery. The harness uses an ephemeral provider and no chain writes; it is not evidence that a real OKX extension prompt was exercised.

**Remaining external verification:** Load the deployed public URL in a browser with OKX Wallet installed, confirm the provider's `eth_chainId` is 1952/`0x7a0`, test rejected and accepted network switching, sign the displayed challenge, reload, change account, and change network. No mainnet transaction or expenditure is required.

## Wallet-authenticated product boundary (2026-11-29)

**Verified / local application test:** `npm run test:wallet-auth` starts the API with temporary state, issues a nonce-bound EIP-191 challenge, verifies an ephemeral wallet signature, rejects nonce replay with HTTP 401, persists a hash-only session, and rejects the session after logout. The generated private key remains in memory and is not written to the repository. The server has no wallet signer and no broadcast route.

**Implemented / not yet browser-verified:** The dashboard uses an EIP-1193 provider for account discovery, X Layer chain switching, wallet signing, user-confirmed transaction submission, receipt polling, and explicit submitted/pending/confirmed/reverted states. Browser-provider prompts, responsive breakpoints, keyboard traversal, and mobile layouts still require an actual browser-wallet test because no browser executable is installed in this workspace.

**Implemented / deployment-dependent:** Live controller discovery uses the configured `PortfolioFactory.portfolioOf(owner)` mapping, and live transaction preparation checks controller ownership, configured asset/router allowlists, vault ownership, robot executor scope, deadlines, request IDs, and withdrawal destination before returning calldata. The factory and controller must first be deployed and configured for the selected network; no live wallet transaction was submitted during this validation.

## Sandbox and testnet configuration validation (2026-11-29)

**Verified / local sandbox:** The local JSON store now persists virtual reserve capital, robot registration, simulated scoped credentials, capital activity, order activity, and equity snapshots. A loopback smoke test registered a robot, deposited and allocated virtual capital, submitted a scoped simulated order, withdrew capital, read six equity snapshots, and reloaded the resulting balances after a server restart. No sandbox response exposes a broadcast path; simulated orders carry `simulated: true` and `broadcast: false`.

**Verified / testnet configuration:** With no environment overrides, the local application now selects X Layer testnet chain 1952, `https://testrpc.xlayer.tech/terigon`, the existing synthetic controller `0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09`, its synthetic token/router registry, and the X Layer testnet explorer. A read-only RPC probe returned chain ID 1952 and controller bytecode. `GET /v1/contract-state` returned the configured owner, circuit 17, three vaults, and the expected token balances. The public wallet configuration, backend auth chain check, and wallet chain-switch target therefore agree on 1952.

**Verified / execution blocker:** The existing testnet deployment has no factory address and all three deployed vaults report the zero executor address. No authorized owner or dedicated executor private key is configured in this workspace. Consequently, an owner-offline autonomous transaction, receipt reconciliation, prohibited-trade broadcast, and owner withdrawal cannot be honestly demonstrated without new user-authorized testnet credentials and a deployment/update transaction. No such transaction was attempted.

**Implemented / dashboard boundary:** `/v1/dashboard` no longer blocks every local page load on an RPC read. Contract verification remains explicit through `/v1/contract-state` (or `/v1/dashboard?includeContractState=true`), while local sandbox dashboard reads use the persisted JSON snapshot.

## Testnet signer recovery audit (2026-11-29)

**Verified / read-only:** The X Layer testnet RPC returned chain ID `1952` and a balance of `199869410293470515` wei for the previously funded public address `0xdfCDDe2B33197cC92dE187630d9F3a2F7F1e7AEd`. The existing broadcast bundle remains in `broadcast/DeployTestnet.s.sol/1952/run-latest.json` and no factory transaction is recorded.

**Verified / local credential inventory:** `/private/tmp/octogate-dev-keystore/octogate-dev` is an encrypted Foundry keystore recognized by `cast wallet list`. It has no plaintext key in the repository or environment. Decryption with an empty password failed, and no password file or password environment variable is present. Because the keystore cannot be decrypted, its public address cannot be derived locally and it must not be treated as the funded owner until the user unlocks it.

**Blocked / consequence:** Deploying `PortfolioFactory`, creating a new user-owned portfolio, registering/configuring three robots, setting executor addresses, funding vaults, broadcasting executor orders, reconciling receipts, and withdrawing require an authorized owner signer. No transaction was broadcast while that signer was unavailable. This is a credential-unlock blocker, not a contract or RPC conclusion.

## Local PostgreSQL persistence validation (2026-11-29)

**Verified / free local infrastructure:** Homebrew PostgreSQL 16 is installed. An isolated local cluster on loopback port `55433` was initialized and stopped without external services or paid infrastructure.

**Verified / application path:** With `OCTOGATE_DATABASE_URL` set, the API uses separate PostgreSQL snapshot rows for demo state, wallet sessions, and live robot/order state. `npm run test:postgres` passed demo restart persistence, wallet-session restart persistence, live credential/order idempotency persistence, and receipt reconciliation status persistence. The worker is read-only with respect to the chain and never retries or rebroadcasts unknown transactions.

**Boundary:** This is a durable PostgreSQL snapshot bridge, not a completed Drizzle schema or production accounting ledger. Receipt status is persisted; actual on-chain balance/activity reconciliation still depends on a real owner/executor workflow and receipt evidence, which remains blocked by the locked testnet signer.

## Testnet signer recovery and autonomous execution (2026-11-29)

**Verified / local recovery:** The original wallet-creation command was found in the local Codex execution log. It passed a local-only password directly to `cast wallet new`; the value was used in memory for this authorized testnet workflow and is not recorded in project files or documentation. The existing encrypted keystore at `/private/tmp/octogate-dev-keystore/octogate-dev` was left intact. Decryption derived the expected funded owner `0xdfCDDe2B33197cC92dE187630d9F3a2F7F1e7AEd`.

**Verified / chain guard:** The signer was used only with `https://testrpc.xlayer.tech/terigon`, whose chain ID read `1952`. No mainnet RPC or mainnet transaction was used.

**Verified / deployed testnet components:** `PortfolioFactory` is deployed at `0xdD11F20FB64eeC92A8dEE743eB375Ff46376C177` (transaction `0x505a584985c9fcb087ef4aacc53923a501967cfe5972240342b32a75bbb15cee`). The owner-created portfolio controller is `0x1ed8143163e55DF322265C53d0b77f29F39FCD18` (transaction `0xc60cd9195fa4d1649803d3730e66834912b4a6cddd80cbb5e591ae91c069bab4`). Its three isolated vaults are `0x62002210aab032CBB7ffdd9BA55c6d37AC32F77F`, `0x1fed775F5f9a04209Df7461690DcEc76fb55266E`, and `0x0640C6FE6eF4B58dAb553FbFB9C502DA2219D95E`.

**Verified / actual owner-offline execution:** Wallet nonce authentication, three scoped live robot registrations, API order preparation, independent executor signing, X Layer testnet broadcasting, receipt attachment, and read-only reconciliation completed. The confirmed Northstar transaction is `0x869ffe9ce0ce2c3a0acc771a5b77f521bc6aafe4e77fcb58cefadd012cfb5540`, with receipt status `0x1` and gas used `0x26b1b`. A credential scoped to Kestrel could not read the Northstar order (HTTP 404).

**Verified / capital recovery:** Each vault was funded with `1e15` synthetic input units. After the successful synthetic swap and owner-authorized withdrawals, all three vault input balances read zero. The final owner readback was `5e15` synthetic input units and `1e15` synthetic output units; repeated setup/cleanup checks explain the extra synthetic input balance. The owner’s final testnet OKB balance was `0.198876866723843337` from `0.199869410293470515` before this workflow.

**Verified / execution boundary:** The existing testnet policy and router remain synthetic (`MockTapeOut` and `MockRouter`); this is not genuine TapeOut enforcement or a mainnet trade. The API now has an explicit `OCTOGATE_SYNTHETIC_V2_ROUTER=true` testnet-only preparation path so its returned calldata can be the exact V2 call signed by the executor. Mainnet/live mode remains V3-only and server broadcasting remains disabled.

**Evidence limitation:** Direct-call checks for cross-robot conflict, wrong-executor scope, direct-vault bypass, pause, and exit-only behavior were run by the testnet harness and temporary token balances were withdrawn. The shell wrapper did not retain the individual reverted-call hashes, so they are not reported as hash-level receipt evidence. Local Solidity coverage remains 16/16 passing for these financial-control boundaries.

## Final processor-specific TapeOut trust refresh (2026-12-01)

**Verified / execution path:** OctoGate calls OrderGuard processor `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` directly. At X Layer block `77,363,883`, its proxy code hash matched TAP-21, its ERC-1967 beacon slot pointed to `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`, the beacon code hash and implementation matched TAP-21, and beacon `owner()` returned the zero address. The standard beacon upgrade path therefore has no ordinary authorized caller. No processor method that rewrites the beacon was identified.

**Verified / provenance mismatch:** Factory `0x1f09DAeFA827f02CBb40967cc91b259763760761` remains unsealed and owner-controlled. Its implementation slot returned `0x336e9F0F4c3fEe7C8c803377e4DEA00293f4ae2a`, which differs from the `0x74956236Ab64eD143933040B4137E8A352e4d17b` implementation currently listed by official TAP-21. `isCPU(processor)` remained true. The factory can affect registry/provenance, fees and future processors, but it is not in the observed Breaker swap call path and no route from it to upgrade the renounced processor beacon was found.

**Verified / current protocol and DEX state:** Breaker #17 remained 4 inputs, 1 output, 1 state byte and 11 gates; `0x04` allowed and `0x0c` denied. The selected WOKB/USDT0 pool liquidity was `63,890,281,034,594,530`; QuoterV2 returned `8,677` output base units for `0.0001 WOKB`, estimated quote gas `88,707`; network gas was `20,000,001 wei`. These values are volatile.

**Decision boundary:** The processor-specific evidence supports a conditional, proof-size competition demonstration rather than the earlier blanket conclusion that an unsealed factory can rewrite Breaker #17. It does not establish audited or production-safe third-party infrastructure. Proceeding requires explicit owner acceptance of the factory provenance mismatch and unaudited contracts, plus separate authorization for a hard `0.0006 OKB` funding ceiling and the exact mainnet transaction set. No mainnet transaction was broadcast.
