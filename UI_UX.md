# OctoGate UI/UX specification

## Product experience

OctoGate is a calm financial control layer for independently developed trading robots. It is not a trading bot, AI strategy builder, or strategy marketplace. The interface should make ownership, isolation, rules, and transaction state easy to understand.

The memorable product element is the policy timeline: a robot request moves from received to allowed or blocked, with the reason visible. Everything else stays quiet and operational.

## Design direction

- Light mode is the default. Dark mode is optional and uses the same neutral token system.
- Background `#F7F8FA`, surfaces `#FFFFFF`, primary text `#18181B`, secondary text `#71717A`, borders `#E4E4E7`, and graphite primary actions `#27272A`.
- Green, muted amber, and red are reserved for positive, warning, and negative states. Bright orange, teal, purple, gradients, glow, and decorative financial typography are not used as product branding.
- UI and body text use the native system sans stack. Financial figures use tabular numerals. Monospace is limited to hashes, IDs, addresses, and code.
- Cards are structured containers, not decorative tiles. Borders are subtle, radii are restrained, and shadows are reserved for modals and the landing preview.
- Motion is limited to action feedback and short transitions. `prefers-reduced-motion` is respected.

## Product boundary and states

The default route is the public landing page. Launching the app opens a disconnected account state until the user connects and authenticates a wallet. The app never silently seeds a live-looking workspace.

The sandbox is an explicit, separate entry point. Its sample data is labelled in the shell and is never mixed with wallet-owned data. Live mode shows only authenticated, owner-scoped reads and actions. Missing live configuration is shown as an actionable setup error.

All financial actions distinguish submitted, pending, confirmed, rejected, failed, expired, and unknown states. Unknown transaction status is never presented as success. Technical details remain available in activity or developer views rather than leading the primary workflow.

## Navigation

Desktop uses a compact left rail with Portfolio, Robots, Controls, Funds, Activity, and Developers. Mobile uses a fixed bottom navigation for the four primary workspace pages and a More menu for Activity, Developers, and account actions. The navigation remains consistent across pages and does not obscure content.

## Page structure

### Landing

Explains “More strategies. More freedom. One platform.” for traders and “Build the strategy. We'll handle the infrastructure.” for developers. It includes Launch app, Developer docs, an ownership/isolation/rules operating model, and a clearly separated sandbox entry. It does not display fictional performance numbers or seeded robot identities as product proof.

### Portfolio

Authenticated mode prioritizes total equity, available capital, allocated capital, P&L, active robots, recorded equity history, recent activity, and meaningful alerts. Charts must use recorded snapshots and show a compact empty state when history is unavailable. Disconnected mode explains how to connect without fabricating balances.

### Robots and robot details

Robot views show the user-defined name, operating status, allocated capital, current equity, P&L, connection health, restrictions, performance, permissions, activity, credential scope, and pause/resume/revoke actions. Each robot remains a separate account boundary.

### Controls

Controls are organized into portfolio-wide, individual robot, and cross-robot sections. Forms are progressive and contained; they do not all render as an overlapping wall of inputs. Cross-robot rules use natural language and reject self-references and contradictions.

### Funds

Funds distinguishes wallet balance, reserve, and robot equity. Deposit, allocation, reserve, and withdrawal flows use custom confirmation dialogs that show source, destination, amount, resulting state, and wallet confirmation requirements.

### Activity

Activity includes orders, executions, rejections, policy events, capital movements, and pending transactions. Rejections show human-readable explanations with technical references available on demand.

### Developers

Developer onboarding uses the configured API origin (`window.location.origin/v1` in the prototype), scoped credentials, working endpoint examples, order preparation, idempotency, lifecycle reconciliation, and implemented webhook guidance. Examples use placeholders and runtime/future expiry values rather than expired hardcoded timestamps. Code blocks are horizontally contained and copy buttons expose the exact value copied.

## Accessibility and responsive requirements

- Provide skip-to-content, visible focus, sequential headings, keyboard-complete actions, and focus management for custom dialogs.
- Keep interactive targets at least 44×44px with clear spacing. Never use color alone for financial meaning.
- Use visible labels, helper text, inline errors, and a recovery action for failed forms.
- Provide chart summaries and a table fallback. Do not rely on hover for essential information.
- Respect reduced motion and keep focused controls visible above fixed navigation.
- Test at 360px, 390px, 768px, 1024px, 1440px, and 1920px. No page should create unintended horizontal scrolling.

## Verification status

The product shell, disconnected/live/sandbox state boundary, light-first theme, neutral dark mode, developer origin handling, and responsive CSS have been implemented in `prototype/index.html`, `prototype/styles.css`, and `prototype/app.js`.

No browser executable is installed in this workspace, so pixel screenshots, wallet-provider prompts, keyboard traversal, and real responsive interaction remain pending manual browser verification. Static JavaScript checks, build checks, and the existing contract/security tests remain the source of truth for non-browser behavior.
