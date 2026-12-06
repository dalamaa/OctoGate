// Simulated, owner-configured automation. Never used to authorize live vault calls.
export type SandboxCondition = {
  type: "day" | "hour" | "btc" | "eth" | "available" | "portfolio" | "weeklyReturn" | "active";
  operator: "is" | "is-not" | "at-least" | "above" | "below" | "crosses-below";
  value: string | number;
};
export type SandboxRule = {
  id: string;
  name: string;
  targets: string[]; // An empty list means all current and future sandbox robots.
  effect: "deny" | "only-if" | "request-close" | "notify";
  match: "all" | "any";
  enabled: boolean;
  conditions: SandboxCondition[];
};
export type SandboxScenario = {
  day?: string;
  hourUtc?: number;
  btcUsd?: number;
  ethUsd?: number;
  previousBtcUsd?: number;
  previousEthUsd?: number;
  weeklyReturnPercent?: number;
  observedAt?: string;
};
export type AutomationDecision = { rejection?: string; actions: string[]; reasons: string[] };

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const operators: Record<SandboxCondition["type"], SandboxCondition["operator"][]> = {
  day: ["is", "is-not"], hour: ["at-least", "above", "below"],
  btc: ["at-least", "above", "below", "crosses-below"],
  eth: ["at-least", "above", "below", "crosses-below"],
  available: ["at-least", "above", "below"], portfolio: ["at-least", "above", "below"],
  weeklyReturn: ["at-least", "above", "below"], active: ["is", "is-not"],
};

export function validateRule(rule: SandboxRule, robotIds: string[]): string | undefined {
  if (!rule || typeof rule !== "object" || !/^[a-zA-Z0-9_-]{1,64}$/.test(rule.id ?? "")) return "Rule ID must contain 1–64 letters, numbers, hyphens or underscores.";
  if (typeof rule.name !== "string" || !rule.name.trim() || rule.name.length > 100) return "Give the rule a name of 1–100 characters.";
  if (!Array.isArray(rule.targets) || rule.targets.some(id => !robotIds.includes(id)) || new Set(rule.targets).size !== rule.targets.length) return "Choose existing, distinct target robots or all robots.";
  if (!["deny", "only-if", "request-close", "notify"].includes(rule.effect) || !["all", "any"].includes(rule.match) || typeof rule.enabled !== "boolean") return "Choose a supported rule outcome and AND/OR match.";
  if (!Array.isArray(rule.conditions) || rule.conditions.length < 1 || rule.conditions.length > 6) return "Add 1–6 conditions.";
  for (const condition of rule.conditions) {
    if (!condition || !operators[condition.type]?.includes(condition.operator)) return "A condition or comparison is unsupported.";
    if (condition.type === "day" && !dayNames.includes(String(condition.value))) return "Choose a valid UTC day.";
    if (condition.type === "active" && (!robotIds.includes(String(condition.value)) || rule.targets.length === 0 || rule.targets.includes(String(condition.value)))) return "An active-state source cannot be one of its own targets.";
    if (!["day", "active"].includes(condition.type) && (typeof condition.value !== "number" || !Number.isFinite(condition.value) || condition.value < 0)) return "Numeric thresholds must be finite and non-negative.";
    if (condition.type === "hour" && Number(condition.value) > 23) return "UTC hour must be between 0 and 23.";
    if (condition.operator === "crosses-below" && !["btc", "eth"].includes(condition.type)) return "Crossing requires a market price.";
  }
  return undefined;
}

function conditionState(condition: SandboxCondition, scenario: SandboxScenario, now: Date, available: number, portfolio: number, active: Record<string, boolean>): "yes" | "no" | "unknown" {
  let actual: number | string | boolean | undefined;
  const stale = !scenario.observedAt || !Number.isFinite(Date.parse(scenario.observedAt)) || now.getTime() - Date.parse(scenario.observedAt) > 5 * 60_000 || Date.parse(scenario.observedAt) > now.getTime() + 30_000;
  switch (condition.type) {
    case "day": actual = scenario.day ?? dayNames[now.getUTCDay()]; break;
    case "hour": actual = scenario.hourUtc ?? now.getUTCHours(); break;
    case "btc": actual = stale ? undefined : scenario.btcUsd; break;
    case "eth": actual = stale ? undefined : scenario.ethUsd; break;
    case "available": actual = available; break;
    case "portfolio": actual = portfolio; break;
    case "weeklyReturn": actual = stale ? undefined : scenario.weeklyReturnPercent; break;
    case "active": actual = active[String(condition.value)]; break;
  }
  if (actual === undefined || actual === null || (typeof actual === "number" && !Number.isFinite(actual))) return "unknown";
  const value = condition.value;
  let yes = false;
  switch (condition.operator) {
    case "is": yes = condition.type === "active" ? actual === true : actual === value; break;
    case "is-not": yes = condition.type === "active" ? actual === false : actual !== value; break;
    case "at-least": yes = Number(actual) >= Number(value); break;
    case "above": yes = Number(actual) > Number(value); break;
    case "below": yes = Number(actual) < Number(value); break;
    case "crosses-below": {
      const previous = condition.type === "btc" ? scenario.previousBtcUsd : scenario.previousEthUsd;
      if (previous === undefined || stale) return "unknown";
      yes = previous >= Number(value) && Number(actual) < Number(value);
    }
  }
  return yes ? "yes" : "no";
}

export function evaluateAutomation(rules: SandboxRule[], robotId: string, scenario: SandboxScenario, now: Date, available: number, portfolio: number, active: Record<string, boolean>, includeActions = true): AutomationDecision {
  const reasons: string[] = [];
  const actions: string[] = [];
  for (const rule of rules) {
    if (!rule.enabled || (rule.targets.length && !rule.targets.includes(robotId))) continue;
    const states = rule.conditions.map(condition => conditionState(condition, scenario, now, available, portfolio, active));
    // Unknown conditions never satisfy actions or permission grants. ONLY IF fails closed.
    const unknown = states.includes("unknown");
    const matched = !unknown && (rule.match === "all" ? states.every(state => state === "yes") : states.some(state => state === "yes"));
    if (rule.effect === "only-if" && !matched) reasons.push(`${rule.name}: ${unknown ? "required scenario data is stale or unavailable" : "condition not met"}`);
    if (matched && rule.effect === "deny") reasons.push(`${rule.name}: restricted by owner rule`);
    if (includeActions && matched && rule.effect === "request-close") actions.push(`${rule.name}: closure request only; no position was closed`);
    if (includeActions && matched && rule.effect === "notify") actions.push(`${rule.name}: owner notification requested; no external delivery`);
  }
  return { rejection: reasons[0], reasons, actions };
}
