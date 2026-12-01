import { runRobot } from "./client.mjs";
import { evaluateMomentum, loadMarketSeries } from "./strategy.mjs";
import { orderForSignal } from "./order.mjs";

const prices = await loadMarketSeries();
const decision = evaluateMomentum(prices);
if (decision.signal === "hold") {
  console.log(JSON.stringify({ name: "Atlas", strategy: "momentum", decision, mode: "signal-only", simulated: false, broadcasted: false }, null, 2));
} else {
  await runRobot({ name: "Atlas", strategy: "momentum", decision, order: orderForSignal(decision.signal), idempotencyKey: process.env.ROBOT_IDEMPOTENCY_KEY ?? `atlas-momentum-${Date.now()}` });
}
