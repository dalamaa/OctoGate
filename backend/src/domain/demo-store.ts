import { join } from "node:path";
import { openStateStore, type AsyncStateStore } from "../persistence/state-store.js";

export type OrderSide = "buy" | "sell";
export type OrderStatus = "confirmed" | "rejected";

export type OrderInput = {
  asset: string;
  side: OrderSide;
  quantity?: number;
  quoteAmount?: number;
  slippageBps: number;
  expiry: string;
  externalOrderRef?: string;
  exitOrder?: boolean;
  provider?: "demo" | "okx" | "uniswap";
};

export type RobotControls = {
  maxTradeUsd: number;
  maxDailyLossUsd: number;
  reserveFloorUsd: number;
  allowedAssets: string[];
  allowedVenues: string[];
  exitOnly: boolean;
};

export type PortfolioControls = {
  maxTradeUsd: number;
  reserveFloorUsd: number;
};

export type CrossRobotControl = {
  sourceRobotId: string;
  targetRobotId: string;
  enabled: boolean;
  reason: string;
};

export type RobotAccount = {
  id: string;
  name: string;
  status: "active" | "paused";
  active: boolean;
  equityUsd: number;
  availableUsd: number;
  reservedUsd: number;
  pnlUsd: number;
  pnlPercent: number;
  maxTradeUsd: number;
  policy: string;
  credentialId: string;
  controls: RobotControls;
};

export type DemoOrder = OrderInput & {
  id: string;
  robotId: string;
  status: OrderStatus;
  simulated: true;
  broadcast: false;
  policyDecision: "allowed" | "denied";
  rejectionCode?: string;
  receivedAt: string;
  updatedAt: string;
  provider: "demo";
};

export type SandboxActivity = {
  id: string;
  type: "deposit" | "allocation" | "withdrawal" | "order";
  robotId?: string;
  amountUsd: number;
  status: "confirmed" | "rejected";
  detail: string;
  createdAt: string;
};

export type EquitySnapshot = {
  timestamp: string;
  equityUsd: number;
  reason: string;
};

type Credential = {
  id: string;
  key: string;
  robotId: string;
  revoked: boolean;
};

type PersistedDemoState = {
  version: 2;
  sequence: number;
  ownerKey: string;
  robots: RobotAccount[];
  credentials: Credential[];
  orders: DemoOrder[];
  idempotency: Array<[string, string]>;
  portfolioControls: PortfolioControls;
  crossRobotControls: CrossRobotControl[];
  sandboxReserveUsd?: number;
  sandboxActivities?: SandboxActivity[];
  equitySnapshots?: EquitySnapshot[];
};

const DEMO_OWNER_KEY = "demo_owner_key";

function controls(overrides: Partial<RobotControls> = {}): RobotControls {
  return {
    maxTradeUsd: overrides.maxTradeUsd ?? 0.12,
    maxDailyLossUsd: overrides.maxDailyLossUsd ?? 0,
    reserveFloorUsd: overrides.reserveFloorUsd ?? 0,
    allowedAssets: overrides.allowedAssets ?? ["USDC", "WOKB", "XETH"],
    allowedVenues: overrides.allowedVenues ?? ["demo"],
    exitOnly: overrides.exitOnly ?? false,
  };
}

function initialState(): PersistedDemoState {
  const atlasControls = controls();
  const kestrelControls = controls();
  const northstarControls = controls({ reserveFloorUsd: 0.05 });
  const robots: RobotAccount[] = [
    {
      id: "robot_atlas", name: "Atlas", status: "active", active: true, equityUsd: 0.34,
      availableUsd: 0.34, reservedUsd: 0, pnlUsd: 0.01, pnlPercent: 3.03,
      maxTradeUsd: atlasControls.maxTradeUsd, policy: "Breaker 17 · configurable conflict guard",
      credentialId: "cred_atlas_demo", controls: atlasControls,
    },
    {
      id: "robot_kestrel", name: "Kestrel", status: "active", active: true, equityUsd: 0.33,
      availableUsd: 0.33, reservedUsd: 0, pnlUsd: -0.01, pnlPercent: -2.94,
      maxTradeUsd: kestrelControls.maxTradeUsd, policy: "Breaker 17 · configurable conflict guard",
      credentialId: "cred_kestrel_demo", controls: kestrelControls,
    },
    {
      id: "robot_northstar", name: "Northstar", status: "paused", active: false, equityUsd: 0.33,
      availableUsd: 0.33, reservedUsd: 0, pnlUsd: 0, pnlPercent: 0,
      maxTradeUsd: northstarControls.maxTradeUsd, policy: "Reserve boundary · exits always available",
      credentialId: "cred_northstar_demo", controls: northstarControls,
    },
  ];
  return {
    version: 2, sequence: 0, ownerKey: DEMO_OWNER_KEY, robots,
    credentials: [
      { id: "cred_atlas_demo", key: "demo_atlas_key", robotId: "robot_atlas", revoked: false },
      { id: "cred_kestrel_demo", key: "demo_kestrel_key", robotId: "robot_kestrel", revoked: false },
      { id: "cred_northstar_demo", key: "demo_northstar_key", robotId: "robot_northstar", revoked: false },
    ],
    orders: [], idempotency: [],
    portfolioControls: { maxTradeUsd: 0, reserveFloorUsd: 0 },
    crossRobotControls: [{
      sourceRobotId: "robot_atlas", targetRobotId: "robot_kestrel", enabled: true,
      reason: "Configured mutual-exclusion example",
    }],
    sandboxReserveUsd: 1000,
    sandboxActivities: [],
    equitySnapshots: [],
  };
}

function finiteNonNegative(value: number | undefined, field: string): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isFinite(value) || value < 0) {
    throw new DomainError(422, "CONTROL_VALUE_INVALID", `${field} must be a finite non-negative number.`);
  }
  return value;
}

function normalizeAssets(value: string[] | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((asset) => !/^[A-Z0-9_/-]{2,24}$/.test(asset))) {
    throw new DomainError(422, "CONTROL_ASSET_INVALID", "allowedAssets must contain uppercase asset symbols.");
  }
  return [...new Set(value)];
}

export class DemoStore {
  private readonly stateStore: AsyncStateStore<PersistedDemoState>;
  private readonly robots = new Map<string, RobotAccount>();
  private readonly credentials = new Map<string, Credential>();
  private readonly orders = new Map<string, DemoOrder>();
  private readonly idempotency = new Map<string, string>();
  private portfolioControls: PortfolioControls;
  private crossRobotControls: CrossRobotControl[];
  private sandboxReserveUsd: number;
  private sandboxActivities: SandboxActivity[];
  private equitySnapshots: EquitySnapshot[];
  private sequence: number;
  private readonly ownerKey: string;

  private constructor(stateStore: AsyncStateStore<PersistedDemoState>, state: PersistedDemoState) {
    this.stateStore = stateStore;
    this.sequence = state.sequence;
    this.ownerKey = state.ownerKey;
    this.portfolioControls = state.portfolioControls;
    this.crossRobotControls = state.crossRobotControls;
    this.sandboxReserveUsd = state.sandboxReserveUsd ?? 1000;
    this.sandboxActivities = state.sandboxActivities ?? [];
    this.equitySnapshots = state.equitySnapshots ?? [];
    for (const robot of state.robots) this.robots.set(robot.id, robot);
    for (const credential of state.credentials) this.credentials.set(credential.id, credential);
    for (const order of state.orders) this.orders.set(order.id, order);
    for (const [key, orderId] of state.idempotency) this.idempotency.set(key, orderId);
  }

  static async create(statePath = process.env.OCTOGATE_STATE_FILE ?? join(process.cwd(), "backend/data/state.json")): Promise<DemoStore> {
    const stateStore = await openStateStore({ key: "demo", filePath: statePath, initialState });
    return new DemoStore(stateStore, await stateStore.load());
  }

  get persistencePath(): string { return this.stateStore.path; }

  async close(): Promise<void> { await this.stateStore.close(); }

  private async persist(): Promise<void> {
    await this.stateStore.save({
      version: 2, sequence: this.sequence, ownerKey: this.ownerKey,
      robots: [...this.robots.values()], credentials: [...this.credentials.values()],
      orders: [...this.orders.values()], idempotency: [...this.idempotency.entries()],
      portfolioControls: this.portfolioControls, crossRobotControls: this.crossRobotControls,
      sandboxReserveUsd: this.sandboxReserveUsd, sandboxActivities: this.sandboxActivities,
      equitySnapshots: this.equitySnapshots,
    });
  }

  private recordSnapshot(reason: string): void {
    const equityUsd = this.sandboxReserveUsd + [...this.robots.values()].reduce((sum, robot) => sum + robot.equityUsd, 0);
    this.equitySnapshots.push({ timestamp: new Date().toISOString(), equityUsd: Number(equityUsd.toFixed(2)), reason });
    if (this.equitySnapshots.length > 180) this.equitySnapshots = this.equitySnapshots.slice(-180);
  }

  private recordActivity(activity: Omit<SandboxActivity, "id" | "createdAt">): void {
    this.sandboxActivities.push({ ...activity, id: `sandbox_activity_${++this.sequence}`, createdAt: new Date().toISOString() });
    if (this.sandboxActivities.length > 240) this.sandboxActivities = this.sandboxActivities.slice(-240);
  }

  authenticate(rawKey: string | undefined): RobotAccount {
    const key = rawKey?.startsWith("Bearer ") ? rawKey.slice(7) : rawKey;
    const credential = [...this.credentials.values()].find((candidate) => candidate.key === key);
    if (!credential || credential.revoked) throw new DomainError(401, "INVALID_CREDENTIAL", "Use a scoped robot credential.");
    const robot = this.robots.get(credential.robotId);
    if (!robot) throw new DomainError(401, "INVALID_CREDENTIAL", "Robot account is unavailable.");
    return robot;
  }

  authenticateOwner(rawKey: string | undefined): void {
    const key = rawKey?.startsWith("Bearer ") ? rawKey.slice(7) : rawKey;
    if (key !== this.ownerKey) throw new DomainError(401, "INVALID_OWNER_CREDENTIAL", "Use the portfolio owner credential.");
  }

  getRobot(robotId: string): RobotAccount {
    const robot = this.robots.get(robotId);
    if (!robot) throw new DomainError(404, "ROBOT_NOT_FOUND", "Robot account was not found.");
    return robot;
  }

  async setRobotActive(robotId: string, active: boolean): Promise<RobotAccount> {
    const robot = this.getRobot(robotId);
    robot.active = active;
    robot.status = active ? "active" : "paused";
    await this.persist();
    return robot;
  }

  listRobots(): RobotAccount[] {
    return [...this.robots.values()].map((robot) => ({ ...robot, controls: { ...robot.controls } }));
  }

  getOrders(robotId: string): DemoOrder[] {
    return [...this.orders.values()].filter((order) => order.robotId === robotId)
      .sort((left, right) => right.receivedAt.localeCompare(left.receivedAt));
  }

  getOrder(robotId: string, orderId: string): DemoOrder {
    const order = this.orders.get(orderId);
    if (!order || order.robotId !== robotId) throw new DomainError(404, "ORDER_NOT_FOUND", "Order was not found for this robot account.");
    return order;
  }

  getControls(): { portfolio: PortfolioControls; robots: RobotAccount[]; crossRobot: CrossRobotControl[] } {
    return {
      portfolio: { ...this.portfolioControls },
      robots: this.listRobots(),
      crossRobot: this.crossRobotControls.map((rule) => ({ ...rule })),
    };
  }

  getSandboxState(): { reserveUsd: number; activities: SandboxActivity[]; equitySnapshots: EquitySnapshot[] } {
    return {
      reserveUsd: this.sandboxReserveUsd,
      activities: this.sandboxActivities.slice().reverse(),
      equitySnapshots: this.equitySnapshots.slice(-90),
    };
  }

  async registerSandboxRobot(nameInput: string, initialCapitalInput = 0): Promise<{ robot: RobotAccount; credential: string }> {
    const name = String(nameInput ?? "").trim();
    if (!name || name.length > 80) throw new DomainError(422, "ROBOT_NAME_INVALID", "Robot name must contain between 1 and 80 characters.");
    const initialCapital = finiteNonNegative(Number(initialCapitalInput), "initialCapital") ?? 0;
    if (initialCapital > this.sandboxReserveUsd) throw new DomainError(422, "SANDBOX_RESERVE_INSUFFICIENT", "The sandbox reserve does not have enough virtual capital for this allocation.");
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "robot";
    let id = `robot_${base}`;
    let suffix = 1;
    while (this.robots.has(id)) id = `robot_${base}_${suffix++}`;
    const credentialId = `cred_${base}_${++this.sequence}_sandbox`;
    const credential = `sandbox_${base}_${this.sequence}_${Date.now().toString(36)}`;
    const robotControls = controls({ maxTradeUsd: 0 });
    const robot: RobotAccount = {
      id, name, status: "active", active: true, equityUsd: initialCapital, availableUsd: initialCapital,
      reservedUsd: 0, pnlUsd: 0, pnlPercent: 0, maxTradeUsd: robotControls.maxTradeUsd,
      policy: "Sandbox account · configurable controls", credentialId, controls: robotControls,
    };
    this.robots.set(id, robot);
    this.credentials.set(credentialId, { id: credentialId, key: credential, robotId: id, revoked: false });
    this.sandboxReserveUsd -= initialCapital;
    if (initialCapital > 0) this.recordActivity({ type: "allocation", robotId: id, amountUsd: initialCapital, status: "confirmed", detail: `Allocated virtual capital to ${name}.` });
    this.recordSnapshot("robot registered");
    await this.persist();
    return { robot: { ...robot, controls: { ...robot.controls } }, credential };
  }

  async moveSandboxCapital(action: "deposit" | "allocate" | "withdrawal", amountInput: number, robotId?: string): Promise<{ reserveUsd: number; robot?: RobotAccount }> {
    const amount = Number(amountInput);
    if (!Number.isFinite(amount) || amount <= 0) throw new DomainError(422, "SANDBOX_AMOUNT_INVALID", "Virtual capital must be greater than zero.");
    const robot = robotId ? this.getRobot(robotId) : undefined;
    if ((action === "allocate" || action === "withdrawal") && !robot) throw new DomainError(422, "SANDBOX_ROBOT_REQUIRED", "Choose a robot for this capital action.");
    if (action === "deposit") {
      this.sandboxReserveUsd += amount;
      this.recordActivity({ type: "deposit", amountUsd: amount, status: "confirmed", detail: "Added virtual capital to the sandbox reserve." });
    } else if (action === "allocate") {
      if (amount > this.sandboxReserveUsd) throw new DomainError(422, "SANDBOX_RESERVE_INSUFFICIENT", "The sandbox reserve does not have enough virtual capital.");
      this.sandboxReserveUsd -= amount;
      robot!.equityUsd += amount;
      robot!.availableUsd += amount;
      this.recordActivity({ type: "allocation", robotId: robot!.id, amountUsd: amount, status: "confirmed", detail: `Allocated virtual capital to ${robot!.name}.` });
    } else {
      if (amount > robot!.availableUsd) throw new DomainError(422, "SANDBOX_BALANCE_INSUFFICIENT", `The selected robot has only ${robot!.availableUsd.toFixed(2)} virtual USD available.`);
      robot!.availableUsd -= amount;
      robot!.equityUsd -= amount;
      this.sandboxReserveUsd += amount;
      this.recordActivity({ type: "withdrawal", robotId: robot!.id, amountUsd: amount, status: "confirmed", detail: `Returned virtual capital from ${robot!.name} to the sandbox reserve.` });
    }
    this.recordSnapshot(action);
    await this.persist();
    return { reserveUsd: this.sandboxReserveUsd, robot: robot ? { ...robot, controls: { ...robot.controls } } : undefined };
  }

  async setPortfolioControls(input: Partial<PortfolioControls>): Promise<PortfolioControls> {
    if (!input || typeof input !== "object") throw new DomainError(422, "CONTROL_BODY_REQUIRED", "Portfolio controls must be an object.");
    const maxTradeUsd = finiteNonNegative(input.maxTradeUsd, "maxTradeUsd");
    const reserveFloorUsd = finiteNonNegative(input.reserveFloorUsd, "reserveFloorUsd");
    if (maxTradeUsd !== undefined) this.portfolioControls.maxTradeUsd = maxTradeUsd;
    if (reserveFloorUsd !== undefined) this.portfolioControls.reserveFloorUsd = reserveFloorUsd;
    await this.persist();
    return { ...this.portfolioControls };
  }

  async setRobotControls(robotId: string, input: Partial<RobotControls>): Promise<RobotAccount> {
    if (!input || typeof input !== "object") throw new DomainError(422, "CONTROL_BODY_REQUIRED", "Robot controls must be an object.");
    const robot = this.getRobot(robotId);
    const maxTradeUsd = finiteNonNegative(input.maxTradeUsd, "maxTradeUsd");
    const maxDailyLossUsd = finiteNonNegative(input.maxDailyLossUsd, "maxDailyLossUsd");
    const reserveFloorUsd = finiteNonNegative(input.reserveFloorUsd, "reserveFloorUsd");
    const allowedAssets = normalizeAssets(input.allowedAssets);
    if (maxTradeUsd !== undefined) robot.controls.maxTradeUsd = maxTradeUsd;
    if (maxDailyLossUsd !== undefined) robot.controls.maxDailyLossUsd = maxDailyLossUsd;
    if (reserveFloorUsd !== undefined) robot.controls.reserveFloorUsd = reserveFloorUsd;
    if (allowedAssets !== undefined) robot.controls.allowedAssets = allowedAssets;
    if (input.allowedVenues !== undefined) {
      if (!Array.isArray(input.allowedVenues) || input.allowedVenues.some((venue) => typeof venue !== "string" || venue.length === 0)) {
        throw new DomainError(422, "CONTROL_VENUE_INVALID", "allowedVenues must contain non-empty venue names.");
      }
      robot.controls.allowedVenues = [...new Set(input.allowedVenues)];
    }
    if (input.exitOnly !== undefined) robot.controls.exitOnly = input.exitOnly;
    robot.maxTradeUsd = robot.controls.maxTradeUsd;
    await this.persist();
    return robot;
  }

  async setCrossRobotControl(input: CrossRobotControl): Promise<CrossRobotControl> {
    if (!input || typeof input !== "object") throw new DomainError(422, "CONTROL_BODY_REQUIRED", "Cross-robot controls must be an object.");
    this.getRobot(input.sourceRobotId);
    this.getRobot(input.targetRobotId);
    if (input.sourceRobotId === input.targetRobotId) throw new DomainError(422, "CROSS_ROBOT_SELF_REFERENCE", "A cross-robot rule needs two different robots.");
    if (typeof input.enabled !== "boolean" || typeof input.reason !== "string" || input.reason.length > 240) {
      throw new DomainError(422, "CROSS_ROBOT_CONTROL_INVALID", "enabled and a reason are required.");
    }
    const next = { ...input };
    this.crossRobotControls = this.crossRobotControls.filter((rule) => rule.sourceRobotId !== input.sourceRobotId || rule.targetRobotId !== input.targetRobotId);
    this.crossRobotControls.push(next);
    await this.persist();
    return { ...next };
  }

  async placeOrder(robot: RobotAccount, input: OrderInput, idempotencyKey: string): Promise<DemoOrder> {
    const existingId = this.idempotency.get(`${robot.id}:${idempotencyKey}`);
    if (existingId) return this.getOrder(robot.id, existingId);
    if (!input.asset || !/^[A-Z0-9_/-]{2,24}$/.test(input.asset)) throw new DomainError(422, "UNSUPPORTED_ASSET", "Use a supported uppercase spot asset symbol.");
    if (input.side !== "buy" && input.side !== "sell") throw new DomainError(422, "UNSUPPORTED_SIDE", "Only spot buy and sell orders are supported.");
    const hasQuantity = typeof input.quantity === "number";
    const hasQuoteAmount = typeof input.quoteAmount === "number";
    if (hasQuantity === hasQuoteAmount || (!hasQuantity && !hasQuoteAmount)) throw new DomainError(422, "ORDER_SHAPE_INVALID", "Provide exactly one of quantity or quoteAmount.");
    const amount = input.quoteAmount ?? input.quantity ?? 0;
    if (!Number.isFinite(amount) || amount <= 0) throw new DomainError(422, "AMOUNT_INVALID", "Order amount must be greater than zero.");
    if (!Number.isInteger(input.slippageBps) || input.slippageBps < 0 || input.slippageBps > 500) throw new DomainError(422, "SLIPPAGE_INVALID", "Slippage must be an integer from 0 to 500 bps.");
    if (!input.expiry || Date.parse(input.expiry) <= Date.now()) throw new DomainError(422, "EXPIRY_INVALID", "Order expiry must be in the future.");

    const allRobots = [...this.robots.values()];
    const portfolioAvailable = allRobots.reduce((sum, candidate) => sum + candidate.availableUsd, 0);
    const exceedsRobotLimit = robot.controls.maxTradeUsd > 0 && amount > robot.controls.maxTradeUsd;
    const exceedsPortfolioLimit = this.portfolioControls.maxTradeUsd > 0 && amount > this.portfolioControls.maxTradeUsd;
    const violatesRobotReserve = robot.availableUsd - amount < robot.controls.reserveFloorUsd;
    const violatesPortfolioReserve = portfolioAvailable - amount < this.portfolioControls.reserveFloorUsd;
    const venue = input.provider ?? "demo";
    const assetDisallowed = !robot.controls.allowedAssets.includes(input.asset);
    const venueDisallowed = !robot.controls.allowedVenues.includes(venue);
    const exitOrder = input.exitOrder === true;
    const dailyLossLimitHit = robot.controls.maxDailyLossUsd > 0 && robot.pnlUsd <= -robot.controls.maxDailyLossUsd;
    const conflict = this.crossRobotControls.some((rule) => rule.enabled && rule.targetRobotId === robot.id && this.robots.get(rule.sourceRobotId)?.active === true);
    const rejected = (robot.status !== "active" && !exitOrder) || (robot.controls.exitOnly && !exitOrder)
      || (dailyLossLimitHit && !exitOrder) || (exceedsRobotLimit && !exitOrder) || (exceedsPortfolioLimit && !exitOrder)
      || (violatesRobotReserve && !exitOrder) || (violatesPortfolioReserve && !exitOrder)
      || assetDisallowed || venueDisallowed || (conflict && !exitOrder);
    const rejectionCode = robot.status !== "active" && !exitOrder ? "ROBOT_PAUSED"
      : robot.controls.exitOnly && !exitOrder ? "EXIT_ONLY"
        : dailyLossLimitHit && !exitOrder ? "MAX_DAILY_LOSS"
          : exceedsRobotLimit && !exitOrder ? "MAX_ROBOT_TRADE_AMOUNT"
            : exceedsPortfolioLimit && !exitOrder ? "MAX_PORTFOLIO_TRADE_AMOUNT"
              : violatesRobotReserve && !exitOrder ? "ROBOT_RESERVE_FLOOR"
                : violatesPortfolioReserve && !exitOrder ? "PORTFOLIO_RESERVE_FLOOR"
                  : assetDisallowed ? "ASSET_NOT_ALLOWED"
                    : venueDisallowed ? "VENUE_NOT_ALLOWED"
                      : conflict && !exitOrder ? "CROSS_ROBOT_CONFLICT" : undefined;
    const now = new Date().toISOString();
    const order: DemoOrder = {
      ...input, id: `og_demo_${++this.sequence}`, robotId: robot.id,
      status: rejected ? "rejected" : "confirmed", simulated: true, broadcast: false,
      policyDecision: rejected ? "denied" : "allowed", rejectionCode,
      receivedAt: now, updatedAt: now, provider: "demo",
    };
    this.orders.set(order.id, order);
    this.idempotency.set(`${robot.id}:${idempotencyKey}`, order.id);
    if (order.status === "confirmed") {
      const delta = order.side === "sell" ? amount : -amount;
      robot.availableUsd = Number(Math.max(0, robot.availableUsd + delta).toFixed(8));
      robot.equityUsd = Number(Math.max(0, robot.equityUsd + delta).toFixed(8));
      robot.pnlUsd = Number((robot.pnlUsd + delta).toFixed(8));
      robot.pnlPercent = robot.equityUsd > 0 ? Number(((robot.pnlUsd / robot.equityUsd) * 100).toFixed(2)) : 0;
    }
    this.recordActivity({ type: "order", robotId: robot.id, amountUsd: amount, status: order.status, detail: order.status === "confirmed" ? `${robot.name} simulated ${order.side} order confirmed.` : `${robot.name} simulated order rejected${order.rejectionCode ? `: ${order.rejectionCode}.` : "."}` });
    this.recordSnapshot(order.status === "confirmed" ? "order confirmed" : "order rejected");
    await this.persist();
    return order;
  }

  async revokeCredential(credentialId: string): Promise<void> {
    const credential = this.credentials.get(credentialId);
    if (!credential) throw new DomainError(404, "CREDENTIAL_NOT_FOUND", "Credential was not found.");
    credential.revoked = true;
    await this.persist();
  }
}

export class DomainError extends Error {
  constructor(public readonly statusCode: number, public readonly code: string, message: string) {
    super(message);
  }
}
