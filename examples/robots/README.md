# Standalone robot references

These three programs are deliberately outside the OctoGate backend. Each one is an independent strategy process that reads free public market data, makes its own small strategy decision, uses one robot credential, asks OctoGate to prepare a policy-checked transaction, and—only when explicitly enabled—signs and broadcasts the returned transaction from its own executor wallet.

- `atlas-momentum.mjs` buys only when the latest price clears a short momentum and moving-average threshold.
- `nova-mean-reversion.mjs` buys below, or exits above, a moving-average band.
- `orion-periodic-buy.mjs` buys when its configured interval has elapsed.

The older `atlas-breakout.mjs`, `kestrel-hedge.mjs`, and `meridian-rotation.mjs` files remain as compatibility examples for the earlier fork/runbook evidence.

The programs never print a private key or credential. They are prepare-only by default. `ROBOT_BROADCAST=true` is required for a broadcast, and X Layer mainnet additionally requires `ROBOT_MAINNET_CONFIRMATION=I_UNDERSTAND_MAINNET_BROADCAST`. The current release preparation does not set either variable and has not broadcast a transaction.

## Testnet invocation

Set these values in the robot process environment, never in a committed file:

```sh
export ROBOT_API_BASE_URL=http://127.0.0.1:3000
export ROBOT_API_CREDENTIAL='one-scoped-credential'
export ROBOT_ROUTER='configured-router-address'
export ROBOT_TOKEN_IN='configured-token-address'
export ROBOT_TOKEN_OUT='configured-token-address'
export ROBOT_AMOUNT_IN='100000000000000'
export ROBOT_AMOUNT_OUT_MINIMUM='fresh-quote-minimum-in-token-units'
export ROBOT_MARKET_SYMBOL='ETHUSDT'
node examples/robots/atlas-momentum.mjs
```

The default data source is Binance's free public klines endpoint and is used only for a strategy signal; it is not an execution venue. Set `ROBOT_MARKET_DATA_URL` for another free source or `ROBOT_MARKET_SERIES_JSON` for a deterministic offline run. The output is a prepared live order, not a trade receipt. For an explicitly authorized X Layer testnet run, add the executor key and `ROBOT_BROADCAST=true`; the key must correspond to the executor configured in the vault. The API attachment endpoint records the returned hash, and the reconciliation worker resolves `submitted`, `pending`, `confirmed`, `failed`, and `unknown` states from the receipt.

A real conflict test requires two distinct credentials and vaults, an owner-signed cross-robot rule, and a normal entry order from the affected target robot. `Nova` marks an above-band sell as an exit order so the policy path can demonstrate that risk-reducing exits remain available while entry restrictions are active. `npm run test:robots` verifies all three strategy decisions and documented API calls with a local no-broadcast stub; it uses no keys or blockchain transactions.
