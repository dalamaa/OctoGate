import { runRobot } from "./client.mjs";
import { evaluateMeanReversion, loadMarketSeries } from "./strategy.mjs";
import { orderForSignal } from "./order.mjs";

const prices = await loadMarketSeries();
const decision = evaluateMeanReversion(prices);
if (decision.signal === "hold") {
  console.log(JSON.stringify({ name: "Nova", strategy: "mean-reversion", decision, mode: "signal-only", simulated: false, broadcasted: false }, null, 2));
} else {
  await runRobot({ name: "Nova", strategy: "mean-reversion", decision, order: orderForSignal(decision.signal, decision), idempotencyKey: process.env.ROBOT_IDEMPOTENCY_KEY ?? `nova-mean-reversion-${Date.now()}` });
}
