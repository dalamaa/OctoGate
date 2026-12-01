# Zero-cost public deployment boundary

## What is implemented

The frontend can now be published as a static site independently of Fastify:

```sh
OCTOGATE_API_ORIGIN=https://your-api.example npm run build:static
```

The generated `dist/public` directory contains only the public HTML, CSS, and JavaScript shell. The API origin is injected as a non-secret browser configuration value. The frontend sends all API requests to that origin and still defaults to same-origin when served by Fastify. `.github/workflows/pages.yml` publishes this static shell through GitHub Pages when Pages is enabled for the repository and the `OCTOGATE_API_ORIGIN` repository variable is set.

The repository also contains `Dockerfile` and `compose.yaml` for a free, locally owned deployment with PostgreSQL persistence and the reconciliation worker:

```sh
docker compose up --build
```

This is suitable for a judge demo on a machine the team controls. It is not presented as public hosting.

## What cannot honestly be made sustainable at $0

There is no verified, durable, always-available public backend plus PostgreSQL deployment in the current zero-budget constraints:

- [Render's free instance limits](https://render.com/docs/free) say free web services sleep after 15 minutes, local files are ephemeral, and free PostgreSQL expires after 30 days with no backups. That is useful for a temporary preview, not durable public product infrastructure.
- [Supabase's current free-plan documentation](https://supabase.com/docs/guides/platform/free-project-pausing) says free projects can pause after a week of low activity, and its [billing documentation](https://supabase.com/pricing) does not include automatic backups on the free plan. A Render web service plus Supabase database is therefore a zero-dollar preview path, not a sustainable availability or recovery guarantee.
- Replacing PostgreSQL with an edge database or changing the modular-monolith architecture would expand scope and weaken the documented persistence model.

Accordingly, the sustainable zero-cost implementation is static public documentation/UI plus a self-hosted API/PostgreSQL deployment on infrastructure the owner controls. A public live API with durable database, backups, and a reconciliation worker remains an external infrastructure/operations blocker; no paid service or free trial was activated.

Regardless of host, keep wallet keys, robot credentials, database URLs, and API secrets server-side. Configure CORS to the static site origin before public use, set `OCTOGATE_RECONCILIATION_ENABLED=true`, and use a real PostgreSQL connection rather than JSON snapshots.
