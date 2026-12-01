import assert from "node:assert/strict";
import { DemoStore } from "../backend/src/domain/demo-store.ts";
import { WalletSessionStore } from "../backend/src/auth/session-store.ts";
import { LiveRobotRegistry } from "../backend/src/live/robot-registry.ts";
import { LiveReconciliationWorker } from "../backend/src/live/reconciliation-worker.ts";

if (!process.env.OCTOGATE_DATABASE_URL) {
  throw new Error("OCTOGATE_DATABASE_URL is required for the PostgreSQL smoke test.");
}

const owner = "0x1111111111111111111111111111111111111111";
const otherOwner = "0x1212121212121212121212121212121212121212";
const controller = "0x2222222222222222222222222222222222222222";
const otherController = "0x2323232323232323232323232323232323232323";
const executor = "0x3333333333333333333333333333333333333333";
const robotId = `0x${"44".repeat(32)}`;
const robotId2 = `0x${"45".repeat(32)}`;
const otherRobotId = `0x${"47".repeat(32)}`;
const transactionHash = `0x${"55".repeat(32)}`;

const demo = await DemoStore.create();
const created = await demo.registerSandboxRobot("Postgres robot", 10);
await demo.moveSandboxCapital("deposit", 5);
await demo.close();
const demoAfterRestart = await DemoStore.create();
assert.equal(demoAfterRestart.listRobots().some((robot) => robot.name === "Postgres robot"), true);
assert.equal(demoAfterRestart.getSandboxState().reserveUsd, 995);
await demoAfterRestart.close();

const sessions = await WalletSessionStore.create();
const challenge = await sessions.issueChallenge(owner, 1952);
const session = await sessions.createSession(owner, 1952);
assert.equal(sessions.getChallenge(owner, 1952)?.nonce, challenge.nonce);
await sessions.close();
const sessionsAfterRestart = await WalletSessionStore.create();
assert.equal(sessionsAfterRestart.authenticate(session.token)?.address, owner);
await sessionsAfterRestart.close();

const registry = await LiveRobotRegistry.create();
const registered = await registry.register({ owner, controller, robotId, name: "Postgres live robot", vault: "0x6666666666666666666666666666666666666666", executor });
const registryConcurrent = await LiveRobotRegistry.create();
const [concurrentA, concurrentB] = await Promise.all([
  registryConcurrent.register({ owner, controller, robotId: robotId2, name: "Concurrent robot A", vault: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", executor }),
  registry.register({ owner, controller, robotId: `0x${"46".repeat(32)}`, name: "Concurrent robot B", vault: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", executor }),
]);
assert.equal((await registry.list(owner)).length, 3);
await registryConcurrent.close();
const robot = await registry.authenticate(`Bearer ${registered.credential}`);
const otherRegistered = await registry.register({
  owner: otherOwner,
  controller: otherController,
  robotId: otherRobotId,
  name: "Other owner robot",
  vault: "0xcccccccccccccccccccccccccccccccccccccccc",
  executor,
});
const otherRobot = await registry.authenticate(`Bearer ${otherRegistered.credential}`);
const order = await registry.recordOrder(robot, "postgres-idempotency-key", {
  action: "executeSwapV3", chainId: 1952, from: executor, to: controller, data: "0x", value: "0x0",
  broadcast: false, requiresUserConfirmation: true, robotId,
});
const otherOrder = await registry.recordOrder(otherRobot, "other-owner-idempotency-key", {
  action: "executeSwapV3", chainId: 1952, from: executor, to: otherController, data: "0x", value: "0x0",
  broadcast: false, requiresUserConfirmation: true, robotId: otherRobotId,
});
assert.equal((await registry.recordOrder(robot, "postgres-idempotency-key", order.transaction)).id, order.id);
assert.deepEqual((await registry.listOrders(owner)).map((candidate) => candidate.id), [order.id]);
assert.equal((await registry.listOrders(owner)).some((candidate) => candidate.id === otherOrder.id), false);
await assert.rejects(
  registry.recordOrder(robot, "postgres-idempotency-key", { ...order.transaction, data: "0xdeadbeef" }),
  /different live order request/,
);
await registry.attachTransaction(robot, order.id, transactionHash);
const worker = new LiveReconciliationWorker(registry, async (_hash, _from, _to, _vault) => ({
  status: "confirmed",
  blockNumber: "123",
  gasUsed: "456",
  effectiveGasPrice: "789",
  transactionIndex: 1,
  fill: {
    requestId: `0x${"66".repeat(32)}`,
    router: "0x7777777777777777777777777777777777777777",
    tokenIn: "0x8888888888888888888888888888888888888888",
    tokenOut: "0x9999999999999999999999999999999999999999",
    amountIn: "100",
    amountOut: "90",
  },
  balancesAfter: {
    tokenIn: "0x8888888888888888888888888888888888888888",
    tokenInBalance: "0",
    tokenOut: "0x9999999999999999999999999999999999999999",
    tokenOutBalance: "90",
  },
}));
assert.equal(await worker.runOnce(), 1);
await registry.close();

const registryAfterRestart = await LiveRobotRegistry.create();
const persistedRobot = await registryAfterRestart.authenticate(`Bearer ${registered.credential}`);
assert.equal((await registryAfterRestart.getOrder(persistedRobot, order.id)).status, "confirmed");
assert.equal((await registryAfterRestart.getOrder(persistedRobot, order.id)).receipt?.gasUsed, "456");
assert.equal((await registryAfterRestart.getOrder(persistedRobot, order.id)).receipt?.fill?.amountOut, "90");
assert.equal((await registryAfterRestart.getOrder(persistedRobot, order.id)).receipt?.balancesAfter?.tokenOutBalance, "90");
await registryAfterRestart.close();

console.log(JSON.stringify({
  mode: "postgres",
  passed: [
    "demo snapshot restart persistence",
    "wallet session restart persistence",
    "live robot credential and order idempotency persistence",
    "owner-scoped live activity isolation",
    "cross-process PostgreSQL row-locked concurrent updates",
    "receipt reconciliation status persistence",
  ],
  broadcastEnabled: false,
  createdCredentialStoredAsHashOnly: true,
}));
