# OctoGate UI/UX specification

## Product experience

OctoGate should feel like a premium fintech control room: calm, legible, and decisive. The memorable element is the policy timeline showing how a robot request moves from received to allowed or blocked. The product should feel easier to understand than a strategy builder.

## Navigation

Desktop uses a compact left rail with the OctoGate mark, Portfolio, Robots, Controls, Funds, Activity, and Developers. A contextual Robot details view is opened from Robots. Landing is the public entry route. Mobile uses a fixed bottom navigation for Portfolio, Robots, Controls, Funds, and Activity, with a More menu for Developers and account actions. The nav must never obscure content.

## Design system

- Base: deep ink `#0F172A`; elevated surfaces `#222735`; quiet surface `#272F42`.
- Trust/action: amber `#F59E0B` with dark text.
- Technical/TapeOut accent: violet `#8B5CF6`, used as a restrained signal, never as a gradient wash.
- Positive: teal `#2DD4BF`; warning: amber; negative: coral `#F87171`.
- Primary type: Exo 2 for UI and body; Orbitron reserved for the OctoGate mark and selected numeric display.
- Data type: tabular numerals or a system monospace fallback for hashes, IDs, and API examples only.
- Spacing: 4/8/16/24/32/48/64px scale. Cards are structured containers, not every piece of content.
- Motion: 150–250ms state transitions; one subtle page entrance; no decorative looping animation; honor `prefers-reduced-motion`.

## Page structure

### Landing

Shows both propositions: “Multiple trading robots. One portfolio. Your rules.” and “Build the strategy. We'll handle the infrastructure.” Includes a portfolio preview, API request example, independent/cross-robot controls, X Layer/TapeOut evidence placeholders, and clear Launch App / Developer docs actions. Any evidence shown in the prototype is labeled simulated or pending verification.

### Portfolio overview

Shows total equity, allocated capital, reserve, P&L, last update time, an equity history line chart, robot cards, recent orders, rejected-order reasons, and policy events. Quick actions lead to Funds, Robots, and Controls. The chart has a text summary and accessible data table fallback.

### Robots

Shows connected robots with name, connection method, current equity, initial allocation, P&L, status, restrictions, and connection health. Connect, pause, resume, and manage actions open contextual flows. Connection methods are labeled verified adapter, generic API, example, or unverified.

### Robot details

Shows current equity, available cash, initial allocation, holdings, performance history, deposits/withdrawals, individual controls, connection details, order activity, and approved/rejected orders. Configuration can be changed in place without losing context.

### Controls

Uses three sections: individual robot controls, cross-robot controls, and global portfolio controls. Users choose from predefined templates expressed as ordinary English. Each policy displays scope, reference value, priority, current state, and what happens on trigger. Circular or conflicting rules are blocked with an explanation.

### Funds

Shows reserve, per-robot capital, deposit, withdrawal, allocation, and transfer actions. Before any financial change, the confirmation modal explains source, destination, amount, resulting reserve, and what requires wallet confirmation. Withdrawal consequences are explicit.

### Activity

Provides filters for incoming, approved, rejected, pending, confirmed, failed, expired, policy, allocation, and withdrawal events. Each rejected order includes a human-readable reason and machine-readable code. Confirmed blockchain events link to the explorer; unknown status is never presented as success.

### Developers

Provides sandbox quick start, scoped credentials, account/order/status endpoints, webhook instructions, Python/JavaScript/cURL examples, error reference, and revoke controls. Examples must use placeholders and never include real secrets.

## Representative data

The prototype uses deterministic sample values for three robots: Atlas, Kestrel, and Northstar. A persistent “Simulation data” label appears in the app shell and on key cards. The final app must replace these values from PostgreSQL snapshots and include `lastUpdatedAt`.

## States and actions

- Loading: preserve layout with skeleton rows and say what is loading.
- Empty: explain why the view is empty and offer the next safe action.
- Error: state what failed, whether the user can retry, and whether any blockchain transaction may still exist.
- Success: use the same verb as the action and show the resulting state.
- Pending: show submitted vs pending vs confirmed; do not show success before confirmation.
- Rejected: explain policy/security reason and next allowed action.
- Confirmation: custom accessible modal with labelled fields, consequence summary, Cancel, and the exact action button.
- Toasts: contextual, dismissible, non-blocking, and not the only place a critical state is communicated.

## Accessibility

- Provide skip-to-content, sequential headings, visible focus rings, keyboard-complete flows, and logical tab order.
- Keep all touch targets at least 44×44px with 8px separation.
- Use labels, not placeholder-only forms. Associate errors with fields.
- Use text and icons in addition to color for positive, warning, rejection, and pending states.
- Provide accessible chart summaries and a table fallback. Hover is supplementary.
- Manage focus on modal open/close, keep focus visible, support Escape, and prevent background interaction.
- Respect reduced motion and do not hide required content behind animation.
- Test at 375px, 768px, 1024px, and 1440px widths with keyboard and screen-reader landmarks.

## Prototype design review

The generated design-system suggestion was revised in one deliberate place: Orbitron is limited to brand/numeric moments instead of becoming the whole interface, and the accent is a single policy signal instead of a purple gradient. This keeps the crypto context while making the user experience read as financial infrastructure rather than a generic Web3 landing page.

## Implemented review (2026-11-29)

The actual prototype now has two explicit paths. Visitor mode routes Portfolio, Robots, Funds, Activity, and Controls from the local API snapshot with simulated/no-broadcast labels. Wallet mode removes the fake default identity, connects through EIP-1193, switches to configured X Layer, signs a nonce-bound session, reads authenticated controller/vault/token state, and presents owner-signed factory, vault, approval, deposit, withdrawal, pause, and limit transactions. Live robot swap preparation is deliberately described as “prepare” until the independent executor submits and attaches a receipt hash.

The highest-impact trust fixes were removing preview language from wallet-capable actions, keeping demo and live modes visually distinct, and making pending/confirmed/failed/reverted/unknown outcomes explicit. Backend-only restrictions remain labelled as backend controls; no UI claims that they are trustless on-chain guarantees.

No browser executable or screenshot renderer is available in this workspace, so visual verification at 375px, 768px, 1024px, and 1440px, wallet-provider prompts, keyboard navigation, and screen-reader execution remain pending. Static JavaScript checks and the wallet authentication smoke test pass. The literal owner key remains only in the local demo path. Remaining UI risks are production-grade focus trapping, a live receipt/fill browser test, and a PostgreSQL-backed activity timeline.
