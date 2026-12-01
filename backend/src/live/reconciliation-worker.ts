import type { Address, Hex } from "viem";
import { LiveRobotRegistry, type PreparedLiveOrder } from "./robot-registry.js";

type StatusResolver = (hash: Hex, from: `0x${string}`, to: `0x${string}`, vault?: Address) => Promise<{
  status: "confirmed" | "failed" | "pending" | "unknown";
  blockNumber?: string;
  gasUsed?: string;
  effectiveGasPrice?: string;
  transactionIndex?: number;
  fill?: PreparedLiveOrder["receipt"] extends infer R ? R extends { fill?: infer F } ? F : never : never;
  balancesAfter?: PreparedLiveOrder["receipt"] extends infer R ? R extends { balancesAfter?: infer B } ? B : never : never;
}>;

/**
 * Read-only transaction reconciliation. It never retries or broadcasts a transaction.
 * Enable it explicitly with OCTOGATE_RECONCILIATION_ENABLED=true.
 */
export class LiveReconciliationWorker {
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly registry: LiveRobotRegistry, private readonly resolve: StatusResolver, private readonly intervalMs = 15_000) {}

  async runOnce(): Promise<number> {
    let reconciled = 0;
    for (const order of await this.registry.pendingOrders()) {
      if (!order.transactionHash) continue;
      try {
        const result = await this.resolve(order.transactionHash, order.transaction.from, order.transaction.to, order.transaction.vault);
        const receipt = result.status === "confirmed" || result.status === "failed"
          ? {
              hash: order.transactionHash,
              status: result.status,
              blockNumber: result.blockNumber ?? "0",
              gasUsed: result.gasUsed ?? "0",
              effectiveGasPrice: result.effectiveGasPrice,
              transactionIndex: result.transactionIndex,
              fill: result.fill,
              balancesAfter: result.balancesAfter,
              reconciledAt: new Date().toISOString(),
            } satisfies PreparedLiveOrder["receipt"]
          : undefined;
        await this.registry.updateStatus(order.id, result.status, receipt);
        reconciled += 1;
      } catch {
        await this.registry.updateStatus(order.id, "unknown");
      }
    }
    return reconciled;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => { void this.runOnce(); }, this.intervalMs);
    this.timer.unref();
  }

  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = undefined;
  }
}
