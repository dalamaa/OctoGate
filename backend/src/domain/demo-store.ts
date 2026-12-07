import { join } from "node:path";
import { openStateStore, type AsyncStateStore } from "../persistence/state-store.js";
import { evaluateAutomation, validateRule, type RobotAutomationObservations, type SandboxRule, type SandboxScenario } from "./sandbox-automation.js";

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
  minCapitalPercent?: number;
  maxLossFromStartPercent?: number;
  maxDrawdownPercent?: number;
  maxWeeklyLossUsd?: number;
  maxConsecutiveLosses?: number;
  maxDailySpendUsd?: number;
  maxWeeklySpendUsd?: number;
  maxDailyTrades?: number;
  maxWeeklyTrades?: number;
  tradingDays?: number[];
  startHourUtc?: number;
  endHourUtc?: number;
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
  automationReasons?: string[];
  actionRequests?: string[];
};

type SimulatedOutcome = { robotId: string; amountUsd: number; recordedAt: string };

export type SandboxActivity = {
  id: string;
  type: "deposit" | "allocation" | "withdrawal" | "order" | "automation";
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
  automationRules?: SandboxRule[];
  automationScenario?: SandboxScenario;
  simulatedOutcomes?: SimulatedOutcome[];
  capitalBasisUsd?: Array<[string, number]>;
  peakEquityUsd?: Array<[string, number]>;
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
  private automationRules: SandboxRule[];
  private automationScenario: SandboxScenario;
  private simulatedOutcomes: SimulatedOutcome[];
  private capitalBasisUsd: Map<string, number>;
  private peakEquityUsd: Map<string, number>;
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
    this.automationRules = state.automationRules ?? [];
    this.automationScenario = state.automationScenario ?? {};
    this.simulatedOutcomes = state.simulatedOutcomes ?? [];
    this.capitalBasisUsd = new Map(state.capitalBasisUsd ?? state.robots.map(robot => [robot.id, robot.equityUsd - robot.pnlUsd]));
    this.peakEquityUsd = new Map(state.peakEquityUsd ?? state.robots.map(robot => [robot.id, robot.equityUsd]));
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
      automationRules: this.automationRules, automationScenario: this.automationScenario,
      simulatedOutcomes: this.simulatedOutcomes, capitalBasisUsd: [...this.capitalBasisUsd], peakEquityUsd: [...this.peakEquityUsd],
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

  getAutomation(): { rules: SandboxRule[]; scenario: SandboxScenario } {
    return { rules: structuredClone(this.automationRules), scenario: { ...this.automationScenario } };
  }

  private automationRobotObservations(now: Date): RobotAutomationObservations {
    const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const weekStart = dayStart - ((now.getUTCDay() + 6) % 7) * 86_400_000;
    const robots = [...this.robots.values()];
    const spend = (robotId: string, start: number) => [...this.orders.values()]
      .filter(order => order.robotId === robotId && order.status === "confirmed" && !order.exitOrder && Date.parse(order.receivedAt) >= start)
      .reduce((sum, order) => sum + (order.quoteAmount ?? order.quantity ?? 0), 0);
    return Object.fromEntries(robots.map(robot => {
      const outcomes = this.simulatedOutcomes.filter(item => item.robotId === robot.id);
      const lossesSince = (start: number) => -outcomes.filter(item => Date.parse(item.recordedAt) >= start && item.amountUsd < 0).reduce((sum, item) => sum + item.amountUsd, 0);
      const recent = outcomes.slice().reverse();
      const firstNonLoss = recent.findIndex(item => item.amountUsd >= 0);
      const basis = this.capitalBasisUsd.get(robot.id) ?? robot.equityUsd;
      const peak = this.peakEquityUsd.get(robot.id) ?? robot.equityUsd;
      return [robot.id, {
        capital: robot.availableUsd,
        capitalPercent: basis > 0 ? robot.availableUsd / basis * 100 : 0,
        lossFromStart: basis > 0 ? Math.max(0, (basis - robot.equityUsd) / basis * 100) : 0,
        consecutiveLosses: firstNonLoss < 0 ? recent.length : firstNonLoss,
        dailyLoss: lossesSince(dayStart),
        weeklyLoss: lossesSince(weekStart),
        dailySpending: spend(robot.id, dayStart),
        weeklySpending: spend(robot.id, weekStart),
        drawdown: peak > 0 ? Math.max(0, (peak - robot.equityUsd) / peak * 100) : 0,
      }];
    }));
  }

  async upsertAutomationRule(input: SandboxRule): Promise<SandboxRule> {
    const error = validateRule(input, [...this.robots.keys()]);
    if (error) throw new DomainError(422, "AUTOMATION_RULE_INVALID", error);
    const next: SandboxRule = { id: input.id, name: input.name.trim(), targets: [...input.targets], effect: input.effect, match: input.match, enabled: input.enabled, conditions: input.conditions.map(condition => ({ type: condition.type, operator: condition.operator, value: condition.value, ...(condition.robotId ? { robotId: condition.robotId } : {}) })) };
    this.automationRules = [...this.automationRules.filter(rule => rule.id !== next.id), next];
    await this.persist();
    return next;
  }

  async deleteAutomationRule(ruleId: string): Promise<void> {
    if (!this.automationRules.some(rule => rule.id === ruleId)) throw new DomainError(404, "AUTOMATION_RULE_NOT_FOUND", "Rule not found.");
    this.automationRules = this.automationRules.filter(rule => rule.id !== ruleId);
    await this.persist();
  }

  async setAutomationScenario(input: SandboxScenario): Promise<SandboxScenario> {
    if (!input || typeof input !== "object") throw new DomainError(422, "SCENARIO_INVALID", "Scenario must be an object.");
    if (input.day !== undefined && !["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].includes(input.day)) throw new DomainError(422, "SCENARIO_INVALID", "Choose a valid day.");
    const numeric = ["hourUtc", "btcUsd", "ethUsd", "previousBtcUsd", "previousEthUsd", "weeklyReturnPercent"] as const;
    for (const field of numeric) if (input[field] !== undefined && (!Number.isFinite(input[field]) || (field !== "weeklyReturnPercent" && input[field]! < 0))) throw new DomainError(422, "SCENARIO_INVALID", `${field} must be a finite number.`);
    if (input.hourUtc !== undefined && (!Number.isInteger(input.hourUtc) || input.hourUtc > 23)) throw new DomainError(422, "SCENARIO_INVALID", "UTC hour must be 0–23.");
    this.automationScenario = {
      ...(input.day === undefined ? {} : { day: input.day }),
      ...(input.hourUtc === undefined ? {} : { hourUtc: input.hourUtc }),
      ...(input.btcUsd === undefined ? {} : { btcUsd: input.btcUsd }),
      ...(input.ethUsd === undefined ? {} : { ethUsd: input.ethUsd }),
      ...(input.weeklyReturnPercent === undefined ? {} : { weeklyReturnPercent: input.weeklyReturnPercent }),
      previousBtcUsd: input.previousBtcUsd ?? this.automationScenario.btcUsd,
      previousEthUsd: input.previousEthUsd ?? this.automationScenario.ethUsd,
      observedAt: new Date().toISOString(),
    };
    const now = new Date();
    const robots = [...this.robots.values()];
    for (const robot of robots) {
      const result = evaluateAutomation(this.automationRules, robot.id, this.automationScenario, now, this.sandboxReserveUsd, this.sandboxReserveUsd + robots.reduce((sum, candidate) => sum + candidate.equityUsd, 0), Object.fromEntries(robots.map(candidate => [candidate.id, candidate.active])), true, this.automationRobotObservations(now));
      for (const detail of result.actions) this.recordActivity({ type: "automation", robotId: robot.id, amountUsd: 0, status: "confirmed", detail: `${robot.name}: ${detail}. Simulated request only.` });
    }
    await this.persist();
    return { ...this.automationScenario };
  }

  async recordSimulatedOutcome(robotId: string, amountUsd: number): Promise<RobotAccount> {
    const robot = this.getRobot(robotId);
    if (!Number.isFinite(amountUsd) || amountUsd === 0 || Math.abs(amountUsd) > 1_000_000) throw new DomainError(422, "OUTCOME_INVALID", "Enter a non-zero simulated realized result within $1,000,000.");
    if (robot.equityUsd + amountUsd < 0) throw new DomainError(422, "OUTCOME_EXCEEDS_CAPITAL", "A simulated loss cannot exceed this robot's capital.");
    robot.equityUsd = Number((robot.equityUsd + amountUsd).toFixed(8));
    robot.availableUsd = Number((robot.availableUsd + amountUsd).toFixed(8));
    robot.pnlUsd = Number((robot.pnlUsd + amountUsd).toFixed(8));
    const basis = this.capitalBasisUsd.get(robotId) ?? 0;
    robot.pnlPercent = basis > 0 ? Number((robot.pnlUsd / basis * 100).toFixed(2)) : 0;
    this.peakEquityUsd.set(robotId, Math.max(this.peakEquityUsd.get(robotId) ?? 0, robot.equityUsd));
    this.simulatedOutcomes.push({ robotId, amountUsd, recordedAt: new Date().toISOString() });
    this.recordActivity({ type: "order", robotId, amountUsd: Math.abs(amountUsd), status: "confirmed", detail: `Owner entered a simulated realized ${amountUsd < 0 ? "loss" : "gain"} for ${robot.name}; no trade fill was verified.` });
    this.recordSnapshot("simulated realized result");
    await this.persist();
    return { ...robot, controls: { ...robot.controls } };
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
    this.capitalBasisUsd.set(id, initialCapital);
    this.peakEquityUsd.set(id, initialCapital);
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
      this.capitalBasisUsd.set(robot!.id, (this.capitalBasisUsd.get(robot!.id) ?? 0) + amount);
      this.peakEquityUsd.set(robot!.id, (this.peakEquityUsd.get(robot!.id) ?? 0) + amount);
      this.recordActivity({ type: "allocation", robotId: robot!.id, amountUsd: amount, status: "confirmed", detail: `Allocated virtual capital to ${robot!.name}.` });
    } else {
      if (amount > robot!.availableUsd) throw new DomainError(422, "SANDBOX_BALANCE_INSUFFICIENT", `The selected robot has only ${robot!.availableUsd.toFixed(2)} virtual USD available.`);
      robot!.availableUsd -= amount;
      robot!.equityUsd -= amount;
      this.capitalBasisUsd.set(robot!.id, Math.max(0, (this.capitalBasisUsd.get(robot!.id) ?? 0) - amount));
      this.peakEquityUsd.set(robot!.id, Math.max(robot!.equityUsd, (this.peakEquityUsd.get(robot!.id) ?? 0) - amount));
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
    const nextControls = structuredClone(robot.controls);
    const maxTradeUsd = finiteNonNegative(input.maxTradeUsd, "maxTradeUsd");
    const maxDailyLossUsd = finiteNonNegative(input.maxDailyLossUsd, "maxDailyLossUsd");
    const reserveFloorUsd = finiteNonNegative(input.reserveFloorUsd, "reserveFloorUsd");
    const allowedAssets = normalizeAssets(input.allowedAssets);
    const numericFields = ["minCapitalPercent", "maxLossFromStartPercent", "maxDrawdownPercent", "maxWeeklyLossUsd", "maxConsecutiveLosses", "maxDailySpendUsd", "maxWeeklySpendUsd", "maxDailyTrades", "maxWeeklyTrades"] as const;
    for (const field of numericFields) {
      const value = finiteNonNegative(input[field], field);
      if (value === undefined) continue;
      if (field.includes("Percent") && value > 100) throw new DomainError(422, "CONTROL_VALUE_INVALID", `${field} cannot exceed 100%.`);
      if ((field === "maxConsecutiveLosses" || field === "maxDailyTrades" || field === "maxWeeklyTrades") && !Number.isInteger(value)) throw new DomainError(422, "CONTROL_VALUE_INVALID", `${field} must be a whole number.`);
      nextControls[field] = value;
    }
    if (input.tradingDays !== undefined) {
      if (!Array.isArray(input.tradingDays) || input.tradingDays.some(day => !Number.isInteger(day) || day < 0 || day > 6)) throw new DomainError(422, "CONTROL_VALUE_INVALID", "Trading days must be UTC weekdays 0–6.");
      nextControls.tradingDays = [...new Set(input.tradingDays)];
    }
    for (const field of ["startHourUtc", "endHourUtc"] as const) {
      const value = input[field];
      if (value === null) { delete nextControls[field]; continue; }
      if (value !== undefined && (!Number.isInteger(value) || value < 0 || value > 23)) throw new DomainError(422, "CONTROL_VALUE_INVALID", `${field} must be a UTC hour 0–23.`);
      if (value !== undefined) nextControls[field] = value;
    }
    if ((nextControls.startHourUtc === undefined) !== (nextControls.endHourUtc === undefined)) throw new DomainError(422, "CONTROL_VALUE_INVALID", "Set both start and end UTC hours, or leave both blank.");
    if (nextControls.startHourUtc !== undefined && nextControls.startHourUtc === nextControls.endHourUtc) throw new DomainError(422, "CONTROL_VALUE_INVALID", "Start and end hours must differ; use blank hours for no schedule.");
    if (maxTradeUsd !== undefined) nextControls.maxTradeUsd = maxTradeUsd;
    if (maxDailyLossUsd !== undefined) nextControls.maxDailyLossUsd = maxDailyLossUsd;
    if (reserveFloorUsd !== undefined) nextControls.reserveFloorUsd = reserveFloorUsd;
    if (allowedAssets !== undefined) nextControls.allowedAssets = allowedAssets;
    if (input.allowedVenues !== undefined) {
      if (!Array.isArray(input.allowedVenues) || input.allowedVenues.some((venue) => typeof venue !== "string" || venue.length === 0)) {
        throw new DomainError(422, "CONTROL_VENUE_INVALID", "allowedVenues must contain non-empty venue names.");
      }
      nextControls.allowedVenues = [...new Set(input.allowedVenues)];
    }
    if (input.exitOnly !== undefined) {
      if (typeof input.exitOnly !== "boolean") throw new DomainError(422, "CONTROL_VALUE_INVALID", "exitOnly must be a boolean.");
      nextControls.exitOnly = input.exitOnly;
    }
    robot.controls = nextControls;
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
    const nowDate = new Date();
    const today = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
    const weekStart = today - ((nowDate.getUTCDay() + 6) % 7) * 86_400_000;
    const outcomes = this.simulatedOutcomes.filter(item => item.robotId === robot.id);
    const dailyLoss = -outcomes.filter(item => Date.parse(item.recordedAt) >= today && item.amountUsd < 0).reduce((sum, item) => sum + item.amountUsd, 0);
    const weeklyLoss = -outcomes.filter(item => Date.parse(item.recordedAt) >= weekStart && item.amountUsd < 0).reduce((sum, item) => sum + item.amountUsd, 0);
    const recentOutcomes = outcomes.slice().reverse();
    const consecutiveLosses = recentOutcomes.findIndex(item => item.amountUsd >= 0);
    const lossStreak = consecutiveLosses === -1 ? recentOutcomes.length : consecutiveLosses;
    const acceptedEntries = [...this.orders.values()].filter(order => order.robotId === robot.id && order.status === "confirmed" && !order.exitOrder);
    const dailyEntries = acceptedEntries.filter(order => Date.parse(order.receivedAt) >= today);
    const weeklyEntries = acceptedEntries.filter(order => Date.parse(order.receivedAt) >= weekStart);
    const spend = (orders: DemoOrder[]) => orders.reduce((sum, order) => sum + (order.quoteAmount ?? order.quantity ?? 0), 0);
    const basis = this.capitalBasisUsd.get(robot.id) ?? robot.equityUsd;
    const peak = this.peakEquityUsd.get(robot.id) ?? robot.equityUsd;
    const minCapital = Math.max(robot.controls.reserveFloorUsd, basis * (robot.controls.minCapitalPercent ?? 0) / 100);
    const robotFloorHit = robot.availableUsd - amount < minCapital;
    const lossFromStartHit = (robot.controls.maxLossFromStartPercent ?? 0) > 0 && basis > 0 && (basis - robot.equityUsd) / basis * 100 >= robot.controls.maxLossFromStartPercent!;
    const drawdownHit = (robot.controls.maxDrawdownPercent ?? 0) > 0 && peak > 0 && (peak - robot.equityUsd) / peak * 100 >= robot.controls.maxDrawdownPercent!;
    const dailyLossLimitHit = robot.controls.maxDailyLossUsd > 0 && dailyLoss >= robot.controls.maxDailyLossUsd;
    const weeklyLossHit = (robot.controls.maxWeeklyLossUsd ?? 0) > 0 && weeklyLoss >= robot.controls.maxWeeklyLossUsd!;
    const lossStreakHit = (robot.controls.maxConsecutiveLosses ?? 0) > 0 && lossStreak >= robot.controls.maxConsecutiveLosses!;
    const dailySpendHit = (robot.controls.maxDailySpendUsd ?? 0) > 0 && spend(dailyEntries) + amount > robot.controls.maxDailySpendUsd!;
    const weeklySpendHit = (robot.controls.maxWeeklySpendUsd ?? 0) > 0 && spend(weeklyEntries) + amount > robot.controls.maxWeeklySpendUsd!;
    const dailyFrequencyHit = (robot.controls.maxDailyTrades ?? 0) > 0 && dailyEntries.length >= robot.controls.maxDailyTrades!;
    const weeklyFrequencyHit = (robot.controls.maxWeeklyTrades ?? 0) > 0 && weeklyEntries.length >= robot.controls.maxWeeklyTrades!;
    const dayBlocked = robot.controls.tradingDays !== undefined && !robot.controls.tradingDays.includes(nowDate.getUTCDay());
    const hourBlocked = robot.controls.startHourUtc !== undefined && robot.controls.endHourUtc !== undefined && (robot.controls.startHourUtc <= robot.controls.endHourUtc
      ? nowDate.getUTCHours() < robot.controls.startHourUtc || nowDate.getUTCHours() >= robot.controls.endHourUtc
      : nowDate.getUTCHours() < robot.controls.startHourUtc && nowDate.getUTCHours() >= robot.controls.endHourUtc);
    const automation = evaluateAutomation(this.automationRules, robot.id, this.automationScenario, nowDate, this.sandboxReserveUsd, this.sandboxReserveUsd + allRobots.reduce((sum, candidate) => sum + candidate.equityUsd, 0), Object.fromEntries(allRobots.map(candidate => [candidate.id, candidate.active])), false, this.automationRobotObservations(nowDate));
    const conflict = this.crossRobotControls.some((rule) => rule.enabled && rule.targetRobotId === robot.id && this.robots.get(rule.sourceRobotId)?.active === true);
    const rejected = (robot.status !== "active" && !exitOrder) || (robot.controls.exitOnly && !exitOrder)
      || (dailyLossLimitHit && !exitOrder) || (weeklyLossHit && !exitOrder) || (lossStreakHit && !exitOrder)
      || (lossFromStartHit && !exitOrder) || (drawdownHit && !exitOrder)
      || (dailySpendHit && !exitOrder) || (weeklySpendHit && !exitOrder) || (dailyFrequencyHit && !exitOrder) || (weeklyFrequencyHit && !exitOrder)
      || (dayBlocked && !exitOrder) || (hourBlocked && !exitOrder) || Boolean(automation.rejection && !exitOrder)
      || (exceedsRobotLimit && !exitOrder) || (exceedsPortfolioLimit && !exitOrder)
      || (robotFloorHit && !exitOrder) || (violatesPortfolioReserve && !exitOrder)
      || assetDisallowed || venueDisallowed || (conflict && !exitOrder);
    const rejectionCode = robot.status !== "active" && !exitOrder ? "ROBOT_PAUSED"
      : robot.controls.exitOnly && !exitOrder ? "EXIT_ONLY"
        : dailyLossLimitHit && !exitOrder ? "MAX_DAILY_LOSS"
          : weeklyLossHit && !exitOrder ? "MAX_WEEKLY_LOSS"
            : lossStreakHit && !exitOrder ? "MAX_CONSECUTIVE_LOSSES"
              : lossFromStartHit && !exitOrder ? "MAX_LOSS_FROM_START"
                : drawdownHit && !exitOrder ? "MAX_DRAWDOWN"
                  : dailySpendHit && !exitOrder ? "MAX_DAILY_SPEND"
                    : weeklySpendHit && !exitOrder ? "MAX_WEEKLY_SPEND"
                      : dailyFrequencyHit && !exitOrder ? "MAX_DAILY_TRADES"
                        : weeklyFrequencyHit && !exitOrder ? "MAX_WEEKLY_TRADES"
                          : dayBlocked && !exitOrder ? "TRADING_DAY_RESTRICTED"
                            : hourBlocked && !exitOrder ? "TRADING_HOURS_RESTRICTED"
                              : automation.rejection && !exitOrder ? "AUTOMATION_RULE_RESTRICTED"
          : exceedsRobotLimit && !exitOrder ? "MAX_ROBOT_TRADE_AMOUNT"
            : exceedsPortfolioLimit && !exitOrder ? "MAX_PORTFOLIO_TRADE_AMOUNT"
              : robotFloorHit && !exitOrder ? "ROBOT_RESERVE_FLOOR"
                : violatesPortfolioReserve && !exitOrder ? "PORTFOLIO_RESERVE_FLOOR"
                  : assetDisallowed ? "ASSET_NOT_ALLOWED"
                    : venueDisallowed ? "VENUE_NOT_ALLOWED"
                      : conflict && !exitOrder ? "CROSS_ROBOT_CONFLICT" : undefined;
    const now = new Date().toISOString();
    const order: DemoOrder = {
      ...input, id: `og_demo_${++this.sequence}`, robotId: robot.id,
      status: rejected ? "rejected" : "confirmed", simulated: true, broadcast: false,
      policyDecision: rejected ? "denied" : "allowed", rejectionCode,
      automationReasons: automation.reasons, actionRequests: automation.actions,
      receivedAt: now, updatedAt: now, provider: "demo",
    };
    this.orders.set(order.id, order);
    this.idempotency.set(`${robot.id}:${idempotencyKey}`, order.id);
    // An accepted simulated request is not a verified fill or realized P&L event.
    // Do not invent a balance change from the buy/sell side.
    this.recordActivity({ type: "order", robotId: robot.id, amountUsd: amount, status: order.status, detail: `${order.status === "confirmed" ? `${robot.name} simulated ${order.side} request allowed; no fill or balance change.` : `${robot.name} simulated request rejected${order.rejectionCode ? `: ${order.rejectionCode}.` : "."}`}${automation.reasons.length ? ` ${automation.reasons.join('; ')}.` : ''}${automation.actions.length ? ` ${automation.actions.join('; ')}.` : ''}` });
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
