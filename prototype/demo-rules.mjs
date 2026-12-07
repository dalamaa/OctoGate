// Browser-local exploration only. This is not the deployed contract policy engine.
export const CONDITION_TYPES = Object.freeze({
  day: { label: 'Day of week', unit: 'day', operators: ['is', 'is-not'] },
  hour: { label: 'Hour (UTC)', unit: 'hour', operators: ['at-least', 'below'] },
  btc: { label: 'BTC price (USD)', unit: 'usd', operators: ['at-least', 'above', 'below', 'crosses-below'] },
  eth: { label: 'ETH price (USD)', unit: 'usd', operators: ['at-least', 'below'] },
  available: { label: 'Available funds (USD)', unit: 'usd', operators: ['at-least', 'above', 'below'] },
  portfolio: { label: 'Total portfolio (USD)', unit: 'usd', operators: ['at-least', 'below'] },
  weeklyReturn: { label: 'Weekly portfolio return (%)', unit: 'percent', operators: ['above', 'below'] },
  capital: { label: 'Robot capital (USD)', unit: 'usd', source: 'robot', operators: ['at-least', 'above', 'below'] },
  capitalPercent: { label: 'Capital remaining (%)', unit: 'percent', source: 'robot', operators: ['at-least', 'above', 'below'] },
  lossFromStart: { label: 'Loss from starting capital (%)', unit: 'percent', source: 'robot', operators: ['at-least', 'above'] },
  consecutiveLosses: { label: 'Consecutive losses', unit: 'count', source: 'robot', operators: ['at-least', 'above'] },
  dailyLoss: { label: 'Daily loss (USD)', unit: 'usd', source: 'robot', operators: ['at-least', 'above'] },
  weeklyLoss: { label: 'Weekly loss (USD)', unit: 'usd', source: 'robot', operators: ['at-least', 'above'] },
  drawdown: { label: 'Robot drawdown (%)', unit: 'percent', source: 'robot', operators: ['at-least', 'above'] },
  spending: { label: 'Daily spending (USD)', unit: 'usd', source: 'robot', operators: ['at-least', 'above'] },
  weeklySpending: { label: 'Weekly spending (USD)', unit: 'usd', source: 'robot', operators: ['at-least', 'above'] },
  active: { label: 'Another robot is active', unit: 'robot', operators: ['is', 'is-not'] }
});

export function conditionResult(condition, inputs, robotId, previous = null) {
  const spec = CONDITION_TYPES[condition.type];
  if (!spec || !spec.operators.includes(condition.operator)) return { matched: false, unknown: true, reason: 'Unsupported condition' };
  const monitoredRobotId = condition.monitoredRobotId || robotId;
  const source = spec.source === 'robot'
    ? inputs.robotFacts?.[monitoredRobotId]?.[condition.type]
    : condition.type === 'active' ? inputs.active?.[condition.value] : inputs[condition.type];
  if (source === undefined || source === null || source === '') return { matched: false, unknown: true, reason: `${spec.label} is unavailable` };
  if (['btc', 'eth'].includes(condition.type) && (inputs.priceAgeMinutes > 5 || !Number.isFinite(inputs.priceAgeMinutes))) return { matched: false, unknown: true, reason: 'Market price is stale' };
  if (['weeklyReturn', 'drawdown', 'portfolio'].includes(condition.type) && inputs.valuationAgeMinutes > 5) return { matched: false, unknown: true, reason: 'Valuation is stale' };
  const value = spec.unit === 'robot' ? Boolean(source) : spec.unit === 'day' ? String(source) : Number(source);
  const threshold = spec.unit === 'robot' ? true : spec.unit === 'day' ? String(condition.value) : Number(condition.value);
  if ((spec.unit !== 'robot' && spec.unit !== 'day') && (!Number.isFinite(value) || !Number.isFinite(threshold))) return { matched: false, unknown: true, reason: `${spec.label} is invalid` };
  let matched = false;
  switch (condition.operator) {
    case 'is': matched = value === threshold; break;
    case 'is-not': matched = value !== threshold; break;
    case 'at-least': matched = value >= threshold; break;
    case 'above': matched = value > threshold; break;
    case 'below': matched = value < threshold; break;
    case 'crosses-below': {
      const prior = Number(previous?.[condition.type]);
      if (!Number.isFinite(prior)) return { matched: false, unknown: true, reason: 'A previous price is required to detect a crossing' };
      matched = prior >= threshold && value < threshold;
      break;
    }
  }
  return { matched, unknown: false, reason: '' };
}

export function evaluateRule(rule, inputs, robotId, previous = null) {
  if (!rule.enabled || !rule.targets.includes(robotId)) return { matched: false, unknown: false, reasons: [] };
  const results = rule.conditions.map(condition => conditionResult(condition, inputs, robotId, previous));
  if (!results.length) return { matched: false, unknown: true, reasons: ['Rule has no conditions'] };
  // Unknown input never satisfies an allow or action rule. For ONLY IF, it blocks entry.
  const unknown = results.some(result => result.unknown);
  const matched = rule.match === 'any' ? results.some(result => result.matched) : results.every(result => result.matched);
  return { matched: !unknown && matched, unknown, reasons: results.filter(result => result.unknown).map(result => result.reason) };
}

export function decide({ robotId, amountCents, asset, exit, robots, rules = [], inputs, previous = null, scenario = {}, now = new Date() }) {
  const robot = robots[robotId];
  if (!robot) return { allowed: false, reasons: ['Robot not found'], actions: [] };
  const reasons = [];
  if (robot.revoked) reasons.push('API access revoked');
  if (amountCents > (scenario.capital?.[robotId] === undefined ? robot.capitalCents : Math.round(Number(scenario.capital[robotId]) * 100))) reasons.push('Exceeds allocated capital');
  if (amountCents > robot.limitCents) reasons.push('Exceeds maximum trade size');
  if (robot.asset !== 'both' && asset !== robot.asset) reasons.push(`${asset} is not an allowed asset`);
  if (!exit && !robot.active) reasons.push('New trades are paused');
  if (!exit && robot.exitOnly) reasons.push('Only qualifying exits are allowed');
  const protection = robot.protections || {};
  const capital = scenario.capital?.[robotId] === undefined ? robot.capitalCents : Math.round(Number(scenario.capital[robotId]) * 100);
  const basis = Math.max(0, Number(robot.basisCents ?? robot.capitalCents));
  const outcomes = Array.isArray(robot.outcomes) ? robot.outcomes : [];
  const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const weekStart = dayStart - ((now.getUTCDay() + 6) % 7) * 86400000;
  const lossesToday = -outcomes.filter(item => Date.parse(item.time) >= dayStart && item.amountCents < 0).reduce((sum, item) => sum + item.amountCents, 0);
  const lossesWeek = -outcomes.filter(item => Date.parse(item.time) >= weekStart && item.amountCents < 0).reduce((sum, item) => sum + item.amountCents, 0);
  const ordered = outcomes.slice().reverse();
  const firstNonLoss = ordered.findIndex(item => item.amountCents >= 0);
  const streak = scenario.streak?.[robotId] ?? (firstNonLoss < 0 ? ordered.length : firstNonLoss);
  const floor = Math.max(Number(protection.minCapitalCents || 0), basis * Number(protection.minCapitalPercent || 0) / 100);
  const spendToday = Number(inputs.spending?.[robotId] || 0) * 100;
  const spendWeek = Number(inputs.weeklySpending?.[robotId] || 0) * 100;
  const scheduledDays = protection.days;
  const hour = Number(inputs.hour);
  const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(inputs.day);
  if (!exit) {
    if (floor > 0 && capital - amountCents < floor) reasons.push('Minimum capital protection');
    if (protection.maxLossFromStartPercent > 0 && basis > 0 && (basis - capital) / basis * 100 >= protection.maxLossFromStartPercent) reasons.push('Loss from starting capital limit');
    if (protection.maxConsecutiveLosses > 0 && streak >= protection.maxConsecutiveLosses) reasons.push('Consecutive losing trade limit');
    if (protection.maxDailyLossCents > 0 && lossesToday >= protection.maxDailyLossCents) reasons.push('Daily loss allowance reached');
    if (protection.maxWeeklyLossCents > 0 && lossesWeek >= protection.maxWeeklyLossCents) reasons.push('Weekly loss allowance reached');
    if (protection.maxDailySpendCents > 0 && spendToday + amountCents > protection.maxDailySpendCents) reasons.push('Daily spending allowance');
    if (protection.maxWeeklySpendCents > 0 && spendWeek + amountCents > protection.maxWeeklySpendCents) reasons.push('Weekly spending allowance');
    if (Array.isArray(scheduledDays) && scheduledDays.length && !scheduledDays.includes(dayIndex)) reasons.push('Outside permitted trading days');
    if (protection.startHour !== undefined && protection.endHour !== undefined) {
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) reasons.push('Trading hour is unavailable');
      else if (protection.startHour < protection.endHour ? hour < protection.startHour || hour >= protection.endHour : hour < protection.startHour && hour >= protection.endHour) reasons.push('Outside permitted trading hours');
    }
  }
  const actions = [];
  if (!exit) for (const rule of rules) {
    const result = evaluateRule(rule, inputs, robotId, previous);
    if (rule.effect === 'only-if' && rule.enabled && rule.targets.includes(robotId) && !result.matched) reasons.push(`${rule.name}: ${result.unknown ? result.reasons.join('; ') : 'condition not met'}`);
    if (!result.matched) continue;
    if (rule.effect === 'deny') reasons.push(rule.name);
    if (rule.effect === 'request-close' && !robot.revoked) actions.push(`${rule.name}: closure request only; executor and financial checks still required; no fill or position closure confirmed`);
  }
  return { allowed: reasons.length === 0, reasons, actions };
}

export function presets(robotIds) {
  const has = id => robotIds.includes(id);
  const targets = (...ids) => ids.filter(has);
  return [
    { id: 'monday', name: 'Calendar control', targets: targets('atlas'), effect: 'deny', match: 'all', conditions: [{ type: 'day', operator: 'is', value: 'Monday' }] },
    { id: 'reserve', name: 'Capital protection', targets: robotIds.filter(id => id !== 'orion'), effect: 'deny', match: 'all', conditions: [{ type: 'available', operator: 'below', value: 2000 }] },
    { id: 'performance', name: 'Performance-based coordination', targets: targets('atlas', 'nova'), effect: 'deny', match: 'all', conditions: [{ type: 'weeklyReturn', operator: 'above', value: 20 }] },
    { id: 'market', name: 'Market-based permission', targets: targets('nova'), effect: 'only-if', match: 'all', conditions: [{ type: 'btc', operator: 'above', value: 80000 }] },
    { id: 'close', name: 'Market-triggered action', targets: targets('atlas'), effect: 'request-close', match: 'all', conditions: [{ type: 'btc', operator: 'crosses-below', value: 80000 }] },
    { id: 'combined', name: 'Combined conditions', targets: targets('nova'), effect: 'only-if', match: 'all', conditions: [{ type: 'active', operator: 'is-not', value: 'atlas' }, { type: 'day', operator: 'is-not', value: 'Monday' }, { type: 'available', operator: 'above', value: 2000 }] }
  ].filter(rule => rule.targets.length).map(rule => ({ ...rule, enabled: true }));
}
