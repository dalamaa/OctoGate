import cors from "@fastify/cors";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DomainError,
  DemoStore,
  type CrossRobotControl,
  type OrderInput,
  type PortfolioControls,
  type RobotControls,
} from "./domain/demo-store.js";
import { XLayerContractStateReader } from "./adapters/xlayer/contract-state.js";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, "../..");
const store = new DemoStore();
const contractState = new XLayerContractStateReader();
const runtimeChainId = Number(process.env.OCTOGATE_CHAIN_ID ?? 196);

const openApi = {
  openapi: "3.0.3",
  info: { title: "OctoGate Robot API", version: "0.1.0", description: "Demo-mode, no-broadcast API for the MVP." },
  servers: [{ url: "/v1" }],
  paths: {
    "/account": { get: { summary: "Read the scoped robot account" } },
    "/orders": { post: { summary: "Submit a validated demo order", description: "Requires Idempotency-Key; demo mode never broadcasts." } },
    "/orders/{orderId}": { get: { summary: "Read an order" } },
    "/controls": { get: { summary: "Read persisted demo controls" } },
    "/robots/{robotId}/controls": { put: { summary: "Update one robot's owner-scoped controls" } },
    "/cross-robot/controls": { put: { summary: "Update a cross-robot rule" } },
    "/portfolio/controls": { put: { summary: "Update portfolio-wide controls" } },
    "/demo/robots/{robotId}/active": { post: { summary: "Update a robot's persisted demo operating state (owner only)" } },
    "/credentials/{id}/revoke": { post: { summary: "Revoke the calling robot credential" } },
    "/contract-state": { get: { summary: "Read configured X Layer controller and vault state" } },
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

function sendDomainError(reply: FastifyReply, error: unknown): void {
  if (error instanceof DomainError) {
    void reply.code(error.statusCode).send({ error: { code: error.code, message: error.message } });
    return;
  }
  void reply.code(500).send({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error." } });
}

export function buildServer(): FastifyInstance {
  const app = Fastify({ logger: true });
  void app.register(cors, { origin: true });

  app.get("/health", async () => ({
    ok: true,
    service: "octogate-api",
    mode: "demo",
    broadcastEnabled: false,
    persistentState: store.persistencePath,
    contractStateConfigured: Boolean(process.env.OCTOGATE_CONTROLLER_ADDRESS),
  }));
  app.get("/v1/openapi.json", async () => openApi);

  app.get("/v1/dashboard", async (_request, reply) => {
    try {
      const robots = store.listRobots();
      const onChain = await contractState.read();
      return {
        mode: "demo",
        simulated: true,
        broadcastEnabled: false,
        chain: { name: runtimeChainId === 1952 ? "X Layer testnet" : "X Layer mainnet", chainId: runtimeChainId, rpcMode: "read-only / fork-only" },
        account: {
          equityUsd: Number(robots.reduce((sum, robot) => sum + robot.equityUsd, 0).toFixed(2)),
          availableUsd: Number(robots.reduce((sum, robot) => sum + robot.availableUsd, 0).toFixed(2)),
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
        contractState: onChain,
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
    chainId: 196,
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

  app.post<{ Params: { robotId: string } }>("/v1/demo/robots/:robotId/active", async (request, reply) => {
    try {
      portfolioOwner(request);
      const body = request.body as { active?: unknown } | null;
      if (!body || typeof body.active !== "boolean") {
        return reply.code(400).send({ error: { code: "ACTIVE_STATE_REQUIRED", message: "Demo control requires a boolean active value." } });
      }
      const robot = store.setRobotActive(request.params.robotId, body.active);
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

  app.put<{ Params: { robotId: string } }>("/v1/robots/:robotId/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, robot: store.setRobotControls(request.params.robotId, request.body as Partial<RobotControls>) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.put("/v1/portfolio/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, portfolio: store.setPortfolioControls(request.body as Partial<PortfolioControls>) };
    } catch (error) {
      sendDomainError(reply, error);
    }
  });

  app.put("/v1/cross-robot/controls", async (request, reply) => {
    try {
      portfolioOwner(request);
      return { mode: "demo", simulated: true, rule: store.setCrossRobotControl(request.body as CrossRobotControl) };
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
      const order = store.placeOrder(robot, {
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
      store.revokeCredential(request.params.id);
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
    return reply.type("text/html").send(html);
  });
  app.get("/prototype/index.html", async (_request, reply) => {
    const html = await readFile(join(projectRoot, "prototype/index.html"), "utf8");
    return reply.type("text/html").send(html);
  });
  app.get("/prototype/app.js", async (_request, reply) => {
    const script = await readFile(join(projectRoot, "prototype/app.js"), "utf8");
    return reply.type("application/javascript").send(script);
  });
  app.get("/prototype/styles.css", async (_request, reply) => {
    const css = await readFile(join(projectRoot, "prototype/styles.css"), "utf8");
    return reply.type("text/css").send(css);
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
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen({ port, host: "127.0.0.1" }).catch((error) => {
    server.log.error(error);
    process.exit(1);
  });
}
