# OctoGate product specification

## Vision

Give traders one understandable control plane for multiple independent trading robots, while giving robot developers a simple execution API that carries their strategies to X Layer without requiring them to build custody, account management, permissions, reconciliation, and policy enforcement themselves.

## Target customers

- Traders running multiple automated strategies who need capital isolation and one portfolio view.
- Robot developers who need reliable, restricted X Layer execution and account data.
- X Layer ecosystem partners who benefit from new deposits, users, transactions, and robot distribution.
- TapeOut builders who need a practical financial-policy use case.

## Positioning

OctoGate is the infrastructure layer around trading robots, not another robot. Robots decide what they want to trade. OctoGate checks whether the request is valid and permitted, executes it when authorized, and reports the result.

## Selling points

- Independent robot capital inside one portfolio.
- Account-specific equity and balances, not portfolio-wide leakage.
- Simple English financial controls.
- Cross-robot coordination as a flagship capability.
- A developer-friendly API with restricted credentials.
- Explicit order and transaction states.
- X Layer execution with TapeOut-backed policy evaluation as a technical proof, not a marketing shortcut.

## Core workflows

1. Trader connects an X Layer-compatible wallet.
2. Trader creates robot accounts and allocates independent capital.
3. Developer connects a robot using a scoped credential and reads that robot's account.
4. Robot submits an order with asset, side, amount, slippage, expiry, and idempotency data.
5. OctoGate validates, evaluates policies, executes through a verified X Layer adapter, reconciles confirmation, and updates dashboard records.
6. Trader reviews activity, pauses a robot, changes policy, withdraws funds, or recovers control.

## MVP features

- Eight-page responsive web experience: landing, portfolio, robots, robot details, controls, funds, activity, and developers.
- Visual prototype with representative data clearly marked as simulated.
- Three independent robot accounts in the demo model.
- At least two verified robot connection methods before claiming compatibility.
- Scoped API credentials, account reads, order submission, order status, webhooks, idempotency, and revocation.
- Individual controls, one cross-robot rule, and portfolio emergency pause.
- Persistent snapshots, orders, controls, and policy events in the zero-dependency demo; PostgreSQL/Drizzle remains the production repository target.
- Local or forked proofs for capital isolation and policy enforcement.

## Excluded from MVP

AI trading or prediction, strategy generation, social features, a strategy marketplace, futures and leverage, native mobile apps, broad token coverage, generic visual rule programming, and unverified provider badges.

## Commercial model proposal

Start with usage-based execution fees or a small fee on managed execution, with a free sandbox and developer tier. Do not finalize pricing until execution costs, OKX API terms, custody model, and regulatory obligations are reviewed.

## Sponsor benefits

OctoGate can create a distribution path for trading robots and developers into X Layer, drive controlled asset deposits and onchain transactions, and demonstrate TapeOut as a reusable policy engine for real financial permissions. These are potential ecosystem benefits, not measured outcomes yet.
