/**
 * Canonicalize chain IDs at the RPC/API boundary.
 *
 * EIP-1193 specifies hexadecimal strings, but a few injected providers and
 * persisted configurations expose the same value as a decimal string or
 * number. Never use parseInt(value, 16) without first identifying the format:
 * doing so turns decimal 1952 into a different chain.
 */
export function normalizeChainId(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
  }
  if (typeof value === "bigint") {
    return value >= 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : undefined;
  }
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (/^0x[0-9a-f]+$/i.test(text)) {
    const parsed = Number.parseInt(text.slice(2), 16);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
  }
  if (/^[0-9]+$/.test(text)) {
    const parsed = Number.parseInt(text, 10);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
  }
  return undefined;
}

export function configuredChainId(): number {
  const chainId = normalizeChainId(process.env.OCTOGATE_CHAIN_ID ?? "1952");
  if (chainId === undefined) throw new Error("OCTOGATE_CHAIN_ID must be a decimal or hexadecimal integer.");
  return chainId;
}
