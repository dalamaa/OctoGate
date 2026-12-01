import { runRobot } from "./client.mjs";
import { evaluatePeriodicBuy, loadMarketSeries } from "./strategy.mjs";
import { orderForSignal } from "./order.mjs";

const prices = await loadMarketSeries();
const decision = evaluatePeriodicBuy(prices);
if (decision.signal === "hold") {
  console.log(JSON.stringify({ name: "Orion", strategy: "periodic-buy", decision, mode: "signal-only", simulated: false, broadcasted: false }, null, 2));
} else {
  await runRobot({ name: "Orion", strategy: "periodic-buy", decision, order: orderForSignal(decision.signal), idempotencyKey: process.env.ROBOT_IDEMPOTENCY_KEY ?? `orion-periodic-buy-${Date.now()}` });
}
