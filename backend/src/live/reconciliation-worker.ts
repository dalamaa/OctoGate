import type { Hex } from "viem";
import { LiveRobotRegistry } from "./robot-registry.js";

type StatusResolver = (hash: Hex, from: `0x${string}`, to: `0x${string}`) => Promise<{ status: "confirmed" | "failed" | "pending" | "unknown" }>;

/**
 * Read-only transaction reconciliation. It never retries or broadcasts a transaction.
 * Enable it explicitly with OCTOGATE_RECONCILIATION_ENABLED=true.
 */
export class LiveReconciliationWorker {
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly registry: LiveRobotRegistry, private readonly resolve: StatusResolver, private readonly intervalMs = 15_000) {}

  async runOnce(): Promise<number> {
    let reconciled = 0;
    for (const order of this.registry.pendingOrders()) {
      if (!order.transactionHash) continue;
      try {
        const result = await this.resolve(order.transactionHash, order.transaction.from, order.transaction.to);
        await this.registry.updateStatus(order.id, result.status);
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
