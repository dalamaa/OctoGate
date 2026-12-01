import { runRobot } from "./client.mjs";

await runRobot({
  name: "Kestrel hedge",
  order: {
    router: process.env.ROBOT_ROUTER,
    tokenIn: process.env.ROBOT_TOKEN_OUT,
    tokenOut: process.env.ROBOT_TOKEN_IN,
    poolFee: process.env.ROBOT_POOL_FEE ?? "500",
    amountIn: process.env.ROBOT_HEDGE_AMOUNT_IN ?? process.env.ROBOT_AMOUNT_IN ?? "100000000000000",
    amountOutMinimum: process.env.ROBOT_HEDGE_AMOUNT_OUT_MINIMUM ?? "1",
    deadline: process.env.ROBOT_DEADLINE ?? String(Math.floor(Date.now() / 1000) + 600),
    requestId: process.env.ROBOT_REQUEST_ID,
    exitOrder: true,
  },
  idempotencyKey: process.env.ROBOT_IDEMPOTENCY_KEY ?? `kestrel-hedge-${Date.now()}`,
});
