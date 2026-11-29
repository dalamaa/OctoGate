import { defineChain, type Address } from "viem";

export const xlayerMainnet = defineChain({
  id: 196,
  name: "X Layer mainnet",
  nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.xlayer.tech"] } },
  blockExplorers: { default: { name: "OKLink", url: "https://www.oklink.com/xlayer" } },
});

export const xlayerTestnet = defineChain({
  id: 1952,
  name: "X Layer testnet",
  nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: ["https://testrpc.xlayer.tech/terigon"] } },
  blockExplorers: { default: { name: "OKLink", url: "https://www.oklink.com/x-layer-testnet" } },
});

export const orderGuardProcessor: Address = "0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355";
export const orderGuardBreakerCircuitId = 17n;

export const executionSafety = {
  mode: "demo",
  broadcastEnabled: false,
  provider: "unconfigured",
  note: "Switching to testnet or mainnet requires explicit authorization and a verified execution adapter.",
} as const;
