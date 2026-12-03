# OctoGate VPS deployment

This deployment targets the existing OVH VPS and keeps the API, PostgreSQL, and reconciliation worker inside one isolated Docker Compose project. Nginx is the only public entry point. PostgreSQL is never published to the host or Internet.

The current public instance is configured for the completed X Layer mainnet evidence environment, chain `196`, with genuine Breaker #17 and Uniswap V3 addresses. The API remains read-only for live transactions (`serverBroadcastEnabled=false`); no private key, keystore or executor signer is installed on the VPS. The local/testnet template in `deploy/.env.example` is explicitly synthetic and must not be copied into the production VPS environment.

## First deployment

1. Install the repository at `/opt/octogate` from the verified `main` commit.
2. Create `deploy/.env` from the owner-controlled production configuration, generate a long random alphanumeric `POSTGRES_PASSWORD`, and set `OCTOGATE_DATABASE_URL` to the same value. Use chain `196`, `https://rpc.xlayer.tech`, the confirmed mainnet factory/controller/router/WOKB/USDT0 addresses, and `OCTOGATE_SYNTHETIC_V2_ROUTER=false`. Do not copy the synthetic testnet values from `deploy/.env.example` into production. Keep the file mode `600`.
3. Start and verify the isolated project:

   ```sh
   docker compose --env-file deploy/.env -f deploy/compose.vps.yaml up -d --build
   docker compose --env-file deploy/.env -f deploy/compose.vps.yaml ps
   curl --fail http://127.0.0.1:3017/health
   ```

4. Install `deploy/nginx.octogate.http.conf` into `/etc/nginx/sites-available/`, link it in `sites-enabled`, and reload Nginx after `nginx -t` succeeds.
5. Issue a free Let's Encrypt certificate with the existing Certbot installation using the HTTP challenge and the existing `/var/www/letsencrypt` webroot.
6. Replace the HTTP-only vhost with `deploy/nginx.octogate.https.conf`, run `nginx -t`, and reload Nginx.
7. Install the backup service and timer from `deploy/octogate-backup.service` and `deploy/octogate-backup.timer`, then run one backup manually and verify its checksum.

## Updates and rollback

Pull or install a reviewed commit, run the local regression suite, then run `docker compose ... up -d --build`. Compose retains the PostgreSQL volume and restarts the API after failure. Roll back by checking out the previous verified commit and rebuilding; never delete the `octogate-postgres` volume during rollback.

## Recovery

List backups under `/var/backups/octogate`, verify the `.sha256` file, and restore into a stopped PostgreSQL service with `pg_restore --clean --if-exists`. Restore only the OctoGate database and never overwrite unrelated databases on the VPS.

## Security boundary

No private keys, seed phrases, encrypted keystores, robot executor keys, or wallet credentials belong on this VPS. The server prepares wallet/executor transactions and performs read-only receipt reconciliation; it never signs or broadcasts. The reverse proxy supplies HTTPS and forwarded-client headers, the API restricts CORS to the public origin, and the API is bound only to the host loopback port exposed to Nginx.
