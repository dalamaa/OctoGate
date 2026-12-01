import { createHash, randomBytes } from "node:crypto";
import { join } from "node:path";
import type { Address, Hex } from "viem";
import { openStateStore, type AsyncStateStore } from "../persistence/state-store.js";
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
  requestFingerprint: string;
  status: "prepared" | "submitted" | "pending" | "confirmed" | "failed" | "unknown";
  simulated: false;
  broadcastedByServer: false;
  transaction: PreparedTransaction;
  transactionHash?: Hex;
  receipt?: {
    hash: Hex;
    status: "confirmed" | "failed";
    blockNumber: string;
    gasUsed: string;
    effectiveGasPrice?: string;
    transactionIndex?: number;
    fill?: {
      requestId: Hex;
      router: Address;
      tokenIn: Address;
      tokenOut: Address;
      amountIn: string;
      amountOut: string;
    };
    balancesAfter?: {
      tokenIn: Address;
      tokenInBalance: string;
      tokenOut: Address;
      tokenOutBalance: string;
    };
    reconciledAt: string;
  };
  createdAt: string;
  updatedAt: string;
};

type RegistryState = { version: 1; robots: LiveRobot[]; orders: PreparedLiveOrder[] };

function initialState(): RegistryState { return { version: 1, robots: [], orders: [] }; }
function digest(value: string): string { return createHash("sha256").update(value).digest("hex"); }
function transactionFingerprint(transaction: PreparedTransaction): string { return digest(JSON.stringify(transaction)); }
function rawBearer(rawHeader: string | undefined): string | undefined { return rawHeader?.startsWith("Bearer ") ? rawHeader.slice(7) : rawHeader; }

export class LiveRobotRegistry {
  private readonly store: AsyncStateStore<RegistryState>;

  private constructor(store: AsyncStateStore<RegistryState>, state: RegistryState) {
    this.store = store;
    this.state = state;
  }

  private state: RegistryState;

  static async create(path = process.env.OCTOGATE_LIVE_STATE_FILE ?? join(process.cwd(), "backend/data/live.json")): Promise<LiveRobotRegistry> {
    const store = await openStateStore({ key: "live", filePath: path, initialState });
    return new LiveRobotRegistry(store, await store.load());
  }

  get persistencePath(): string { return this.store.path; }

  async close(): Promise<void> { await this.store.close(); }

  async list(owner: Address): Promise<Array<Omit<LiveRobot, "credentialHash">>> {
    this.state = await this.store.load();
    return this.state.robots.filter((robot) => robot.owner.toLowerCase() === owner.toLowerCase()).map(({ credentialHash: _credentialHash, ...publicRobot }) => publicRobot);
  }

  async listOrders(owner: Address): Promise<PreparedLiveOrder[]> {
    this.state = await this.store.load();
    const robotIds = new Set(
      this.state.robots
        .filter((robot) => robot.owner.toLowerCase() === owner.toLowerCase())
        .map((robot) => robot.robotId.toLowerCase()),
    );
    return this.state.orders
      .filter((order) => robotIds.has(order.robotId.toLowerCase()))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  async register(input: { owner: Address; controller: Address; robotId: Hex; name: string; vault: Address; executor?: Address }): Promise<{ robot: Omit<LiveRobot, "credentialHash">; credential: string }> {
    if (!/^[\w .-]{1,80}$/.test(input.name)) throw new Error("Robot name must be 1–80 letters, numbers, spaces, dots, or hyphens.");
    const credential = `og_live_${randomBytes(24).toString("base64url")}`;
    const robot: LiveRobot = {
      owner: input.owner, controller: input.controller, robotId: input.robotId, name: input.name, vault: input.vault,
      credentialId: `cred_${randomBytes(10).toString("hex")}`, credentialHash: digest(credential), executor: input.executor,
      createdAt: new Date().toISOString(),
    };
    let result!: { robot: Omit<LiveRobot, "credentialHash">; credential: string };
    this.state = await this.store.update((state) => {
      if (state.robots.some((candidate) => candidate.owner.toLowerCase() === input.owner.toLowerCase() && candidate.controller.toLowerCase() === input.controller.toLowerCase() && candidate.robotId.toLowerCase() === input.robotId.toLowerCase())) {
        throw new Error("This robot is already registered for the connected portfolio.");
      }
      state.robots.push(robot);
      const { credentialHash: _credentialHash, ...publicRobot } = robot;
      result = { robot: publicRobot, credential };
      return state;
    });
    return result;
  }

  async authenticate(rawHeader: string | undefined): Promise<LiveRobot> {
    const token = rawBearer(rawHeader);
    if (!token) throw new Error("A scoped robot credential is required.");
    this.state = await this.store.load();
    const robot = this.state.robots.find((candidate) => candidate.credentialHash === digest(token) && !candidate.revokedAt);
    if (!robot) throw new Error("The robot credential is invalid or revoked.");
    return robot;
  }

  async revoke(owner: Address, robotId: Hex): Promise<void> {
    this.state = await this.store.update((state) => {
      const robot = state.robots.find((candidate) => candidate.owner.toLowerCase() === owner.toLowerCase() && candidate.robotId.toLowerCase() === robotId.toLowerCase());
      if (!robot) throw new Error("Live robot registration was not found.");
      robot.revokedAt = new Date().toISOString();
      return state;
    });
  }

  async rotate(owner: Address, robotId: Hex): Promise<{ credentialId: string; credential: string }> {
    const credential = `og_live_${randomBytes(24).toString("base64url")}`;
    const credentialId = `cred_${randomBytes(10).toString("hex")}`;
    this.state = await this.store.update((state) => {
      const robot = state.robots.find((candidate) => candidate.owner.toLowerCase() === owner.toLowerCase() && candidate.robotId.toLowerCase() === robotId.toLowerCase());
      if (!robot) throw new Error("Live robot registration was not found.");
      robot.credentialHash = digest(credential);
      robot.credentialId = credentialId;
      robot.revokedAt = undefined;
      return state;
    });
    return { credentialId, credential };
  }

  async getOrder(robot: LiveRobot, orderId: string): Promise<PreparedLiveOrder> {
    this.state = await this.store.load();
    const order = this.state.orders.find((candidate) => candidate.id === orderId && candidate.robotId.toLowerCase() === robot.robotId.toLowerCase());
    if (!order) throw new Error("Order was not found for this robot credential.");
    return order;
  }

  async recordOrder(robot: LiveRobot, idempotencyKey: string, transaction: PreparedTransaction): Promise<PreparedLiveOrder> {
    const fingerprint = transactionFingerprint(transaction);
    const order: PreparedLiveOrder = {
      id: `og_live_${randomBytes(12).toString("hex")}`,
      robotId: robot.robotId,
      credentialId: robot.credentialId,
      idempotencyKey,
      requestFingerprint: fingerprint,
      status: "prepared",
      simulated: false,
      broadcastedByServer: false,
      transaction,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    let result!: PreparedLiveOrder;
    this.state = await this.store.update((state) => {
      const existing = state.orders.find((candidate) => candidate.robotId.toLowerCase() === robot.robotId.toLowerCase() && candidate.idempotencyKey === idempotencyKey);
      if (existing) {
        if (existing.requestFingerprint && existing.requestFingerprint !== fingerprint) {
          throw new Error("The idempotency key is already bound to a different live order request.");
        }
        result = existing;
        return state;
      }
      state.orders.push(order);
      result = order;
      return state;
    });
    return result;
  }

  async attachTransaction(robot: LiveRobot, orderId: string, transactionHash: Hex): Promise<PreparedLiveOrder> {
    let result!: PreparedLiveOrder;
    this.state = await this.store.update((state) => {
      const order = state.orders.find((candidate) => candidate.id === orderId && candidate.robotId.toLowerCase() === robot.robotId.toLowerCase());
      if (!order) throw new Error("Order was not found for this robot credential.");
      if (order.transactionHash && order.transactionHash.toLowerCase() !== transactionHash.toLowerCase()) throw new Error("A different transaction hash is already attached to this order.");
      order.transactionHash = transactionHash;
      order.status = "submitted";
      order.updatedAt = new Date().toISOString();
      result = order;
      return state;
    });
    return result;
  }

  async pendingOrders(): Promise<PreparedLiveOrder[]> {
    this.state = await this.store.load();
    return this.state.orders.filter((order) => Boolean(order.transactionHash) && ["submitted", "pending", "unknown"].includes(order.status));
  }

  async updateStatus(orderId: string, status: PreparedLiveOrder["status"], receipt?: PreparedLiveOrder["receipt"]): Promise<void> {
    this.state = await this.store.update((state) => {
      const order = state.orders.find((candidate) => candidate.id === orderId);
      if (!order) return state;
      order.status = status;
      if (receipt) order.receipt = receipt;
      order.updatedAt = new Date().toISOString();
      return state;
    });
  }
}
