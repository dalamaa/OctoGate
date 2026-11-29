import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
import type { Address, Hex } from "viem";
import { JsonStateStore } from "../persistence/json-store.js";
import type { PreparedTransaction } from "./transaction-service.js";

type LiveRobot = {
  owner: Address;
  controller: Address;
  robotId: Hex;
  name: string;
  vault: Address;
  credentialId: string;
  credentialHash: string;
  executor?: Address;
  revokedAt?: string;
  createdAt: string;
};

export type PreparedLiveOrder = {
  id: string;
  robotId: Hex;
  credentialId: string;
  idempotencyKey: string;
  status: "prepared" | "submitted" | "pending" | "confirmed" | "failed" | "unknown";
  simulated: false;
  broadcastedByServer: false;
  transaction: PreparedTransaction;
  transactionHash?: Hex;
  createdAt: string;
  updatedAt: string;
};

type RegistryState = { version: 1; robots: LiveRobot[]; orders: PreparedLiveOrder[] };

function initialState(): RegistryState { return { version: 1, robots: [], orders: [] }; }
function digest(value: string): string { return createHash("sha256").update(value).digest("hex"); }
function rawBearer(rawHeader: string | undefined): string | undefined { return rawHeader?.startsWith("Bearer ") ? rawHeader.slice(7) : rawHeader; }

export class LiveRobotRegistry {
  private readonly store: JsonStateStore<RegistryState>;

  constructor(path = process.env.OCTOGATE_LIVE_STATE_FILE ?? join(process.cwd(), "backend/data/live.json")) {
    this.store = new JsonStateStore<RegistryState>(path, initialState);
  }

  private load(): RegistryState { return this.store.load(); }
  private save(state: RegistryState): void { this.store.save(state); }

  list(owner: Address): Array<Omit<LiveRobot, "credentialHash">> {
    return this.load().robots.filter((robot) => robot.owner.toLowerCase() === owner.toLowerCase()).map(({ credentialHash: _credentialHash, ...publicRobot }) => publicRobot);
  }

  register(input: { owner: Address; controller: Address; robotId: Hex; name: string; vault: Address; executor?: Address }): { robot: Omit<LiveRobot, "credentialHash">; credential: string } {
    const state = this.load();
    if (!/^[\w .-]{1,80}$/.test(input.name)) throw new Error("Robot name must be 1–80 letters, numbers, spaces, dots, or hyphens.");
    if (state.robots.some((robot) => robot.owner.toLowerCase() === input.owner.toLowerCase() && robot.controller.toLowerCase() === input.controller.toLowerCase() && robot.robotId.toLowerCase() === input.robotId.toLowerCase())) {
      throw new Error("This robot is already registered for the connected portfolio.");
    }
    const credential = `og_live_${randomBytes(24).toString("base64url")}`;
    const robot: LiveRobot = {
      owner: input.owner, controller: input.controller, robotId: input.robotId, name: input.name, vault: input.vault,
      credentialId: `cred_${randomBytes(10).toString("hex")}`, credentialHash: digest(credential), executor: input.executor,
      createdAt: new Date().toISOString(),
    };
    state.robots.push(robot);
    this.save(state);
    const { credentialHash: _credentialHash, ...publicRobot } = robot;
    return { robot: publicRobot, credential };
  }

  authenticate(rawHeader: string | undefined): LiveRobot {
    const token = rawBearer(rawHeader);
    if (!token) throw new Error("A scoped robot credential is required.");
    const robot = this.load().robots.find((candidate) => candidate.credentialHash === digest(token) && !candidate.revokedAt);
    if (!robot) throw new Error("The robot credential is invalid or revoked.");
    return robot;
  }

  revoke(owner: Address, robotId: Hex): void {
    const state = this.load();
    const robot = state.robots.find((candidate) => candidate.owner.toLowerCase() === owner.toLowerCase() && candidate.robotId.toLowerCase() === robotId.toLowerCase());
    if (!robot) throw new Error("Live robot registration was not found.");
    robot.revokedAt = new Date().toISOString();
    this.save(state);
  }

  rotate(owner: Address, robotId: Hex): { credentialId: string; credential: string } {
    const state = this.load();
    const robot = state.robots.find((candidate) => candidate.owner.toLowerCase() === owner.toLowerCase() && candidate.robotId.toLowerCase() === robotId.toLowerCase());
    if (!robot) throw new Error("Live robot registration was not found.");
    const credential = `og_live_${randomBytes(24).toString("base64url")}`;
    robot.credentialHash = digest(credential);
    robot.credentialId = `cred_${randomBytes(10).toString("hex")}`;
    robot.revokedAt = undefined;
    this.save(state);
    return { credentialId: robot.credentialId, credential };
  }

  getOrder(robot: LiveRobot, orderId: string): PreparedLiveOrder {
    const order = this.load().orders.find((candidate) => candidate.id === orderId && candidate.robotId.toLowerCase() === robot.robotId.toLowerCase());
    if (!order) throw new Error("Order was not found for this robot credential.");
    return order;
  }

  recordOrder(robot: LiveRobot, idempotencyKey: string, transaction: PreparedTransaction): PreparedLiveOrder {
    const state = this.load();
    const existing = state.orders.find((order) => order.robotId.toLowerCase() === robot.robotId.toLowerCase() && order.idempotencyKey === idempotencyKey);
    if (existing) return existing;
    const order: PreparedLiveOrder = {
      id: `og_live_${randomBytes(12).toString("hex")}`,
      robotId: robot.robotId,
      credentialId: robot.credentialId,
      idempotencyKey,
      status: "prepared",
      simulated: false,
      broadcastedByServer: false,
      transaction,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.orders.push(order);
    this.save(state);
    return order;
  }

  attachTransaction(robot: LiveRobot, orderId: string, transactionHash: Hex): PreparedLiveOrder {
    const state = this.load();
    const order = state.orders.find((candidate) => candidate.id === orderId && candidate.robotId.toLowerCase() === robot.robotId.toLowerCase());
    if (!order) throw new Error("Order was not found for this robot credential.");
    if (order.transactionHash && order.transactionHash.toLowerCase() !== transactionHash.toLowerCase()) throw new Error("A different transaction hash is already attached to this order.");
    order.transactionHash = transactionHash;
    order.status = "submitted";
    order.updatedAt = new Date().toISOString();
    this.save(state);
    return order;
  }

  pendingOrders(): PreparedLiveOrder[] {
    return this.load().orders.filter((order) => Boolean(order.transactionHash) && ["submitted", "pending", "unknown"].includes(order.status));
  }

  updateStatus(orderId: string, status: PreparedLiveOrder["status"]): void {
    const state = this.load();
    const order = state.orders.find((candidate) => candidate.id === orderId);
    if (!order) return;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    this.save(state);
  }
}
