import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getAddress, isAddress, recoverMessageAddress, type Hex } from "viem";
import {
  DomainError,
  DemoStore,
  type CrossRobotControl,
  type OrderInput,
  type PortfolioControls,
  type RobotControls,
} from "./domain/demo-store.js";
import type { SandboxRule, SandboxScenario } from "./domain/sandbox-automation.js";
import { XLayerContractStateReader } from "./adapters/xlayer/contract-state.js";
import { WalletSessionStore, signInMessage, type WalletSession } from "./auth/session-store.js";
import { publicLiveConfig } from "./live/config.js";
import { LiveRobotRegistry } from "./live/robot-registry.js";
import { LiveReconciliationWorker } from "./live/reconciliation-worker.js";
import { LiveTransactionService, robotIdFromInput } from "./live/transaction-service.js";
import { configuredChainId, normalizeChainId } from "./config/chain-id.js";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = existsSync(join(here, "../prototype/index.html")) ? join(here, "..") : join(here, "../..");
const store = await DemoStore.create();
const contractState = new XLayerContractStateReader();
const sessions = await WalletSessionStore.create();
const liveTransactions = new LiveTransactionService();
const liveRobots = await LiveRobotRegistry.create();
const reconciliationWorker = new LiveReconciliationWorker(liveRobots, (hash, from, to, vault) => liveTransactions.transactionStatus(hash, from, to, vault));
const runtimeChainId = configuredChainId();

const openApi = {
  openapi: "3.0.3",
  info: { title: "OctoGate Robot API", version: "0.2.0", description: "Wallet-authenticated transaction preparation plus an explicitly simulated demo API." },
  servers: [{ url: "/v1" }],
  paths: {
    "/account": { get: { summary: "Read the scoped robot account" } },
    "/orders": { post: { summary: "Submit a validated demo order", description: "Requires Idempotency-Key; demo mode never broadcasts." } },
    "/orders/{orderId}": { get: { summary: "Read an order" } },
    "/controls": { get: { summary: "Read persisted demo controls" } },
    "/robots/{robotId}/controls": { put: { summary: "Update one robot's owner-scoped controls" } },
    "/cross-robot/controls": { put: { summary: "Update a cross-robot rule" } },
    "/portfolio/controls": { put: { summary: "Update portfolio-wide controls" } },
    "/automation": { get: { summary: "Read persisted simulated global automation" } },
    "/automation/rules": { put: { summary: "Create or update an owner-scoped simulated rule" } },
    "/automation/rules/{ruleId}": { delete: { summary: "Remove a simulated rule" } },
    "/automation/scenario": { put: { summary: "Set owner-controlled simulated market/performance inputs" } },
    "/demo/robots/{robotId}/outcomes": { post: { summary: "Record an owner-entered simulated realized result; not a fill" } },
    "/demo/robots/{robotId}/active": { post: { summary: "Update a robot's persisted demo operating state (owner only)" } },
    "/sandbox/robots": { post: { summary: "Register a virtual sandbox robot (owner only)" } },
    "/sandbox/funds": { post: { summary: "Move virtual sandbox capital (owner only)" } },
    "/sandbox": { get: { summary: "Read persisted virtual sandbox state" } },
    "/credentials/{id}/revoke": { post: { summary: "Revoke the calling robot credential" } },
    "/contract-state": { get: { summary: "Read configured X Layer controller and vault state" } },
    "/config": { get: { summary: "Read wallet and live-network configuration" } },
    "/auth/nonce": { post: { summary: "Create a replay-protected wallet sign-in challenge" } },
    "/auth/verify": { post: { summary: "Verify a wallet signature and create a session" } },
    "/auth/session": { get: { summary: "Read the current wallet session" } },
    "/auth/logout": { post: { summary: "Revoke the current wallet session" } },
    "/live/portfolio": { get: { summary: "Read authenticated on-chain portfolio state" } },
    "/live/transactions/prepare": { post: { summary: "Prepare a validated user-signed transaction" } },
    "/live/transactions/{hash}": { get: { summary: "Read a transaction receipt after wallet submission" } },
    "/live/robots": { get: { summary: "List authenticated portfolio robot registrations" }, post: { summary: "Register a created vault and issue a one-time scoped robot credential" } },
    "/live/activity": { get: { summary: "List the authenticated owner's robot order activity" } },
    "/live/robots/{robotId}/credentials/rotate": { post: { summary: "Rotate a scoped live robot credential" } },
    "/live/robots/{robotId}/credentials/revoke": { post: { summary: "Revoke a scoped live robot credential" } },
    "/live/orders/prepare": { post: { summary: "Prepare an independent robot's signed swap transaction" } },
    "/live/orders/{orderId}": { get: { summary: "Read a prepared live robot order" } },
    "/live/orders/{orderId}/transaction": { post: { summary: "Attach a robot-submitted transaction hash for reconciliation" } },
  },
};

function authHeader(request: FastifyRequest): string | undefined {
  const value = request.headers.authorization;
  return Array.isArray(value) ? value[0] : value;
}

function scopedRobot(request: FastifyRequest) {
  return store.authenticate(authHeader(request));
}

function portfolioOwner(request: FastifyRequest): void {
  store.authenticateOwner(authHeader(request));
}

function walletSession(request: FastifyRequest): WalletSession {
  const session = sessions.authenticate(authHeader(request));
  if (!session) throw new DomainError(401, "WALLET_SESSION_REQUIRED", "Connect and sign in with the portfolio wallet.");
  if (session.chainId !== runtimeChainId) throw new DomainError(409, "CHAIN_MISMATCH", `Wallet session is for chain ${session.chainId}; this server is configured for chain ${runtimeChainId}.`);
  return session;
}

function sendDomainError(reply: FastifyReply, error: unknown): void {
  if (error instanceof DomainError) {
    void reply.code(error.statusCode).send({ error: { code: error.code, message: error.message } });
    return;
  }
  void reply.code(500).send({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error." } });
}

export function buildServer(): FastifyInstance {
  const app = Fastify({ logger: true, trustProxy: process.env.OCTOGATE_TRUST_PROXY === "true" });
  void app.register(cors, { origin: process.env.OCTOGATE_CORS_ORIGIN ?? true });
  void app.register(rateLimit, {
    max: Number(process.env.OCTOGATE_RATE_LIMIT_MAX ?? 120),
    timeWindow: process.env.OCTOGATE_RATE_LIMIT_WINDOW ?? "1 minute",
    allowList: ["127.0.0.1", "::1"],
  });
  if (process.env.OCTOGATE_RECONCILIATION_ENABLED === "true") reconciliationWorker.start();
  app.addHook("onClose", async () => { reconciliationWorker.stop(); await liveRobots.close(); await sessions.close(); await store.close(); });

  app.get("/health", async () => ({
    ok: true,
    service: "octogate-api",
    mode: "demo-and-wallet-preparation",
    broadcastEnabled: false,
    persistentState: store.persistencePath,
    authState: sessions.persistencePath,
    contractStateConfigured: Boolean(process.env.OCTOGATE_CONTROLLER_ADDRESS),
  }));
  app.get("/v1/openapi.json", async () => openApi);
  app.get("/v1/config", async () => publicLiveConfig());

  app.post("/v1/auth/nonce", async (request, reply) => {
    const body = request.body as { address?: unknown; chainId?: unknown } | null;
    const chainId = normalizeChainId(body?.chainId);
    if (!body || typeof body.address !== "string" || !isAddress(body.address) || chainId === undefined) {
      return reply.code(400).send({ error: { code: "AUTH_INPUT_INVALID", message: "Provide a valid wallet address and decimal or hexadecimal chainId." } });
    }
    if (chainId !== runtimeChainId) {
      return reply.code(409).send({ error: { code: "CHAIN_MISMATCH", message: `Connect to X Layer chain ${runtimeChainId} before signing in.` } });
    }
    const challenge = await sessions.issueChallenge(getAddress(body.address), chainId);
    return { ...challenge, sessionStorage: "browser sessionStorage only; the server stores only a token hash" };
  });

  app.post("/v1/auth/verify", async (request, reply) => {
    try {
      const body = request.body as { address?: unknown; chainId?: unknown; nonce?: unknown; signature?: unknown } | null;
      const chainId = normalizeChainId(body?.chainId);
      if (!body || typeof body.address !== "string" || !isAddress(body.address) || chainId === undefined || typeof body.nonce !== "string" || typeof body.signature !== "string" || !/^0x[0-9a-fA-F]+$/.test(body.signature)) {
        return reply.code(400).send({ error: { code: "AUTH_INPUT_INVALID", message: "Provide address, chainId, nonce, and signature." } });
      }
      const address = getAddress(body.address);
      if (chainId !== runtimeChainId) return reply.code(409).send({ error: { code: "CHAIN_MISMATCH", message: `Sign in on X Layer chain ${runtimeChainId}.` } });
      const challenge = sessions.getChallenge(address, chainId);
      if (!challenge || challenge.nonce !== body.nonce) return reply.code(401).send({ error: { code: "AUTH_CHALLENGE_INVALID", message: "The sign-in challenge is missing or expired. Request a new one." } });
      const recovered = await recoverMessageAddress({ message: signInMessage(challenge), signature: body.signature as Hex });
      if (recovered.toLowerCase() !== address.toLowerCase()) return reply.code(401).send({ error: { code: "SIGNATURE_MISMATCH", message: "The signature does not belong to the requested wallet." } });
      await sessions.consumeChallenge(address, chainId, body.nonce);
      const result = await sessions.createSession(address, chainId);
      return { address: result.session.address, chainId: result.session.chainId, expiresAt: result.session.expiresAt, token: result.token };
    } catch (error) {
      if (error instanceof Error) return reply.code(401).send({ error: { code: "AUTH_FAILED", message: error.message } });
      return reply.code(401).send({ error: { code: "AUTH_FAILED", message: "Wallet signature verification failed." } });
    }
  });

  app.get("/v1/auth/session", async (request, reply) => {
    const session = sessions.authenticate(authHeader(request));
    if (!session) return reply.code(401).send({ error: { code: "WALLET_SESSION_REQUIRED", message: "No active wallet session." } });
    return { authenticated: true, session };
  });

  app.post("/v1/auth/logout", async (request) => {
    await sessions.revoke(authHeader(request));
    return { authenticated: false };
  });

  app.get("/v1/live/portfolio", async (request, reply) => {
    try {
      const session = walletSession(request);
      const discoveredController = await liveTransactions.discoverController(session.address);
      const state = await contractState.read(discoveredController);
      if (!state.configured) return reply.code(404).send({ error: { code: "LIVE_PORTFOLIO_NOT_FOUND", message: "No controller owned by this wallet was found. Configure a deployed controller or factory, then create or discover the portfolio." } });
      if (state.source === "error") return reply.code(503).send({ error: { code: "LIVE_RPC_READ_FAILED", message: state.error ?? "The configured X Layer RPC could not be read." } });
      if (!state.owner || state.owner.toLowerCase() !== session.address.toLowerCase()) return reply.code(403).send({ error: { code: "PORTFOLIO_OWNER_MISMATCH", message: "This wallet does not own the configured portfolio controller." } });
      return { mode: "live", simulated: false, serverBroadcastEnabled: false, walletTransactionsEnabled: true, state };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post("/v1/live/transactions/prepare", async (request, reply) => {
    try {
      const session = walletSession(request);
      const body = request.body as { action?: unknown; input?: unknown } | null;
      if (!body || typeof body.action !== "string" || !body.input || typeof body.input !== "object") {
        return reply.code(400).send({ error: { code: "TRANSACTION_INPUT_INVALID", message: "Provide an action and object input." } });
      }
      const transaction = await liveTransactions.prepare(session.address, body.action, body.input as Record<string, unknown>);
      return { mode: "live", simulated: false, serverBroadcastEnabled: false, transaction };
    } catch (error) {
      if (error instanceof DomainError) return sendDomainError(reply, error);
      return reply.code(422).send({ error: { code: "TRANSACTION_PREPARATION_FAILED", message: error instanceof Error ? error.message : "Transaction could not be prepared." } });
    }
  });

  app.get<{ Params: { hash: string } }>("/v1/live/transactions/:hash", async (request, reply) => {
    try {
      const session = walletSession(request);
      if (!/^0x[0-9a-fA-F]{64}$/.test(request.params.hash)) return reply.code(400).send({ error: { code: "TRANSACTION_HASH_INVALID", message: "Provide a 32-byte transaction hash." } });
      const receipt = await liveTransactions.receipt(request.params.hash as Hex, session.address);
      return { mode: "live", simulated: false, receipt };
    } catch (error) {
      return reply.code(404).send({ error: { code: "TRANSACTION_NOT_AVAILABLE", message: error instanceof Error ? error.message : "Receipt is not available." } });
    }
  });

  app.get("/v1/live/robots", async (request, reply) => {
    try {
      const session = walletSession(request);
      return { mode: "live", simulated: false, robots: await liveRobots.list(session.address) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/live/activity", async (request, reply) => {
    try {
      const session = walletSession(request);
      return { mode: "live", simulated: false, orders: await liveRobots.listOrders(session.address) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post("/v1/live/robots", async (request, reply) => {
    try {
      const session = walletSession(request);
      const controller = await liveTransactions.discoverController(session.address);
      if (!controller) return reply.code(503).send({ error: { code: "LIVE_CONTROLLER_NOT_CONFIGURED", message: "Configure OCTOGATE_CONTROLLER_ADDRESS before registering robots." } });
      const body = request.body as { robotId?: unknown; name?: unknown; executor?: unknown } | null;
      if (!body || typeof body.robotId !== "string" || typeof body.name !== "string") return reply.code(400).send({ error: { code: "ROBOT_REGISTRATION_INVALID", message: "robotId and name are required after the on-chain vault exists." } });
      const robotId = robotIdFromInput(body.robotId);
      const vault = await liveTransactions.resolveVault(controller, robotId);
      const executor = body.executor === undefined || body.executor === "" ? undefined : getAddress(String(body.executor));
      const result = await liveRobots.register({ owner: session.address, controller, robotId, name: body.name, vault, executor });
      return reply.code(201).send({ mode: "live", simulated: false, robot: result.robot, credential: result.credential, credentialWarning: "This is the only response containing the credential. Store it in the robot's secret manager; OctoGate stores only a hash." });
    } catch (error) {
      return reply.code(422).send({ error: { code: "ROBOT_REGISTRATION_FAILED", message: error instanceof Error ? error.message : "Robot registration failed." } });
    }
  });

  app.post<{ Params: { robotId: string } }>("/v1/live/robots/:robotId/credentials/rotate", async (request, reply) => {
    try {
      const session = walletSession(request);
      const result = await liveRobots.rotate(session.address, robotIdFromInput(request.params.robotId));
      return { mode: "live", simulated: false, ...result, credentialWarning: "Store this credential now; it will not be shown again." };
    } catch (error) {
      return reply.code(422).send({ error: { code: "CREDENTIAL_ROTATION_FAILED", message: error instanceof Error ? error.message : "Credential rotation failed." } });
    }
  });

  app.post<{ Params: { robotId: string } }>("/v1/live/robots/:robotId/credentials/revoke", async (request, reply) => {
    try {
      const session = walletSession(request);
      await liveRobots.revoke(session.address, robotIdFromInput(request.params.robotId));
      return { mode: "live", simulated: false, status: "revoked" };
    } catch (error) {
      return reply.code(422).send({ error: { code: "CREDENTIAL_REVOCATION_FAILED", message: error instanceof Error ? error.message : "Credential revocation failed." } });
    }
  });

  app.post("/v1/live/orders/prepare", async (request, reply) => {
    try {
      const robot = await liveRobots.authenticate(authHeader(request));
      const idempotencyKey = request.headers["idempotency-key"];
      if (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 128) return reply.code(400).send({ error: { code: "IDEMPOTENCY_KEY_REQUIRED", message: "Provide an Idempotency-Key between 8 and 128 characters." } });
      const body = request.body as Record<string, unknown> | null;
      if (!body || typeof body !== "object") return reply.code(400).send({ error: { code: "ORDER_BODY_REQUIRED", message: "A structured swap request is required." } });
      const transaction = await liveTransactions.prepareRobotSwap(robot, body);
      const order = await liveRobots.recordOrder(robot, idempotencyKey, transaction);
      return reply.code(200).send(order);
    } catch (error) {
      return reply.code(422).send({ error: { code: "LIVE_ORDER_PREPARATION_FAILED", message: error instanceof Error ? error.message : "Live order could not be prepared." } });
    }
  });

  app.get<{ Params: { orderId: string } }>("/v1/live/orders/:orderId", async (request, reply) => {
    try {
      const robot = await liveRobots.authenticate(authHeader(request));
      return await liveRobots.getOrder(robot, request.params.orderId);
    } catch (error) {
      return reply.code(404).send({ error: { code: "LIVE_ORDER_NOT_FOUND", message: error instanceof Error ? error.message : "Live order was not found." } });
    }
  });

  app.post<{ Params: { orderId: string } }>("/v1/live/orders/:orderId/transaction", async (request, reply) => {
    try {
      const robot = await liveRobots.authenticate(authHeader(request));
      const body = request.body as { hash?: unknown } | null;
      if (!body || typeof body.hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(body.hash)) return reply.code(400).send({ error: { code: "TRANSACTION_HASH_INVALID", message: "Provide the 32-byte hash returned by the robot wallet." } });
      if (!robot.executor) return reply.code(422).send({ error: { code: "EXECUTOR_NOT_CONFIGURED", message: "The robot has no executor address configured." } });
      await liveTransactions.transactionStatus(body.hash as Hex, robot.executor, robot.controller, robot.vault);
      return await liveRobots.attachTransaction(robot, request.params.orderId, body.hash as Hex);
    } catch (error) {
      return reply.code(422).send({ error: { code: "TRANSACTION_ATTACHMENT_FAILED", message: error instanceof Error ? error.message : "The transaction could not be attached." } });
    }
  });

  app.get("/v1/dashboard", async (request, reply) => {
    try {
      const robots = store.listRobots();
      const query = request.query as { includeContractState?: string };
      const onChain = query.includeContractState === "true" ? await contractState.read() : undefined;
      const sandbox = store.getSandboxState();
      return {
        mode: "demo",
        simulated: true,
        broadcastEnabled: false,
        chain: { name: runtimeChainId === 1952 ? "X Layer testnet" : "X Layer mainnet", chainId: runtimeChainId, rpcMode: "read-only / fork-only" },
        account: {
          equityUsd: Number((sandbox.reserveUsd + robots.reduce((sum, robot) => sum + robot.equityUsd, 0)).toFixed(2)),
          availableUsd: Number((sandbox.reserveUsd + robots.reduce((sum, robot) => sum + robot.availableUsd, 0)).toFixed(2)),
          pnlUsd: Number(robots.reduce((sum, robot) => sum + robot.pnlUsd, 0).toFixed(2)),
          robotCount: robots.length,
        },
        robots,
        policy: {
          processor: "OrderGuard #272",
          circuitId: 17,
          circuit: "Breaker",
          status: "verified on disposable X Layer fork",
          crossRobotRule: "Configured cross-robot controls",
        },
        controls: store.getControls(),
        automation: store.getAutomation(),
        sandbox,
        ...(onChain ? { contractState: onChain } : {}),
        orders: robots.flatMap((robot) => store.getOrders(robot.id)).slice(0, 8),
      };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/account", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { mode: "demo", simulated: true, robot };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/account/equity", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { robotId: robot.id, reference: "USD snapshot", equityUsd: robot.equityUsd, availableUsd: robot.availableUsd, pnlUsd: robot.pnlUsd };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/account/balances", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { robotId: robot.id, balances: [{ asset: "USDC", amount: robot.availableUsd, usdValue: robot.availableUsd, simulated: true }] };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/account/holdings", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { robotId: robot.id, holdings: [{ asset: "USDC", quantity: robot.availableUsd, referenceUsd: robot.availableUsd, simulated: true }] };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/markets", async () => ({
    chainId: runtimeChainId,
    provider: "demo",
    quoteStatus: "not verified",
    minimumTradeVerified: false,
    liquidityVerified: false,
    note: "OKX quote credentials are not configured; no live quote or broadcast is attempted.",
  }));

  app.get("/v1/permissions", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { robotId: robot.id, ...robot.controls, exitsRemainAvailableWhenPaused: true };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/activity", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { robotId: robot.id, orders: store.getOrders(robot.id) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/sandbox", async (_request, reply) => {
    try {
      const robots = store.listRobots();
      return { mode: "sandbox", simulated: true, broadcastEnabled: false, sandbox: store.getSandboxState(), robots, orders: robots.flatMap((robot) => store.getOrders(robot.id)).slice(0, 40) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post("/v1/sandbox/robots", async (request, reply) => {
    try {
      portfolioOwner(request);
      const body = request.body as { name?: unknown; initialCapital?: unknown } | null;
      if (!body || typeof body.name !== "string") return reply.code(400).send({ error: { code: "ROBOT_REGISTRATION_INVALID", message: "Provide a robot name." } });
      const result = await store.registerSandboxRobot(body.name, Number(body.initialCapital ?? 0));
      return reply.code(201).send({ mode: "sandbox", simulated: true, broadcastEnabled: false, robot: result.robot, credential: result.credential, credentialWarning: "Sandbox credential only; no blockchain permission or real funds are involved." });
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post("/v1/sandbox/funds", async (request, reply) => {
    try {
      portfolioOwner(request);
      const body = request.body as { action?: unknown; amountUsd?: unknown; robotId?: unknown } | null;
      if (!body || !["deposit", "allocate", "withdrawal"].includes(String(body.action))) return reply.code(400).send({ error: { code: "SANDBOX_ACTION_INVALID", message: "Action must be deposit, allocate, or withdrawal." } });
      const result = await store.moveSandboxCapital(String(body.action) as "deposit" | "allocate" | "withdrawal", Number(body.amountUsd), typeof body.robotId === "string" ? body.robotId : undefined);
      return { mode: "sandbox", simulated: true, broadcastEnabled: false, ...result, sandbox: store.getSandboxState() };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post<{ Params: { robotId: string } }>("/v1/demo/robots/:robotId/active", async (request, reply) => {
    try {
      portfolioOwner(request);
      const body = request.body as { active?: unknown } | null;
      if (!body || typeof body.active !== "boolean") {
        return reply.code(400).send({ error: { code: "ACTIVE_STATE_REQUIRED", message: "Demo control requires a boolean active value." } });
      }
      const robot = await store.setRobotActive(request.params.robotId, body.active);
      return { mode: "demo", simulated: true, robotId: robot.id, active: robot.active };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/controls", async (_request, reply) => {
    try {
      return { mode: "demo", simulated: true, controls: store.getControls() };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/automation", async (_request, reply) => {
    try { return { mode: "demo", simulated: true, automation: store.getAutomation() }; }
    catch (error) { sendDomainError(reply, error); }
  });

  app.put("/v1/automation/rules", async (request, reply) => {
    try { portfolioOwner(request); return { mode: "demo", simulated: true, rule: await store.upsertAutomationRule(request.body as SandboxRule) }; }
    catch (error) { sendDomainError(reply, error); }
  });

  app.delete<{ Params: { ruleId: string } }>("/v1/automation/rules/:ruleId", async (request, reply) => {
    try { portfolioOwner(request); await store.deleteAutomationRule(request.params.ruleId); return { mode: "demo", simulated: true, deleted: true }; }
    catch (error) { sendDomainError(reply, error); }
  });

  app.put("/v1/automation/scenario", async (request, reply) => {
    try { portfolioOwner(request); return { mode: "demo", simulated: true, scenario: await store.setAutomationScenario(request.body as SandboxScenario) }; }
    catch (error) { sendDomainError(reply, error); }
  });

  app.post<{ Params: { robotId: string } }>("/v1/demo/robots/:robotId/outcomes", async (request, reply) => {
    try {
      portfolioOwner(request);
      const amountUsd = Number((request.body as { amountUsd?: unknown } | null)?.amountUsd);
      return { mode: "demo", simulated: true, robot: await store.recordSimulatedOutcome(request.params.robotId, amountUsd) };
    } catch (error) { sendDomainError(reply, error); }
  });

  app.put<{ Params: { robotId: string } }>("/v1/robots/:robotId/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, robot: await store.setRobotControls(request.params.robotId, request.body as Partial<RobotControls>) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.put("/v1/portfolio/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, portfolio: await store.setPortfolioControls(request.body as Partial<PortfolioControls>) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.put("/v1/cross-robot/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, rule: await store.setCrossRobotControl(request.body as CrossRobotControl) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/v1/contract-state", async () => contractState.read());

  app.post("/v1/orders", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      const idempotencyKey = request.headers["idempotency-key"];
      if (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
        return reply.code(400).send({ error: { code: "IDEMPOTENCY_KEY_REQUIRED", message: "Provide an Idempotency-Key between 8 and 128 characters." } });
      }
      const input = request.body as Partial<OrderInput> | null;
      if (!input || typeof input !== "object") {
        return reply.code(400).send({ error: { code: "BODY_REQUIRED", message: "JSON order body is required." } });
      }
      const order = await store.placeOrder(robot, {
        asset: String(input.asset ?? ""),
        side: input.side as OrderInput["side"],
        quantity: input.quantity,
        quoteAmount: input.quoteAmount,
        slippageBps: Number(input.slippageBps),
        expiry: String(input.expiry ?? ""),
        externalOrderRef: input.externalOrderRef,
        exitOrder: input.exitOrder === true,
        provider: input.provider,
      }, idempotencyKey);
      return reply.code(200).send(order);
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get<{ Params: { orderId: string } }>("/v1/orders/:orderId", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return store.getOrder(robot.id, request.params.orderId);
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post<{ Params: { id: string } }>("/v1/credentials/:id/revoke", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      if (request.params.id !== robot.credentialId) {
        return reply.code(403).send({ error: { code: "CREDENTIAL_SCOPE", message: "A robot credential can revoke only itself." } });
      }
      await store.revokeCredential(request.params.id);
      return { credentialId: request.params.id, status: "revoked" };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.post("/v1/webhooks/test", async (request, reply) => {
    try {
      const robot = scopedRobot(request);
      return { delivered: false, simulated: true, robotId: robot.id, note: "Webhook delivery is disabled in demo mode." };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.get("/", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/index.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/prototype/index.html", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/index.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/prototype/app.js", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/app.js"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/javascript").send(script);
  });
  app.get("/prototype/wallet-diagnostics.js", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/wallet-diagnostics.js"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/javascript").send(script);
  });
  app.get("/prototype/wallet-diagnostics-page.js", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/wallet-diagnostics-page.js"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/javascript").send(script);
  });
  app.get("/prototype/styles.css", async (_request, reply) => {
    const css = await readFile(join(projectRoot, "prototype/styles.css"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/css").send(css);
  });
  app.get("/prototype/showcase.css", async (_request, reply) => {
    const css = await readFile(join(projectRoot, "prototype/showcase.css"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/css").send(css);
  });
  app.get("/prototype/demo.js", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/demo.js"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/javascript").send(script);
  });
  app.get("/prototype/demo-rules.mjs", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/demo-rules.mjs"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/javascript").send(script);
  });
  app.get("/demo", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/demo.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/evidence", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/evidence.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/evaluation", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/evaluation.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/evaluation.json", async (_request, reply) => {
    const data = await readFile(join(projectRoot, "prototype/evaluation.json"), "utf8");
    return reply.header("Cache-Control", "no-store").type("application/json").send(data);
  });
  app.get("/llms.txt", async (_request, reply) => {
    const data = await readFile(join(projectRoot, "prototype/llms.txt"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/plain; charset=utf-8").send(data);
  });
  app.get("/robots.txt", async (_request, reply) => {
    const data = await readFile(join(projectRoot, "prototype/robots.txt"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/plain; charset=utf-8").send(data);
  });
  app.get("/wallet-diagnostics", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/wallet-diagnostics.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });
  app.get("/prototype/wallet-diagnostics.html", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/wallet-diagnostics.html"), "utf8");
    return reply.header("Cache-Control", "no-store").type("text/html").send(html);
  });

  app.setNotFoundHandler((_request, reply) => {
    void reply.code(404).send({ error: { code: "NOT_FOUND", message: "Route was not found." } });
  });
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof DomainError) {
      sendDomainError(reply, error);
      return;
    }
    void reply.code(500).send({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error." } });
  });
  return app;
}

const server = buildServer();
const port = Number(process.env.PORT ?? 3000);
const host = process.env.OCTOGATE_BIND_HOST ?? "127.0.0.1";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen({ port, host }).catch((error) => {
    server.log.error(error);
    process.exit(1);
  });
}
