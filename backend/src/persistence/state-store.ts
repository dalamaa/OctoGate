import pg from "pg";
import type { Pool as PgPool } from "pg";
import { JsonStateStore } from "./json-store.js";

const { Pool } = pg;

export interface AsyncStateStore<T> {
  readonly path: string;
  load(): Promise<T>;
  save(value: T): Promise<void>;
  update(mutator: (value: T) => T | Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Adapts the existing atomic JSON snapshot store to the async repository contract. */
export class JsonStateRepository<T> implements AsyncStateStore<T> {
  private readonly json: JsonStateStore<T>;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(filePath: string, initialState: () => T) {
    this.json = new JsonStateStore(filePath, initialState);
  }

  get path(): string { return this.json.path; }

  async load(): Promise<T> { return this.json.load(); }

  async save(value: T): Promise<void> {
    const operation = this.writeChain.then(() => this.json.save(value));
    this.writeChain = operation.catch(() => undefined);
    return operation;
  }

  async update(mutator: (value: T) => T | Promise<T>): Promise<T> {
    let next!: T;
    const operation = this.writeChain.then(async () => {
      next = await mutator(this.json.load());
      this.json.save(next);
    });
    this.writeChain = operation.catch(() => undefined);
    await operation;
    return next;
  }

  async close(): Promise<void> {}
}

/**
 * PostgreSQL-backed single-row snapshots for the local modular monolith.
 *
 * The application keeps domain invariants in memory and serializes each complete
 * snapshot through this repository. The row is keyed by logical store name, so
 * auth, demo state, and live order state remain isolated while sharing one free
 * local PostgreSQL instance. The write chain prevents concurrent HTTP handlers
 * from reordering snapshot writes.
 */
export class PostgresStateStore<T> implements AsyncStateStore<T> {
  private writeChain: Promise<void> = Promise.resolve();

  private constructor(
    private readonly pool: PgPool,
    private readonly key: string,
  ) {}

  static async open<T>(databaseUrl: string, key: string, initialState: () => T): Promise<PostgresStateStore<T>> {
    const pool = new Pool({ connectionString: databaseUrl, max: 4, application_name: "octogate" });
    await pool.query(`
      CREATE TABLE IF NOT EXISTS octogate_state_snapshots (
        store_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const result = await pool.query<{ payload: T }>(
      "SELECT payload FROM octogate_state_snapshots WHERE store_key = $1",
      [key],
    );
    if (result.rowCount === 0) {
      await pool.query(
        "INSERT INTO octogate_state_snapshots (store_key, payload) VALUES ($1, $2::jsonb)",
        [key, JSON.stringify(initialState())],
      );
    }
    return new PostgresStateStore(pool, key);
  }

  get path(): string { return `postgres://${this.key}`; }

  async load(): Promise<T> {
    const result = await this.pool.query<{ payload: T }>(
      "SELECT payload FROM octogate_state_snapshots WHERE store_key = $1",
      [this.key],
    );
    if (result.rowCount === 0) throw new Error(`PostgreSQL state row '${this.key}' disappeared.`);
    return result.rows[0].payload;
  }

  async save(value: T): Promise<void> {
    const payload = JSON.stringify(value);
    const operation = this.writeChain.then(async () => {
      await this.pool.query(
        `INSERT INTO octogate_state_snapshots (store_key, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (store_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [this.key, payload],
      );
    });
    this.writeChain = operation.catch(() => undefined);
    return operation;
  }

  async update(mutator: (value: T) => T | Promise<T>): Promise<T> {
    let next!: T;
    const operation = this.writeChain.then(async () => {
      const client = await this.pool.connect();
      try {
        await client.query("BEGIN");
        const result = await client.query<{ payload: T }>(
          "SELECT payload FROM octogate_state_snapshots WHERE store_key = $1 FOR UPDATE",
          [this.key],
        );
        if (result.rowCount === 0) throw new Error(`PostgreSQL state row '${this.key}' disappeared.`);
        next = await mutator(result.rows[0].payload);
        await client.query(
          "UPDATE octogate_state_snapshots SET payload = $2::jsonb, updated_at = NOW() WHERE store_key = $1",
          [this.key, JSON.stringify(next)],
        );
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    });
    this.writeChain = operation.catch(() => undefined);
    await operation;
    return next;
  }

  async close(): Promise<void> {
    await this.writeChain;
    await this.pool.end();
  }
}

export async function openStateStore<T>(options: {
  key: string;
  filePath: string;
  initialState: () => T;
}): Promise<AsyncStateStore<T>> {
  const databaseUrl = process.env.OCTOGATE_DATABASE_URL;
  if (databaseUrl) return PostgresStateStore.open(databaseUrl, options.key, options.initialState);
  return new JsonStateRepository(options.filePath, options.initialState);
}
