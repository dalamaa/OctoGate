# OctoGate — Codex instructions

## Product identity

OctoGate is execution and trade-management infrastructure for independent trading robots on X Layer.

- Product promise: **More strategies. More freedom. One platform.**
- Supporting message: **Explore freely. Automate confidently. Stay in control.**
- UX philosophy: **Sophisticated control. Simple experience.**
- Developer promise: **Build the strategy. We'll handle the infrastructure.**
- OctoGate is not an AI trading robot, strategy generator, market-prediction product, or strategy marketplace.

## Enduring product philosophy

- Freedom to experiment is the primary customer value; financial protections enable that freedom rather than defining the whole product.
- Customers supply judgment and define supported rules. Independent robots supply strategies. OctoGate supplies unified operating, authorization, capital-control and activity infrastructure.
- Remain strategy-agnostic: never assign a robot a risk classification or infer its financial character from its name, avatar, tags or strategy description.
- Do not impose arbitrary robot-count or capital-allocation limits. Capacity at 10,000 robots is an illustrative ambition, not a verified claim.
- Granular control extends beyond capital to permissions and coordination. A conditional permission governs a requested operation; a conditional action initiates a separate operation and needs its own authority, idempotency, reconciliation and failure handling.
- Keep common, optional financial, spending, schedule and access protections inside each robot's settings. A robot-specific limit affects only that robot. Keep multi-robot and portfolio-wide conditional rules in a separate Global automation interface; an allow rule never overrides individual or independent financial protections.
- Define loss from net contributed capital, peak drawdown, realized outcomes, streak reset, deposits/withdrawals, UTC daily/weekly windows and stale-data behavior before claiming a protection. Never treat an allowed order request as a fill or realized P&L.
- Sophisticated infrastructure should produce a simple customer experience. Keep guided simulation, unrestricted exploration and authenticated live mode visibly distinct.
- Describe live, historical mainnet, local/testnet, cooperative-robot and preview-only capabilities truthfully. A browser or backend-only rule is not a universal on-chain guarantee, and an action request is not a fill or closure.
- Never imply guaranteed profit, capital preservation or protection from all market loss.

## Architectural constraints

- Prefer a modular monolith with Fastify, TypeScript, PostgreSQL, Drizzle, Viem, Solidity, Foundry, and a persistent execution worker.
- Keep domain logic independent from Fastify.
- Keep DEX execution behind a replaceable adapter.
- Keep TapeOut policy evaluation explicit and verifiable; never advertise ordinary backend checks as TapeOut enforcement.
- Keep dashboard reads in PostgreSQL. Do not query RPC endpoints on every page visit.
- Do not introduce React, Next.js, Redis, Kafka, Kubernetes, or microservices without a demonstrated requirement.
- Preserve user ownership, recovery, and withdrawal rights. A robot credential must be scoped to one robot account.

## Scope boundaries

The MVP supports spot execution on X Layer, multiple isolated robot accounts, policy evaluation, portfolio controls, activity history, and developer API documentation. It excludes AI strategies, futures/leverage, social features, a strategy marketplace, a native mobile app, and unrelated Web3 functionality.

Treat live integrations as unverified until a read-only probe, fork test, or transaction receipt proves them. Label representative UI data as simulated.

## Development standards

- Inspect relevant files before editing.
- Prefer the smallest verified implementation.
- Preserve supported order parameters. Never silently change amount, assets, slippage, or expiry.
- Use durable order records, unique order IDs, idempotency keys, explicit lifecycle states, bounded retries, and reconciliation.
- Keep percentages tied to an explicit reference value.
- Do not perform unrelated refactors.
- Do not claim a test passed unless it actually ran and its result is recorded.

## Security requirements

- Never expose secrets or private keys.
- Never store critical credentials or funded-wallet keystores exclusively in `/tmp`, `/private/tmp`, or another temporary directory.
- Store owner and executor keystores in permanent, access-restricted local storage and keep their recovery credentials in macOS Keychain where appropriate.
- Maintain encrypted backups and verify that each backup derives the expected public address and can sign locally before its wallet is funded.
- Never commit keystores, passwords, private keys, seed phrases, recovery material, or live credentials to GitHub.
- Never expose secrets in terminal output, application logs, documentation, evidence bundles, or conversation history.
- Never upload owner or executor private keys, keystores, passwords, or seed phrases to the VPS.
- Document wallet recovery procedures using public addresses, storage locations, Keychain item names, permissions, and verification steps only; never record plaintext secrets.
- Never execute a live financial transaction without explicit user authorization.
- Never give an executor unrestricted withdrawal or arbitrary-call rights.
- Reject unauthorized transfers, unsafe approvals, policy bypasses, prohibited assets, expired signals, and duplicate orders.
- Do not blindly retry unknown transaction status; establish the original status first.
- Entry restrictions must not unnecessarily block risk-reducing exits.
- Global security restrictions take precedence over optional user policies.
- Do not claim audited security or production readiness.

## UI conventions

- Use plain language, sentence case, and consistent action labels.
- Use accessible custom modals; never use `alert()`, `confirm()`, or `prompt()`.
- Show submitted, pending, confirmed, rejected, failed, expired, and unknown states distinctly.
- Provide contextual errors, success toasts, visible keyboard focus, minimum 44px touch targets, reduced-motion support, and mobile layouts.
- Do not rely on color alone for financial meaning. Provide text labels, values, and accessible chart fallbacks.
- Mark simulated, snapshot, and live data explicitly.

## Testing requirements

Prioritize capital isolation, policy bypass prevention, duplicate-order protection, credential revocation, correct robot-specific equity, concurrent capital limits, permitted exits, RPC/quote failures, stale quotes, transaction reverts, unknown broadcast status, responsive UI, modal behavior, and developer quick-start flows.

Use local Foundry/Anvil and application tests for most coverage. Reserve live network activity for read-only probes and essential, explicitly authorized demonstrations.

## Documentation requirements

Update `RESEARCH.md` when a technical fact is verified or disproved. Update `ARCHITECTURE.md` for material design decisions. Maintain `PROGRESS.md` with current task, blockers, test results, and next action. Keep the README evidence-based and avoid unsupported claims.

## Continuation across sessions

At the start of a session, read this file plus `PROGRESS.md`, `RESEARCH.md`, and the relevant section of `ARCHITECTURE.md`. Continue from the documented next action. Do not repeat research that is already marked verified unless the source may have changed or the implementation needs a fresh probe.

## STRICT ZERO-BUDGET POLICY

The project has a budget of $0, both now and for future development.

All architectural decisions must respect this constraint.

Use free APIs, free hosting, free databases, open-source libraries, free RPC endpoints and existing development resources.

Avoid services that require payment details or automatically convert free trials into paid subscriptions.

Do not assume the user can purchase gas tokens, trading funds, API credits, domains or infrastructure.

Verify free-tier limits before selecting external dependencies.

Where blockchain transactions require funds, investigate testnet faucets, sponsored transactions and hackathon-provided resources.

If a feature cannot operate without payment, identify a free alternative or reduce its scope.

Never incur costs without explicit user authorization.

Zero cost is a mandatory architectural constraint.
