# OctoGate commercial readiness

Date: 2026-12-01

## Positioning

OctoGate is robot-agnostic authorization, capital-management and financial-control infrastructure for independent trading strategies on X Layer.

**Your robots. Your capital. Your rules.**

Bring compatible robots from different developers into one portfolio. Give each one isolated capital and clear operating boundaries while retaining ownership, visibility, pause authority and withdrawal rights.

OctoGate is not a trading strategy, AI agent platform or strategy marketplace. A robot may use AI, deterministic rules or any other strategy. It keeps its own strategy logic and signer.

## Customer problem and benefit

The primary customer is an individual trader who wants to try several automated strategies without juggling separate wallets, balances, permissions and dashboards. OctoGate reduces that operational burden through one owner-controlled portfolio boundary, isolated robot vaults, scoped executors, explicit rules and one activity trail.

Independent robot developers benefit from a standard integration for authorization, custody boundaries, transaction preparation and reconciliation. They can focus on strategy logic and bring existing users to a compatible execution layer.

The current differentiator is the combination of:

- owner-controlled, isolated capital rather than a shared robot wallet;
- independent robot credentials and executor identities;
- on-chain asset, venue, amount, pause, exit and conflict restrictions;
- meaningful TapeOut evaluation with an independent fail-safe conflict check;
- owner-offline execution without delegated withdrawal authority;
- one understandable interface for funding, controls and activity.

The exact current-feature boundary is maintained in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md).

## Proposed commercial model

Pricing is a hypothesis for customer validation, not a launched payment plan.

| Tier | Proposed value | Boundary |
|---|---|---|
| Starter — free | Basic robot management, essential financial controls, unified dashboard, basic history and a limited number of robots | Existing core protections, emergency controls and withdrawals remain available regardless of subscription state. |
| Professional — future subscription | More robots, future advanced policy composition, analytics, monitoring, notifications and operational convenience | An illustrative `$15/month` may be tested; it is not final pricing and no payment system exists. |
| Business — future subscription or usage pricing | Higher API limits, team/organization controls, integration support and operational tooling | Enterprise features are roadmap items, not current capabilities. |

Expiry or cancellation must never lock capital, disable existing safety controls or remove withdrawal access. Monetization should attach to convenience, scale and operations, not custody or emergency rights.

## Acquisition and retention

Acquisition should be developer-led:

1. Publish small open-source reference robots and accurate API documentation.
2. Work with independent robot developers whose users already need safer multi-strategy capital management.
3. Demonstrate integrations in trading communities and X Layer/TapeOut developer channels.
4. Use evidence-based tutorials showing isolation, conflict rejection and owner recovery rather than promises of trading returns.
5. Add lightweight SDK helpers only after repeated integration friction is observed.

Retention comes from recurring operational value: monitoring several robots, adjusting allocations, reviewing activity, rotating credentials, changing controls and trying new compatible strategies. It must not depend on artificial transaction volume or lock-in.

## Ecosystem contribution

- **X Layer:** genuine deployments and legitimate automated execution can create recurring transaction activity, native gas demand, protocol capital and developer/user onboarding.
- **TapeOut:** OctoGate demonstrates a concrete financial authorization use case for a reusable stateful circuit. Direct `step` evaluation currently pays gas but no per-evaluation TapeOut fee, so protocol revenue must not be claimed for every trade.
- **DEX venues:** legitimate swaps contribute volume and applicable pool fees. OctoGate must not encourage wash trading or unnecessary transactions.
- **Robot developers:** scoped integration reduces custody, permission and reconciliation work while preserving strategy independence.

The proposed growth cycle is: more compatible developers create more strategy choice; more choice attracts portfolio owners; more owners create legitimate demand for authorization and execution; that activity supports X Layer, reusable TapeOut circuits and compatible venues.

## Roadmap, not current scope

Potential expansion includes additional execution adapters, more reviewed TapeOut circuits, integration helpers, advanced policy composition, organization controls and a directory of compatible third-party robots. A directory must not become an unverified strategy marketplace. Additional chains should be considered only after customer demand and security requirements justify them.

No customer, revenue, adoption or financial projection is claimed.
