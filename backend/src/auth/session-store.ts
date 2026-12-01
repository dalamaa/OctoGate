import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
import { openStateStore, type AsyncStateStore } from "../persistence/state-store.js";

const NONCE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type WalletSession = {
  address: `0x${string}`;
  chainId: number;
  expiresAt: string;
};

export type AuthChallenge = {
  address: `0x${string}`;
  chainId: number;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
  message: string;
};

type NonceRecord = AuthChallenge;
type SessionRecord = WalletSession & { tokenHash: string };
type AuthState = {
  version: 1;
  nonces: Record<string, NonceRecord>;
  sessions: SessionRecord[];
};

function key(address: string, chainId: number): string {
  return `${address.toLowerCase()}:${chainId}`;
}

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function signInMessage(challenge: Pick<AuthChallenge, "address" | "chainId" | "nonce" | "issuedAt">): string {
  return [
    "OctoGate wants you to sign in:",
    challenge.address,
    "",
    `Nonce: ${challenge.nonce}`,
    `Chain ID: ${challenge.chainId}`,
    `Issued At: ${challenge.issuedAt}`,
    "",
    "This signature authenticates the wallet session only. It does not authorize a blockchain transaction.",
  ].join("\n");
}

function initialState(): AuthState {
  return { version: 1, nonces: {}, sessions: [] };
}

export class WalletSessionStore {
  private readonly store: AsyncStateStore<AuthState>;
  private readonly state: AuthState;

  private constructor(store: AsyncStateStore<AuthState>, state: AuthState) {
    this.store = store;
    this.state = state;
  }

  static async create(path = process.env.OCTOGATE_AUTH_STATE_FILE ?? join(process.cwd(), "backend/data/auth.json")): Promise<WalletSessionStore> {
    const store = await openStateStore({ key: "auth", filePath: path, initialState });
    return new WalletSessionStore(store, await store.load());
  }

  get persistencePath(): string { return this.store.path; }

  async close(): Promise<void> { await this.store.close(); }

  private load(): AuthState {
    const state = this.state;
    const now = Date.now();
    for (const [nonceKey, challenge] of Object.entries(state.nonces)) {
      if (Date.parse(challenge.expiresAt) <= now) delete state.nonces[nonceKey];
    }
    state.sessions = state.sessions.filter((session) => Date.parse(session.expiresAt) > now);
    return state;
  }

  private async save(state: AuthState): Promise<void> { await this.store.save(state); }

  async issueChallenge(address: `0x${string}`, chainId: number): Promise<AuthChallenge> {
    const state = this.load();
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + NONCE_TTL_MS).toISOString();
    const challenge: AuthChallenge = {
      address,
      chainId,
      nonce: randomBytes(24).toString("hex"),
      issuedAt,
      expiresAt,
      message: signInMessage({ address, chainId, nonce: "pending", issuedAt }),
    };
    challenge.message = signInMessage(challenge);
    state.nonces[key(address, chainId)] = challenge;
    await this.save(state);
    return challenge;
  }

  getChallenge(address: `0x${string}`, chainId: number): AuthChallenge | undefined {
    return this.load().nonces[key(address, chainId)];
  }

  async consumeChallenge(address: `0x${string}`, chainId: number, nonce: string): Promise<AuthChallenge> {
    const state = this.load();
    const nonceKey = key(address, chainId);
    const challenge = state.nonces[nonceKey];
    if (!challenge || challenge.nonce !== nonce || Date.parse(challenge.expiresAt) <= Date.now()) {
      throw new Error("The sign-in challenge is missing, expired, or already used.");
    }
    delete state.nonces[nonceKey];
    await this.save(state);
    return challenge;
  }

  async createSession(address: `0x${string}`, chainId: number): Promise<{ token: string; session: WalletSession }> {
    const state = this.load();
    const token = randomBytes(32).toString("base64url");
    const session: WalletSession = {
      address,
      chainId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    };
    state.sessions = state.sessions.filter((candidate) => candidate.address.toLowerCase() !== address.toLowerCase());
    state.sessions.push({ ...session, tokenHash: hash(token) });
    await this.save(state);
    return { token, session };
  }

  authenticate(rawHeader: string | undefined): WalletSession | undefined {
    const token = rawHeader?.startsWith("Bearer ") ? rawHeader.slice(7) : rawHeader;
    if (!token) return undefined;
    const state = this.load();
    const session = state.sessions.find((candidate) => candidate.tokenHash === hash(token));
    if (!session) return undefined;
    const { tokenHash: _tokenHash, ...publicSession } = session;
    return publicSession;
  }

  async revoke(rawHeader: string | undefined): Promise<void> {
    const token = rawHeader?.startsWith("Bearer ") ? rawHeader.slice(7) : rawHeader;
    if (!token) return;
    const state = this.load();
    state.sessions = state.sessions.filter((candidate) => candidate.tokenHash !== hash(token));
    await this.save(state);
  }
}
