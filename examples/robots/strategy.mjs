const DEFAULT_MARKET_DATA_URL = "https://api.binance.com/api/v3/klines";

function parsePrices(payload) {
  const values = Array.isArray(payload)
    ? payload.map(item => typeof item === "number" || typeof item === "string" ? item : Array.isArray(item) ? item[4] : item?.close ?? item?.price)
    : payload?.prices ?? (payload?.price === undefined ? [] : [payload.price]);
  const prices = values.map(Number).filter(value => Number.isFinite(value) && value > 0);
  if (prices.length < 2) throw new Error("Market data must contain at least two positive prices.");
  return prices;
}

export function movingAverage(prices, window = Math.min(10, prices.length)) {
  const values = prices.slice(-window);
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function loadMarketSeries() {
  if (process.env.ROBOT_MARKET_SERIES_JSON) {
    try {
      return parsePrices(JSON.parse(process.env.ROBOT_MARKET_SERIES_JSON));
    } catch (error) {
      throw new Error(`ROBOT_MARKET_SERIES_JSON is invalid: ${error instanceof Error ? error.message : error}`);
    }
  }

  const url = new URL(process.env.ROBOT_MARKET_DATA_URL ?? DEFAULT_MARKET_DATA_URL);
  if (!url.searchParams.has("symbol")) url.searchParams.set("symbol", process.env.ROBOT_MARKET_SYMBOL ?? "ETHUSDT");
  if (!url.searchParams.has("interval")) url.searchParams.set("interval", process.env.ROBOT_MARKET_INTERVAL ?? "1m");
  if (!url.searchParams.has("limit")) url.searchParams.set("limit", process.env.ROBOT_MARKET_WINDOW ?? "20");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Free market data request failed (${response.status}).`);
  return parsePrices(await response.json());
}

function signalResult(signal, prices, reason, extra = {}) {
  const latestPrice = prices.at(-1);
  return {
    signal,
    latestPrice,
    movingAverage: movingAverage(prices),
    reason,
    ...extra,
  };
}

export function evaluateMomentum(prices, thresholdBps = Number(process.env.ROBOT_MOMENTUM_THRESHOLD_BPS ?? 25)) {
  const threshold = thresholdBps / 10_000;
  const latest = prices.at(-1);
  const previous = prices.at(-2);
  const average = movingAverage(prices);
  if (latest > previous * (1 + threshold) && latest > average * (1 + threshold)) {
    return signalResult("buy", prices, "latest price cleared the short momentum threshold and moving average", { previousPrice: previous });
  }
  return signalResult("hold", prices, "momentum threshold was not met", { previousPrice: previous });
}

export function evaluateMeanReversion(prices, thresholdBps = Number(process.env.ROBOT_MEAN_REVERSION_THRESHOLD_BPS ?? 75)) {
  const threshold = thresholdBps / 10_000;
  const latest = prices.at(-1);
  const average = movingAverage(prices);
  if (latest < average * (1 - threshold)) {
    return signalResult("buy", prices, "latest price is below the moving-average reversion band", { deviationBps: Math.round(((latest / average) - 1) * 10_000) });
  }
  if (latest > average * (1 + threshold)) {
    return signalResult("sell", prices, "latest price is above the moving-average reversion band", { deviationBps: Math.round(((latest / average) - 1) * 10_000), exitOrder: true });
  }
  return signalResult("hold", prices, "price remains inside the reversion band", { deviationBps: Math.round(((latest / average) - 1) * 10_000) });
}

export function evaluatePeriodicBuy(prices, now = Date.now(), intervalMs = Number(process.env.ROBOT_PERIOD_MS ?? 3_600_000)) {
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) throw new Error("ROBOT_PERIOD_MS must be a positive number.");
  const lastRun = process.env.ROBOT_LAST_RUN_AT ? Date.parse(process.env.ROBOT_LAST_RUN_AT) : 0;
  if (!Number.isFinite(lastRun)) throw new Error("ROBOT_LAST_RUN_AT must be an ISO timestamp.");
  const due = now - lastRun >= intervalMs;
  return signalResult(due ? "buy" : "hold", prices, due ? "periodic interval is due" : "periodic interval has not elapsed", { lastRunAt: lastRun ? new Date(lastRun).toISOString() : null, intervalMs });
}
