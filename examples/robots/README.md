# Standalone robot references

These three programs are deliberately outside the OctoGate backend. Each one is an independent strategy process that uses a single robot credential, asks OctoGate to prepare a policy-checked transaction, and—only when explicitly enabled—signs and broadcasts the returned transaction from its own executor wallet.

- `atlas-breakout.mjs` submits a normal entry order.
- `kestrel-hedge.mjs` submits a risk-reducing exit order.
- `meridian-rotation.mjs` submits a separate entry request that can be tested against a cross-robot restriction.

The programs never print a private key or credential. They are prepare-only by default. `ROBOT_BROADCAST=true` is required for a broadcast, and X Layer mainnet additionally requires `ROBOT_MAINNET_CONFIRMATION=I_UNDERSTAND_MAINNET_BROADCAST`. The current release preparation does not set either variable and has not broadcast a transaction.

## Testnet invocation

Set these values in the robot process environment, never in a committed file:

```sh
export ROBOT_API_BASE_URL=http://127.0.0.1:3000
export ROBOT_API_CREDENTIAL='one-scoped-credential'
export ROBOT_ROUTER='configured-router-address'
export ROBOT_TOKEN_IN='configured-token-address'
export ROBOT_TOKEN_OUT='configured-token-address'
export ROBOT_REQUEST_ID='unique-32-byte-hex-request-id'
node examples/robots/atlas-breakout.mjs
```

The output is a prepared live order, not a trade receipt. For an explicitly authorized X Layer testnet run, add the executor key and `ROBOT_BROADCAST=true`; the key must correspond to the executor configured in the vault. The API attachment endpoint records the returned hash, and the reconciliation worker resolves `submitted`, `pending`, `confirmed`, `failed`, and `unknown` states from the receipt.

A real conflict test requires two distinct credentials and vaults, an owner-signed cross-robot rule, and a normal entry order from the affected target robot. The exit example is intentionally marked `exitOrder=true` so the policy path can demonstrate that risk-reducing exits remain available while entry restrictions are active.
