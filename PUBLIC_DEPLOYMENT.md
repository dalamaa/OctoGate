# Zero-cost public deployment boundary

## Managed VPS release

The current public release runs on the existing OVH VPS at [https://octogate.penipex.com](https://octogate.penipex.com).

- Nginx is the only public entry point and terminates a free Let's Encrypt certificate.
- Fastify and PostgreSQL run in an isolated Docker Compose project; PostgreSQL is not published to the host or Internet.
- The API uses PostgreSQL snapshots, enables the read-only reconciliation worker, restricts CORS to the public origin, applies rate limiting, and restarts automatically.
- A systemd timer creates daily PostgreSQL custom-format dumps under `/var/backups/octogate`, with checksum files and 14-day local retention.
- The complete update, rollback, backup, and recovery procedure is in [VPS_DEPLOYMENT.md](deploy/VPS_DEPLOYMENT.md).

The current public deployment is configured for the completed X Layer mainnet evidence environment, chain `196`, with the confirmed factory, controller, Uniswap V3 router, WOKB and USDT0 addresses. The server remains read-only for live transactions: `serverBroadcastEnabled=false`; owner and robot signers remain local and no private key, keystore, seed phrase or executor signer is installed on the VPS. The separate local/testnet configuration on chain `1952` uses explicitly synthetic policy/router components and must not be described as genuine TapeOut enforcement or mainnet activity.

## Static and local alternatives

The frontend can now be published as a static site independently of Fastify:

```sh
OCTOGATE_API_ORIGIN=https://your-api.example npm run build:static
```

The generated `dist/public` directory contains only the public HTML, CSS, and JavaScript shell. The API origin is injected as a non-secret browser configuration value. The frontend sends all API requests to that origin and still defaults to same-origin when served by Fastify. `.github/workflows/pages.yml` publishes this static shell through GitHub Pages when Pages is enabled for the repository and the `OCTOGATE_API_ORIGIN` repository variable is set.

The repository also contains `Dockerfile` and `compose.yaml` for a free, locally owned deployment with PostgreSQL persistence and the reconciliation worker:

```sh
docker compose up --build
```

This is suitable for a local judge demo. The managed VPS deployment is the current public hosting path.

## What cannot honestly be made sustainable at $0

Before the managed VPS was available, there was no verified, durable, always-available public backend plus PostgreSQL deployment in the current zero-budget constraints:

- [Render's free instance limits](https://render.com/docs/free) say free web services sleep after 15 minutes, local files are ephemeral, and free PostgreSQL expires after 30 days with no backups. That is useful for a temporary preview, not durable public product infrastructure.
- [Supabase's current free-plan documentation](https://supabase.com/docs/guides/platform/free-project-pausing) says free projects can pause after a week of low activity, and its [billing documentation](https://supabase.com/pricing) does not include automatic backups on the free plan. A Render web service plus Supabase database is therefore a zero-dollar preview path, not a sustainable availability or recovery guarantee.
- Replacing PostgreSQL with an edge database or changing the modular-monolith architecture would expand scope and weaken the documented persistence model.

Accordingly, the sustainable zero-cost implementation is static public documentation/UI plus a self-hosted API/PostgreSQL deployment on infrastructure the owner controls. The existing VPS satisfies the current hackathon hosting requirement without activating any paid service or free trial.

Regardless of host, keep wallet keys, robot credentials, database URLs, and API secrets server-side. Configure CORS to the static site origin before public use, set `OCTOGATE_RECONCILIATION_ENABLED=true`, and use a real PostgreSQL connection rather than JSON snapshots.
